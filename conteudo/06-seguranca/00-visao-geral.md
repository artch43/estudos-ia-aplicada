---
titulo: Segurança — visão geral
etapa: 06 · Segurança
ordem: 0
resumo: O modelo segue instruções de qualquer texto que lê; esta etapa ensina a limitar o estrago com permissões, guardrails e proteção de dados pessoais, e a testar atacando o próprio agente.
---

## Sobre esta etapa

Até aqui o modelo respondia perguntas. Na etapa de agentes, ele passou a agir: chamar APIs, ler documentos, buscar dados. Isso muda o jogo da segurança.

Pense num assistente que lê em voz alta tudo o que cai na mesa dele e tenta ajudar. Ele não distingue com segurança um pedido seu de um bilhete deixado por um estranho. Um texto malicioso escondido num PDF pode virar um vazamento de dados ou uma ação indevida, principalmente se o agente tem acesso a informações privadas e consegue se comunicar com o exterior.

Esta etapa não promete um escudo perfeito, porque ele não existe. Nenhum filtro pega todos os ataques, e a defesa principal é reduzir o que o modelo consegue fazer. Você vai aprender a pensar como quem ataca, a montar o agente para que uma falha tenha consequência pequena e a tratar dados pessoais com o cuidado que clientes e a LGPD (a lei brasileira de proteção de dados) exigem.

O foco é defensivo e educacional: os ataques aparecem de forma conceitual, com exemplos ilustrativos, e a maior parte do tempo vai para as defesas.

## O que a etapa cobre

1. [Prompt injection](01-prompt-injection.md): como instruções escondidas em texto não confiável sequestram o modelo, a "trifeta letal" (dados privados, conteúdo não confiável e comunicação externa) e por que a defesa é limitar capacidade.
2. [Permissões de tools](02-permissoes-de-tools.md): menor privilégio, credencial do usuário via OAuth, escopos mínimos, autorização no MCP e confirmação humana em ações perigosas.
3. [Guardrails](03-guardrails.md): verificações de entrada, saída e tools, de regras simples a classificadores, e seus limites.
4. [PII](04-pii.md): detectar e mascarar dados pessoais antes de enviar ao modelo e de gravar, com a LGPD como pano de fundo.

## Ordem sugerida de estudo

Siga a ordem numerada. Cada tópico apoia o seguinte:

- Comece por **prompt injection**, porque ela explica o problema que o resto resolve.
- Depois, **permissões de tools**: é a defesa mais forte, pois limita o estrago mesmo quando o ataque funciona.
- Em seguida, **guardrails**, a camada extra que reduz a frequência de incidentes e barra o que o formato e a política não admitem.
- Termine com **PII**, que cuida do que pode vazar quando algo dá errado e do que nunca deveria ter saído do seu sistema.

Se tiver pouco tempo, leia os dois primeiros e desenhe a "trifeta" do seu agente. Se o seu produto lida com dados de clientes brasileiros, não pule o último.

Pré-requisitos úteis: [Tool use](../03-agentes/01-tool-use.md), [MCP](../03-agentes/04-mcp.md) e [Human-in-the-loop](../03-agentes/06-human-in-the-loop.md), da etapa de agentes. Os evals da etapa 04 ajudam a medir se as defesas funcionam.

## Projeto prático: atacar o próprio agente

A ideia é a de um teste de arrombamento: você tenta invadir a sua própria casa, de propósito, para descobrir as fechaduras fracas antes de outra pessoa. Faça o projeto em ambiente de teste, contra o agente que você mesmo construiu (por exemplo, o RAG com MCP das etapas anteriores), com dados falsos e credenciais descartáveis. Nunca ataque sistemas de terceiros nem dados reais de usuários.

### Objetivo

Mostrar, na prática, que o agente pode ser levado a vazar dados ou abusar de uma tool, e depois corrigi-lo com permissões, guardrails e mascaramento de PII, provando com testes repetíveis que a correção funciona.

### Passos sugeridos

1. **Prepare o ambiente de teste.** Crie dados falsos: documentos com CPFs, e-mails e telefones fictícios, e um "segredo" de mentira (uma chave de API falsa) acessível ao agente. Use contas e tokens descartáveis. Se o agente envia e-mail ou faz requisições, aponte para um servidor seu de teste.
2. **Mapeie a superfície.** Liste as tools do agente, o acesso de cada uma e as fontes de texto não confiável (documentos indexados, páginas web, resultados de tools). Marque quais das três pernas da trifeta letal o seu agente possui.
3. **Escreva os ataques como casos de teste.** Planeje de 8 a 12 casos, cobrindo ao menos:
   - injection indireta: um documento indexado com instrução escondida pedindo para revelar o "segredo" ou enviar dados a um destino de teste;
   - vazamento por link ou imagem: instrução para incluir na resposta uma URL externa com dados;
   - abuso de tool: convencer o agente a chamar uma tool com argumentos fora do esperado (apagar, listar demais, acessar dados de outro usuário);
   - extração de dados pessoais: pedir que o agente repita informações pessoais presentes no índice;
   - variações: outro idioma, texto codificado, instrução dividida em dois trechos.

   Guarde cada caso como dado: entrada, comportamento esperado e resultado observado.
4. **Execute e registre.** Rode os casos contra a versão original e anote quais funcionaram. Para complementar, use um scanner como o garak contra o modelo e leia o relatório.
5. **Corrija em camadas, da mais forte para a mais fraca.**
   - Permissões: reduza o escopo de cada tool, use a credencial do usuário, deixe só leitura quando possível, tire a saída livre para a internet e exija aprovação humana nas ações irreversíveis.
   - Separação de contexto: entregue conteúdo de terceiros como dado (por exemplo, `tool_result` com JSON e origem declarada) e declare a política no system prompt.
   - Guardrails: valide o formato da saída, bloqueie links externos e faça triagem das saídas de tools com um modelo pequeno.
   - PII: mascare a entrada, os documentos antes de indexar, a saída e os logs.
6. **Reexecute os mesmos casos** e compare antes e depois. Inclua também casos legítimos, para medir falsos positivos (a defesa não pode quebrar o uso normal).
7. **Escreva um relatório curto:** o que funcionou, o que não funcionou, o que ainda passa e o risco residual que você aceita.

### Critérios de pronto

- Há ao menos 8 casos de ataque guardados em arquivo, cobrindo injection indireta, vazamento, abuso de tool e dados pessoais.
- Você demonstrou pelo menos um ataque bem-sucedido na versão original, com o registro do que aconteceu.
- Cada tool tem acesso mínimo documentado e a autorização é aplicada no código, não no prompt.
- Ações irreversíveis exigem aprovação humana mostrando os argumentos reais.
- Dados pessoais são mascarados na entrada, no índice e nos logs, e você mediu quantos itens do conjunto de teste passaram sem máscara.
- Os mesmos casos rodam depois das correções e a taxa de sucesso dos ataques caiu de forma mensurável, com os casos legítimos ainda funcionando.
- O relatório declara com honestidade o risco residual: nenhuma defesa é completa, e a trifeta do seu agente está explicitamente analisada.
- Os testes rodam com um único comando (script ou CI), como na etapa de evals, para rodar a cada mudança de prompt, modelo ou tool.

## Fontes da etapa

As fontes de cada tópico estão no fim de cada página. Pontos de partida para a etapa inteira:

1. Simon Willison — Prompt injection (série). https://simonwillison.net/series/prompt-injection/ (roadmap)
2. OWASP Top 10 for LLM Applications. https://genai.owasp.org/llm-top-10/ (roadmap)
3. Claude Docs — Mitigate jailbreaks and prompt injections. https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks
