---
titulo: Visão geral da etapa 03 · Agentes
etapa: 03 · Agentes
ordem: 0
resumo: "Como fazer o modelo agir, e não só responder: tools, agentes, MCP, workflows e o ponto em que um humano precisa aprovar."
tempo_leitura: 12 min
atualizado_em: 2026-11-29
---

## O que esta etapa cobre

Imagine a diferença entre um consultor e um assistente. O consultor ouve seu problema e dá conselhos. O assistente também pega o telefone, consulta a agenda e marca a reunião. Até aqui, o modelo era só o consultor: respondia texto. Nesta etapa ele vira o assistente e passa a **agir**: consultar uma API, buscar um dado, criar uma nota, abrir uma issue.

Agir traz uma pergunta nova: **quem decide cada passo?** <mark>Se é o seu código, você tem um workflow. Se é o modelo, você tem um agente.</mark> E quando o passo é arriscado (pagar, apagar, enviar), uma pessoa precisa aprovar antes. A etapa responde a essas perguntas em seis tópicos.

Um detalhe tranquiliza quem está começando: <mark>**o modelo nunca executa nada sozinho.**</mark> Ele só devolve um pedido ("quero chamar esta função com estes dados"), e quem executa é o seu programa. Todo o resto da etapa, de agentes a MCP, é variação desse mesmo combinado. Entender isso tira o mistério e mostra onde pôr os freios.

## Ordem sugerida de estudo

Siga a ordem abaixo: cada tópico usa o anterior.

1. [Tool use](01-tool-use.md): como o modelo pede para você executar uma função. É a base de tudo.
2. [Agentes](02-agentes.md): o modelo repetindo esse pedido em loop até terminar uma tarefa.
3. [Multi-agente](03-multi-agente.md): dividir uma tarefa grande entre vários agentes, e por que isso custa caro.
4. [MCP](04-mcp.md): um padrão para oferecer suas ferramentas a qualquer aplicação de IA.
5. [Workflows](05-workflows.md): quando os passos são conhecidos, um fluxo fixo vence um agente, e o estado durável evita refazer trabalho depois de uma falha.
6. [Human-in-the-loop](06-human-in-the-loop.md): pausar e pedir aprovação antes de ações irreversíveis.

<mark>Se tiver pouco tempo, faça 1, 2 e 6 primeiro</mark>: eles dão o essencial para construir algo útil e seguro. Para a decisão central da etapa (agente ou workflow), leia 2 e 5 em sequência.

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

Uma regra que atravessa todos os tópicos, vinda da Anthropic: <mark>encontre a solução mais simples possível e só aumente a complexidade quando necessário</mark>. Na prática: chamada única, depois workflow, e só então agente [3].

## Vídeos para estudar

- **"Building more effective AI agents"**, canal Anthropic, cerca de 19 minutos, em inglês. Vídeo do canal oficial sobre construir agentes mais eficazes, bom como panorama da etapa. https://www.youtube.com/watch?v=uhJJgc-0iTQ
- **"Agentes de IA (O que são e como trabalhar com eles) // Dicionário do Programador"**, canal Código Fonte TV, cerca de 19 minutos, em português. Introdução em português ao que são agentes de IA, para o primeiro contato. https://www.youtube.com/watch?v=wxD8MaD0xXk
- **"Tips for building AI agents"**, canal Anthropic, cerca de 18 minutos, em inglês. Dicas do canal oficial para construir agentes, para quem já entendeu o básico. https://www.youtube.com/watch?v=LP5OCa20Zpg

## Quiz: Agentes

Pense na resposta antes de abrir. Cada pergunta aplica um tópico da etapa a um caso novo; se errar, o link leva ao tópico.

<details class="quiz">
<summary><span class="quiz-n">1</span> Seu agente tem uma tool deletar_arquivo. Um colega pergunta: "e se o modelo decidir apagar tudo?". Quem de fato apaga o arquivo?</summary>

O seu código. O modelo nunca executa nada: ele devolve um pedido estruturado (tool_use), e o seu código decide se executa. É ali que entram validação, permissões e confirmação.

Reveja: [Tool use](01-tool-use.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">2</span> O modelo vive escolhendo a tool buscar_pedido quando deveria usar buscar_cliente. O código das duas está certo. Onde olhar primeiro?</summary>

Na descrição. O modelo só enxerga o name, a description e o input_schema, e a descrição é o que mais pesa na escolha. Deixe claro quando usar cada uma, e evite tools parecidas demais.

Reveja: [Tool use](01-tool-use.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">3</span> Você precisa classificar e-mails em três filas, sempre da mesma forma, com a mesma sequência de passos. Agente ou workflow?</summary>

Workflow. O caminho é conhecido, então o código decide o caminho e o modelo entra em pontos escolhidos, como um roteamento. Você ganha previsibilidade, testes por passo e um modelo barato por etapa. Agente é para quando o próprio caminho depende do que for encontrado.

Reveja: [Workflows](05-workflows.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">4</span> Um agente de suporte entra em loop chamando a mesma tool 40 vezes, e a conta dispara. O que faltou?</summary>

Limites. Todo agente precisa de max_turns, orçamento e permissões mínimas. Cada volta aumenta o contexto e o custo, e erros se acumulam.

Reveja: [Agentes](02-agentes.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">5</span> Para corrigir um bug num módulo, você quer dividir o trabalho entre cinco subagentes, um por arquivo. Faz sentido?</summary>

Provavelmente não. Multi-agente brilha em tarefas amplas e independentes, como pesquisa. Na programação, as partes compartilham contexto e dependem umas das outras. E custa cerca de 15 vezes mais tokens que um chat. Comece com um agente só.

Reveja: [Multi-agente](03-multi-agente.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">6</span> Seu servidor MCP via stdio funciona no terminal, mas o host diz que as mensagens chegam corrompidas. Você deixou uns print() de depuração. Qual a relação?</summary>

No transporte stdio, o stdout é o canal das mensagens JSON-RPC. Qualquer print ali corrompe o protocolo. Escreva logs no stderr.

Reveja: [MCP](04-mcp.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">7</span> Um agente prepara um reembolso de R$ 5.000 e precisa da aprovação do gerente, que pode responder só amanhã. O que precisa existir para isso funcionar?</summary>

Uma pausa de verdade, com o estado gravado (um checkpointer), porque o processo não pode ficar esperando na memória por um dia. E como o passo roda de novo ao retomar, o reembolso precisa vir depois da aprovação, ou ser idempotente.

Reveja: [Human-in-the-loop](06-human-in-the-loop.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">8</span> Um workflow de cinco passos falha no quarto, que envia um e-mail, e o retry roda esse passo de novo. Que cuidado ele exige?</summary>

Idempotência. O passo que falhou roda de novo, então passos com efeito colateral não podem duplicar o efeito: use uma chave de idempotência, ou confira se o e-mail já saiu. Com estado durável, os três primeiros passos não precisam rodar outra vez.

Reveja: [Workflows](05-workflows.md)

</details>

## Fontes

1. Model Context Protocol, documentação. https://modelcontextprotocol.io/ (roadmap)
2. Build an MCP server. Model Context Protocol. https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server.md
3. Building effective agents. Anthropic. https://www.anthropic.com/research/building-effective-agents
4. Connect Claude Code to tools via MCP. Anthropic, Claude Code Docs. https://code.claude.com/docs/en/mcp
5. Roadmap de IA aplicada, de Yudi Ganeko. https://ganeko.dev/roadmaps (roadmap)
