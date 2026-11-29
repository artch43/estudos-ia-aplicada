---
titulo: Visão geral da etapa 03 · Agentes
etapa: 03 · Agentes
ordem: 0
resumo: "Como fazer o modelo agir, e não só responder: tools, agentes, MCP, workflows e o ponto em que um humano precisa aprovar."
tempo_leitura: 12 min
atualizado_em: 2026-11-28
---

## O que esta etapa cobre

Imagine a diferença entre um consultor e um assistente. O consultor ouve seu problema e dá conselhos. O assistente também pega o telefone, consulta a agenda e marca a reunião. Até aqui, o modelo era só o consultor: respondia texto. Nesta etapa ele vira o assistente e passa a **agir**: consultar uma API, buscar um dado, criar uma nota, abrir uma issue.

Agir traz uma pergunta nova: **quem decide cada passo?** Se é o seu código, você tem um workflow. Se é o modelo, você tem um agente. E quando o passo é arriscado (pagar, apagar, enviar), uma pessoa precisa aprovar antes. A etapa responde a essas perguntas em seis tópicos.

Um detalhe tranquiliza quem está começando: **o modelo nunca executa nada sozinho.** Ele só devolve um pedido ("quero chamar esta função com estes dados"), e quem executa é o seu programa. Todo o resto da etapa, de agentes a MCP, é variação desse mesmo combinado. Entender isso tira o mistério e mostra onde pôr os freios.

## Ordem sugerida de estudo

Siga a ordem abaixo: cada tópico usa o anterior.

1. [Tool use](01-tool-use.md): como o modelo pede para você executar uma função. É a base de tudo.
2. [Agentes](02-agentes.md): o modelo repetindo esse pedido em loop até terminar uma tarefa.
3. [Multi-agente](03-multi-agente.md): dividir uma tarefa grande entre vários agentes, e por que isso custa caro.
4. [MCP](04-mcp.md): um padrão para oferecer suas ferramentas a qualquer aplicação de IA.
5. [Workflows](05-workflows.md): quando os passos são conhecidos, um fluxo fixo vence um agente, e o estado durável evita refazer trabalho depois de uma falha.
6. [Human-in-the-loop](06-human-in-the-loop.md): pausar e pedir aprovação antes de ações irreversíveis.

Se tiver pouco tempo, faça 1, 2 e 6 primeiro: eles dão o essencial para construir algo útil e seguro. Para a decisão central da etapa (agente ou workflow), leia 2 e 5 em sequência.

## Como as peças se encaixam

Pense em três perguntas, uma para cada camada:

- **Como o modelo pede uma ação?** Com **tool use**: você descreve funções, o modelo pede uma, seu código executa e devolve o resultado.
- **Quem decide a sequência de ações?** Ou o próprio modelo, em loop (**agente**, e **multi-agente** quando são vários), ou o seu código, em passos fixos (**workflow**).
- **Como as ferramentas chegam e como a ação é controlada?** O **MCP** padroniza a entrega de ferramentas a qualquer aplicação, e o **human-in-the-loop** coloca uma pessoa na frente das ações de risco.

![Mapa da etapa com o exemplo de cancelar a assinatura do pedido 10482. No centro, o loop de tool use: o modelo pede buscar_pedido(10482), o seu código executa a função e o resultado volta ao modelo, repetindo enquanto ele pedir ferramentas. Acima, à esquerda, o servidor MCP "notas" fornece as tools; à direita, a escolha de quem decide o próximo passo: agente (o modelo decide) ou workflow (você decide). Embaixo, uma pausa "aprovar cancelamento?" em que uma pessoa decide antes da ação irreversível de cancelar a assinatura.](./img/etapa-agentes-mapa.png)

```
tool use (o modelo pede)  ──▶ agente (o modelo decide em loop)
        │                              │
        ▼                              ▼
MCP (ferramentas padronizadas)   workflow (você decide os passos)
                                       │
                    human-in-the-loop (uma pessoa aprova o que é arriscado)
```

Uma regra que atravessa todos os tópicos, vinda da Anthropic: encontre a solução mais simples possível e só aumente a complexidade quando necessário. Na prática: chamada única, depois workflow, e só então agente [3].

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026; as durações vêm da busca do YouTube. As descrições se baseiam em título, canal e duração.

- **"Building more effective AI agents"**, canal Anthropic, cerca de 19 minutos, em inglês. Vídeo do canal oficial sobre construir agentes mais eficazes, bom como panorama da etapa. https://www.youtube.com/watch?v=uhJJgc-0iTQ
- **"Agentes de IA (O que são e como trabalhar com eles) // Dicionário do Programador"**, canal Código Fonte TV, cerca de 19 minutos, em português. Introdução em português ao que são agentes de IA, para o primeiro contato. https://www.youtube.com/watch?v=wxD8MaD0xXk
- **"Tips for building AI agents"**, canal Anthropic, cerca de 18 minutos, em inglês. Dicas do canal oficial para construir agentes, para quem já entendeu o básico. https://www.youtube.com/watch?v=LP5OCa20Zpg

## Projeto prático: servidor MCP para o seu RAG

### Objetivo

Pegar o RAG que você construiu na etapa 02 e expô-lo como uma **tool MCP**, de modo que o Claude Desktop ou o Claude Code consiga buscar na sua base de conhecimento. Depois, adicionar uma segunda tool que **age** (criar uma nota ou abrir uma issue) e exigir aprovação humana antes de ela executar.

