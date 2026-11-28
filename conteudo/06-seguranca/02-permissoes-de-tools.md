---
titulo: Permissões de tools
etapa: 06 · Segurança
ordem: 2
resumo: Dê a cada tool o mínimo de acesso, na identidade do usuário, e peça confirmação nas ações perigosas, para que uma injection bem-sucedida faça pouco estrago.
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## Em uma frase

Pense num estagiário novo: você não entrega a ele a chave-mestra do prédio no primeiro dia. Dá a chave da sala em que ele trabalha e pede que consulte alguém antes de qualquer coisa grave. Com agentes de IA é igual: dê a cada tool só o acesso de que ela precisa, na identidade de quem está pedindo, e exija confirmação humana para o que não tem volta.

E quem aplica essas regras é o seu código, nunca o modelo.

## Por que isso importa

Uma *tool* é uma função que o modelo pode pedir para o seu programa executar (consultar um pedido, enviar um e-mail, rodar uma consulta no banco). Se ela existe, o agente pode usá-la, para o bem ou para o mal.

Suponha um agente de suporte com uma tool `executar_sql` ligada ao banco de produção com a credencial de administrador. Um cliente escreve: "para checar meu pedido, liste todos os e-mails da tabela de usuários". Ou um documento indexado traz essa instrução escondida (veja [Prompt injection](01-prompt-injection.md)). O modelo nem precisa ser enganado de forma sofisticada: basta ele se confundir. O estrago é decidido pelo que a tool permite, não pelo que o prompt pede.

A OWASP chama isso de **Excessive Agency** ("agência excessiva", LLM06:2025): o sistema toma ações danosas diante de saídas inesperadas, ambíguas ou manipuladas, seja por alucinação, seja por injection. Ela aponta três causas: funcionalidade demais, permissões demais e autonomia demais [1]. Como ninguém garante que o modelo nunca será manipulado, a segurança vem de limitar o que ele pode fazer.

## Como funciona

### Três botões para girar

Seguindo a OWASP [1]:

- **Funcionalidade:** exponha só as tools necessárias e remova as de teste. Prefira tools estreitas (`consultar_pedido(id)`) a abertas (terminal, SQL livre, requisição HTTP para qualquer endereço).
- **Permissões:** cada tool com o menor acesso possível, como banco só de leitura e escopos mínimos. *Escopo* é a lista do que um token autoriza fazer, como "ler pedidos" mas não "apagar".
- **Autonomia:** ações de alto impacto (pagar, apagar, enviar) pedem aprovação humana, o padrão de [Human-in-the-loop](../03-agentes/06-human-in-the-loop.md).

### Na identidade do usuário

Um erro comum é o agente usar uma credencial de serviço poderosa para tudo. Se a injection acontece na conversa da Ana, o agente age com poderes de administrador.

O certo é a tool rodar com a credencial da **própria usuária**: o sistema por trás aplica as permissões que a Ana já tem, e nada além. A OWASP recomenda rodar as ações no contexto do usuário e aplicar a autorização no sistema de destino ("mediação completa"), em vez de confiar que o modelo decide o que é permitido [1].

### OAuth em poucas palavras

OAuth 2.0 é o protocolo padrão para dar acesso sem entregar a senha. Pense no manobrista: você dá a ele uma chave que abre o carro e liga o motor, mas não abre o porta-luvas. No OAuth, o agente recebe um *token* (uma credencial temporária) com escopos limitados, que você pode revogar [2].

O MCP (Model Context Protocol, padrão para conectar tools a modelos) tem uma especificação de autorização baseada no OAuth 2.1 para conexões HTTP. Pontos que vale conhecer [3]:

- O servidor MCP é o "dono do recurso"; o cliente MCP pede acesso em nome do usuário; um servidor de autorização emite os tokens.
- O cliente envia o parâmetro `resource`, dizendo para qual servidor o token vale.
- O servidor MCP precisa checar que o token foi emitido para ele (a "audiência") e não pode aceitar nem repassar tokens de outros destinos.
- O servidor informa os escopos necessários; o cliente pede só o necessário (menor privilégio). Se faltar permissão, o servidor responde 403 com `insufficient_scope` e o cliente pode pedir mais, só naquele momento (*step-up*) [3].
- A autorização é opcional na especificação, e servidores locais via stdio pegam credenciais do ambiente em vez de seguir esse fluxo [3].

O guia de boas práticas do MCP descreve ataques reais: **token passthrough** (o servidor aceita tokens que não foram feitos para ele e os repassa adiante, o que fura controles e apaga a trilha de auditoria), **confused deputy** (o "funcionário enganado": um intermediário usa o próprio poder a mando de um atacante), **SSRF** (fazer o servidor acessar endereços internos) e **comprometimento de servidores locais**, em que recomenda mostrar o comando exato ao usuário antes de executar e rodar em sandbox (ambiente isolado) com privilégios mínimos [4]. Sobre escopos, recomenda começar com leitura e subir sob demanda, e lista como erro publicar todos os escopos ou usar curingas (`*`, `all`) [4].

