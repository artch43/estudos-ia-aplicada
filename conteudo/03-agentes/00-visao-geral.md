---
titulo: Visão geral da etapa 03 · Agentes
etapa: 03 · Agentes
ordem: 0
resumo: "Como fazer o modelo agir, e não só responder: tools, agentes, MCP, workflows e o ponto em que um humano precisa aprovar."
tempo_leitura: 6 min
atualizado_em: 2026-11-28
---

## O que esta etapa cobre

Até aqui, o modelo só respondia texto. Nesta etapa ele passa a **agir**: consultar uma API, buscar um dado, criar uma nota, abrir uma issue. É a diferença entre um consultor que só dá conselhos e um assistente que também faz o trabalho.

Agir traz uma pergunta nova: quem decide cada passo? Se é o seu código, você tem um workflow. Se é o modelo, você tem um agente. E quando o passo é arriscado, uma pessoa precisa aprovar. A etapa responde a essas perguntas em seis tópicos.

## Ordem sugerida de estudo

Siga a ordem abaixo: cada tópico usa o anterior.

1. [Tool use](01-tool-use.md): como o modelo pede para você executar uma função. É a base de tudo.
2. [Agentes](02-agentes.md): o modelo repetindo esse pedido em loop até terminar uma tarefa.
3. [Multi-agente](03-multi-agente.md): dividir uma tarefa grande entre vários agentes, e por que isso custa caro.
4. [MCP](04-mcp.md): um padrão para oferecer suas ferramentas a qualquer aplicação de IA.
5. [Workflows](05-workflows.md): quando os passos são conhecidos, um fluxo fixo vence um agente.
6. [Human-in-the-loop](06-human-in-the-loop.md): pausar e pedir aprovação antes de ações irreversíveis.

Se tiver pouco tempo, faça 1, 2 e 6 primeiro: eles dão o essencial para construir algo útil e seguro. Para a decisão central da etapa (agente ou workflow), leia 2 e 5 em sequência.

## O fio condutor

```
tool use (o modelo pede)  ──▶ agente (o modelo decide em loop)
        │                              │
        ▼                              ▼
MCP (ferramentas padronizadas)   workflow (você decide os passos)
                                       │
                    human-in-the-loop (uma pessoa aprova o que é arriscado)
```

Uma regra que atravessa todos os tópicos, vinda da Anthropic: use a solução mais simples que resolve. Chamada única, depois workflow, e só então agente.

## Projeto prático: servidor MCP para o seu RAG

### Objetivo

Pegar o RAG que você construiu na etapa 02 e expô-lo como uma **tool MCP**, de modo que o Claude Desktop ou o Claude Code consiga buscar na sua base de conhecimento. Depois, adicionar uma segunda tool que **age** (criar uma nota ou abrir uma issue) e exigir aprovação humana antes de ela executar.

### Passos sugeridos

1. **Escolha o ambiente.** Python (`uv add "mcp[cli]"`, classe `MCPServer`) ou TypeScript (`@modelcontextprotocol/server` e `zod`). Use o tutorial "Build an MCP server" como molde.
2. **Tool de leitura.** Crie `buscar_base(pergunta)` que chama a busca do seu RAG e devolve os melhores trechos com a fonte de cada um (documento, página ou minuto). Devolva texto curto e legível, não ids crus.
3. **Descrição boa.** Escreva a descrição como se explicasse a um colega: quando usar, o que recebe, o que devolve. Teste se o modelo escolhe a tool certa.
4. **Conecte e teste.** Rode o servidor via stdio e registre no `claude_desktop_config.json` (caminhos absolutos) ou no Claude Code. Antes, valide com o MCP Inspector. Lembre: nada de `print` ou `console.log` no stdout.
5. **Tool que age.** Adicione `criar_nota(titulo, texto)` ou `abrir_issue(titulo, descricao)`. Ela deve ter efeito real (gravar arquivo, chamar a API do GitHub).
6. **Aprovação.** O host já pede consentimento ao invocar tools, mas desenhe também a sua barreira (por exemplo, a tool só devolve uma "prévia" e uma segunda chamada confirma). Mostre ao usuário exatamente o que será criado.
7. **Segurança mínima.** Dê à tool o menor escopo possível (um repositório, uma pasta) e trate o texto dos documentos como dado, nunca como instrução.
8. **Medida.** Anote 10 perguntas e verifique se o modelo chama a tool certa, com os argumentos certos, e se recusar a aprovação realmente impede a ação.

### Critérios de pronto

- O Claude Desktop ou Claude Code lista seu servidor e chama `buscar_base`, e a resposta cita a fonte dos trechos.
- A tool de ação só executa depois de uma aprovação explícita; ao recusar, nada é criado e o modelo recebe uma mensagem clara.
- Falhas viram mensagens úteis (por exemplo, "nenhum trecho encontrado, tente outros termos"), sem derrubar o servidor.
- Nada é escrito no stdout do servidor stdio.
- Você consegue explicar, em duas frases, por que esse caso é uma tool e não um agente, e por que a ação exige aprovação.
- Opcional: rode o servidor de forma remota (HTTP) e compare com o modo local.

## Fontes

1. Model Context Protocol — Docs. https://modelcontextprotocol.io/
2. Build an MCP server. Model Context Protocol. https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server.md
3. Building effective agents. Anthropic. https://www.anthropic.com/research/building-effective-agents
4. Roadmap de IA aplicada, de Yudi Ganeko (roadmap). https://ganeko.dev/roadmaps