Ao terminar, você terá usado a etapa inteira: tool use (o modelo pede), MCP (o encaixe padrão) e human-in-the-loop (a barreira antes da ação). Repare que o projeto **não precisa de um agente**: uma tool de leitura e uma de ação bastam, e esse é o ponto da regra "o mais simples que resolve".

### Passos sugeridos

1. **Escolha o ambiente.** Python (`pip install mcp`, ou `uv add "mcp[cli]"`, classe `MCPServer`) ou TypeScript (`@modelcontextprotocol/server` e `zod`). Use o tutorial "Build an MCP server" como molde [2]. Comece pelo servidor `notas.py` do tópico de [MCP](04-mcp.md) e troque o dicionário pela sua busca.
2. **Tool de leitura.** Crie `buscar_base(pergunta)` que chama a busca do seu RAG (a [busca vetorial](../02-rag/05-busca-vetorial.md) da etapa anterior) e devolve os melhores trechos com a fonte de cada um (documento, página ou minuto). Devolva texto curto e legível, não ids crus.
3. **Descrição boa.** Escreva a descrição como se explicasse a um colega: quando usar, o que recebe, o que devolve. A descrição é o que o modelo lê para escolher a tool. Teste se ele escolhe a certa.
4. **Valide sem host.** Antes de ligar ao Claude, teste com o MCP Inspector (`npx @modelcontextprotocol/inspector`) ou com um cliente de teste em Python. Aqui vale a regra do stdio: nada de `print` ou `console.log` no stdout, só no stderr [2].
5. **Conecte e teste.** Rode o servidor via stdio e registre no `claude_desktop_config.json` (caminhos absolutos, depois reinicie o app) ou no Claude Code com `claude mcp add <nome> -- <comando>` [2][4]. Pergunte algo que só está na sua base e confira se a resposta cita a fonte.
6. **Tool que age.** Adicione `criar_nota(titulo, texto)` ou `abrir_issue(titulo, descricao)`, com efeito real (gravar um arquivo, chamar a API do GitHub).
7. **Aprovação.** O host já deve pedir consentimento ao invocar tools, mas desenhe também a sua barreira. Uma ideia que testei no servidor de notas: a tool, na primeira chamada, só devolve uma **prévia** ("PRÉVIA, nada foi gravado: criar a nota 'mcp' com o texto '...'") e um código de confirmação de uso único; só uma segunda chamada com o código grava. Reusar o código dá erro. Cuidado: esse truque **não é uma barreira de verdade**, porque o modelo pode chamar as duas etapas em sequência sem ninguém ver. A barreira real é o consentimento do host, ou uma aprovação do seu código fora do alcance do modelo (veja [human-in-the-loop](06-human-in-the-loop.md)).
8. **Segurança mínima.** Dê à tool o menor escopo possível (um repositório, uma pasta) e trate o texto dos documentos como dado, nunca como instrução ([prompt injection](../06-seguranca/01-prompt-injection.md)).
9. **Medida.** Anote 10 perguntas e verifique se o modelo chama a tool certa, com os argumentos certos, e se recusar a aprovação realmente impede a ação.

### Critérios de pronto

- O Claude Desktop ou Claude Code lista seu servidor e chama `buscar_base`, e a resposta cita a fonte dos trechos.
- A tool de ação só executa depois de uma aprovação explícita; ao recusar, nada é criado e o modelo recebe uma mensagem clara.
- Falhas viram mensagens úteis (por exemplo, "nenhum trecho encontrado, tente outros termos"), sem derrubar o servidor.
- Nada é escrito no stdout do servidor stdio.
- Você consegue explicar, em duas frases, por que esse caso é uma tool e não um agente, e por que a ação exige aprovação.
- Opcional: rode o servidor de forma remota (HTTP) e compare com o modo local.

### Armadilhas comuns

- **Servidor "mudo".** O host não lista as tools: quase sempre é caminho relativo no JSON, app não reiniciado, ou erro de importação do servidor (rode o servidor sozinho primeiro).
- **Conexão quebrada sem motivo aparente.** Um `print` esquecido no stdout mistura texto às mensagens do protocolo.
- **O modelo não usa a tool.** A descrição está vaga ou parecida demais com a de outra tool. Reescreva dizendo quando usar.
- **Resposta sem fonte.** A tool devolveu só o texto do trecho. Inclua documento e página no resultado.
- **Ação duplicada.** Um retry ou uma retomada repete a criação da nota. Torne a ação idempotente (por exemplo, o mesmo título sobrescreve em vez de duplicar).
- **Aprovação de fachada.** A pessoa vê só "executar ação?". Mostre exatamente o que será criado.
- **Poder demais.** Uma tool com acesso a todo o disco ou a todos os repositórios. Restrinja o escopo.

## Fontes

1. Model Context Protocol, documentação. https://modelcontextprotocol.io/ (roadmap)
2. Build an MCP server. Model Context Protocol. https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server.md
3. Building effective agents. Anthropic. https://www.anthropic.com/research/building-effective-agents
4. Connect Claude Code to tools via MCP. Anthropic, Claude Code Docs. https://code.claude.com/docs/en/mcp
5. Roadmap de IA aplicada, de Yudi Ganeko. https://ganeko.dev/roadmaps (roadmap)