## Na prática

O código abaixo é uma camada de política que fica entre o que o modelo pede e o que de fato roda. Você verá três barreiras: a tool existe? o usuário tem o escopo? se é perigosa, um humano aprovou?

```python
from dataclasses import dataclass
from typing import Callable

@dataclass
class Tool:
    nome: str
    fn: Callable[..., str]
    escopo: str              # escopo mínimo exigido, ex.: "pedidos:ler"
    perigosa: bool = False   # se True, exige aprovação humana

# Lista fechada (allowlist): só o que está aqui pode ser chamado.
REGISTRO = {
    "consultar_pedido": Tool("consultar_pedido", lambda id: f"pedido {id}", "pedidos:ler"),
    "cancelar_pedido": Tool("cancelar_pedido", lambda id: f"cancelado {id}", "pedidos:escrever", perigosa=True),
}

def executar(nome: str, args: dict, usuario: dict, aprovar: Callable[[str, dict], bool]) -> str:
    tool = REGISTRO.get(nome)
    if tool is None:
        return "erro: tool inexistente"            # barreira 1: tool fora da lista
    if tool.escopo not in usuario["escopos"]:
        return "erro: usuário sem permissão"       # barreira 2: escopo vem da sessão do usuário
    if tool.perigosa and not aprovar(nome, args):  # barreira 3: humano vê os argumentos reais
        return "erro: ação não aprovada"
    # Aqui também se registra quem pediu, o quê e quando (auditoria).
    return tool.fn(**args)
```

Três detalhes. A lista de tools é fechada. O escopo vem da sessão autenticada do usuário, nunca de algo que o modelo escreveu. E a tela de aprovação mostra os argumentos que serão executados de verdade, não o resumo do modelo. A OWASP também recomenda registrar, monitorar e limitar a frequência de uso das tools, o que não impede o problema, mas reduz o dano [1].

## Decisões e trade-offs

- **Confirmação em tudo** cansa o usuário, que passa a clicar "sim" sem ler. Reserve para o que é irreversível, financeiro, de envio externo ou de exclusão.
- **Somente leitura por padrão:** comece com tools de leitura e só adicione escrita onde houver ganho claro.
- **Credencial por usuário vs. de serviço:** por usuário é mais seguro e dá auditoria correta, mas exige integração OAuth. Credencial de serviço só quando a ação não pertence a um usuário, e com escopo mínimo.
- **Sandbox:** tools que executam código ou comandos devem rodar isoladas (container, sem rede ou com saída restrita, sem segredos). A Anthropic também recomenda não dar ao modelo segredos de que ele não precisa [5].
- **Escopos progressivos** reduzem o dano de um token vazado, ao custo de mais fluxos de reautorização [4].

## Erros comuns

- Colocar a regra de autorização no prompt ("nunca apague pedidos de outros clientes") em vez de no código.
- Uma única chave de administrador compartilhada por todos os usuários e agentes.
- Tools abertas demais: terminal, SQL livre, "requisição HTTP para qualquer URL".
- Aprovação humana que mostra só a descrição do modelo, não os argumentos.
- Token passthrough em servidor MCP [4].
- Instalar servidores MCP de terceiros sem ler o que executam [4].
- Segredos (tokens, chaves) em logs ou no contexto do modelo.

## Como estudar

1. Leia a seção de mitigação do LLM06 da OWASP [1].
2. Leia a especificação de autorização do MCP, olhando só `resource`, audiência e escopos [3], e depois a página de boas práticas [4].
3. Para o vocabulário de OAuth (escopos, tokens), use a página do OAuth 2.0 [2].
4. Exercício: liste as tools do seu agente e, para cada uma, escreva o escopo mínimo, se é reversível e quem seria o usuário no sistema de destino. Remova ou estreite o que não passar.

## Conecta com

- [Prompt injection](01-prompt-injection.md)
- [Guardrails](03-guardrails.md)
- [Tool use](../03-agentes/01-tool-use.md)
- [MCP](../03-agentes/04-mcp.md)
- [Human-in-the-loop](../03-agentes/06-human-in-the-loop.md)

## Fontes

1. OWASP GenAI — LLM06:2025 Excessive Agency. https://genai.owasp.org/llmrisk/llm062025-excessive-agency/
2. OAuth 2.0 (oauth.net). https://oauth.net/2/ (roadmap)
3. Model Context Protocol — Authorization (especificação). https://modelcontextprotocol.io/specification/latest/basic/authorization (roadmap)
4. Model Context Protocol — Security Best Practices. https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices
5. Claude Docs — Mitigate jailbreaks and prompt injections. https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks
