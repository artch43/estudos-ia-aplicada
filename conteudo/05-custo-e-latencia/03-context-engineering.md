---
titulo: Context engineering
etapa: 05 · Custo e latência
ordem: 3
resumo: Escolher com cuidado o que o modelo vê a cada passo, e o que fica de fora, reduz custo e melhora a resposta, principalmente em agentes que trabalham por muito tempo.
tempo_leitura: 13 min
atualizado_em: 2026-11-28
---

## Em uma frase

Pense na mesa de trabalho de alguém: com só os papéis certos por cima, a pessoa rende; com 200 papéis espalhados, se perde. Context engineering é arrumar a mesa do modelo, deixando nela o menor conjunto possível de informação realmente útil.

## Por que isso importa

O **contexto** é tudo o que o modelo enxerga em uma chamada: instruções, histórico da conversa, documentos, definições de ferramentas e resultados de ferramentas. O modelo não tem memória própria entre chamadas; a cada vez, você reenvia tudo, e paga por tudo (veja [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md)).

Agora imagine um agente (um programa em que o modelo decide os próprios passos) que pesquisa em 40 etapas. Cada resultado de busca fica no histórico e é reenviado em todas as chamadas seguintes. Se ele acumula resultados de 2.000 tokens, a conta cresce em escada: na etapa 40, são 80 mil tokens de histórico, mesmo que só 2 ou 3 resultados ainda sirvam.

Custo é só metade do problema. A Anthropic chama de **context rot** ("apodrecimento do contexto") o efeito em que, conforme a janela enche, o modelo tende a lembrar pior das informações dela [1]. A explicação deles é um "orçamento de atenção": cada token novo disputa atenção com todos os outros, e o modelo viu menos exemplos de sequências muito longas no treino [1]. Medições independentes apontam na mesma direção: a Chroma avaliou 18 modelos (entre eles GPT-4.1, Claude 4 e Gemini 2.5) e concluiu que o desempenho fica cada vez menos confiável conforme a entrada cresce, e que até um único "distrator" (um trecho parecido com a resposta, mas que não responde) já derruba o resultado em relação à linha de base [2]. Num dos testes, os modelos foram muito melhores com um prompt focado de cerca de 300 tokens do que com o histórico completo de cerca de 113 mil tokens [2].

A regra que sai disso é a do artigo de referência da Anthropic: ache o menor conjunto de tokens de alto sinal que maximiza a chance do resultado que você quer [1]. Contexto é recurso limitado, não lixeira.

## Como funciona

### Passo a passo: o que acontece a cada chamada de um agente

Um agente funciona num laço. Cada volta custa mais que a anterior se você não cuidar do contexto:

1. **Montar o prompt:** instruções + definições de ferramentas + histórico até agora.
2. **Chamar o modelo.** Você paga pela entrada inteira.
3. **O modelo pede uma ferramenta** (por exemplo, `buscar("reembolso")`).
4. **Você executa e devolve o resultado**, que entra no histórico.
5. **Volte ao passo 1.** O histórico ficou maior.

Quem arruma a mesa age entre os passos 4 e 5: decide o que continua no histórico, o que vira resumo e o que sai.

### Experimento: quanto custa não arrumar

Para ver o tamanho do efeito, simulei esse laço em Python (sem chamar nenhum modelo). Cada resultado de ferramenta tem cerca de 2.000 tokens, o agente dá 40 passos, e a cada chamada o histórico inteiro é reenviado. Comparei deixar tudo contra manter só os 3 resultados mais recentes inteiros e trocar os antigos por uma frase curta. Contei tokens com o `tiktoken` (`o200k_base`), que é só uma aproximação: o tokenizador do Claude é outro.

```
tokens por resultado: 1998
poda=False: histórico no passo 40 =  80248 tokens | soma enviada nas 40 chamadas =   1565000
poda=True : histórico no passo 40 =   6655 tokens | soma enviada nas 40 chamadas =    240326
```

Sem poda, o agente envia no total 1,565 milhão de tokens de entrada; com poda, 240 mil, cerca de 85% menos. A 2 dólares por MTok (preço de entrada do Sonnet 5.5 em nov/2026 [8]), isso é aproximadamente US$ 3,13 contra US$ 0,48 por tarefa. O custo por passo, que era crescente, fica quase plano. Uma ressalva importante: essa conta ignora o cache de prompt, que muda a história, como veremos mais abaixo.

![Gráfico de linhas com o passo do agente (1 a 40) no eixo horizontal e os tokens no histórico no vertical. A linha cinza, sem poda, sobe reta até 80.248 tokens no passo 40. A linha dourada, que mantém os 3 últimos resultados, sobe até 6.655 e fica quase plana. A soma enviada nas 40 chamadas é 1.565.000 contra 240.326 (menos 85%). Simulação com cerca de 2.000 tokens por resultado.](./img/crescimento-do-contexto.png)

### As peças do contexto, do mais fixo ao mais dinâmico

O artigo da Anthropic [1] organiza o assunto assim (resumo com minhas palavras):

**O que fica sempre no prompt**

- **Instruções (system prompt) na "altitude" certa.** Nem uma lista de regras rígidas do tipo "se X faça Y", que quebra nos casos que você não previu, nem um texto vago que supõe que o modelo já sabe tudo. Comece com o mínimo, teste, e acrescente regras só quando observar falhas [1].
- **Ferramentas enxutas.** Cada ferramenta com função clara e sem sobreposição. A regra do artigo: se uma pessoa não consegue dizer qual ferramenta usar numa situação, o agente também não consegue [1].
- **Poucos exemplos bons e variados**, em vez de uma lista de todos os casos de borda [1].

**O que entra só quando precisa (just-in-time)**

Em vez de despejar tudo no começo, o agente guarda referências leves (nome de arquivo, uma consulta, um link) e busca o conteúdo quando precisa. O Claude Code funciona assim: carrega arquivos como o `CLAUDE.md` logo de início, e usa `glob` e `grep` para achar o resto na hora. Para analisar bases grandes, escreve consultas e usa comandos como `head` e `tail`, de modo que os dados completos nunca entram no contexto [1]. O custo dessa abordagem é ser mais lenta, e por isso muitos sistemas misturam as duas: um pouco carregado antes, por velocidade, e o resto sob demanda [1]. É parente do RAG: traga os 5 melhores trechos, não 50 (veja [Reranking](../02-rag/03-reranking.md)).

**Tarefas longas, maiores que a janela**

O artigo descreve três técnicas [1]:

- **Compactação:** perto do limite, o histórico vira um resumo e uma janela nova começa com ele. O Claude Code, segundo o artigo, mantém decisões de arquitetura, bugs não resolvidos e detalhes de implementação, descarta saídas de ferramenta redundantes e retém os cinco arquivos acessados mais recentemente. Apagar só os resultados antigos de ferramentas é a versão mais leve.
- **Anotações (note-taking):** o agente escreve notas fora da janela (uma lista de tarefas, um arquivo `NOTES.md`) e as relê depois, para não perder o fio.
- **Subagentes:** cada um trabalha numa janela limpa, pode usar dezenas de milhares de tokens explorando, e devolve só um resumo de 1.000 a 2.000 tokens para o agente principal.

Segundo o artigo: compactação para conversas longas de vai e vem; anotações para trabalho com marcos claros; subagentes para pesquisa em paralelo [1].

Uma fonte de campo reforça a lógica do "arquivo como memória": o time do Manus conta que mantém a compressão sempre recuperável (guarda a URL ou o caminho do arquivo em vez do conteúdo completo), usa o sistema de arquivos como memória "sem limite de tamanho e persistente" e reescreve uma lista de tarefas a cada passo para manter o objetivo perto do fim do contexto, onde o modelo presta mais atenção. Eles medem entrada cerca de 100 vezes maior que a saída num agente típico, e tratam a taxa de acerto do cache como a métrica mais importante [5].

![Três colunas com o mesmo agente de 40 passos, cada resultado com 2.000 tokens. Tudo no histórico: pilha alta, 80.248 tokens. Poda: só os 3 últimos resultados inteiros e os antigos trocados por "\[resultado removido para economizar contexto\]", 6.655 tokens. Compactação com anotações: um resumo no topo, só os passos recentes e um arquivo NOTES.md fora do contexto, com altura ilustrativa.](./img/arrumando-a-mesa.png)

### O que a API oferece

A documentação da Anthropic descreve estas ferramentas [3][4][6]:

- **Edição de contexto (context editing):** remove conteúdo específico do prompt, como resultados antigos de ferramentas e, opcionalmente, blocos de raciocínio, antes de o modelo vê-lo. O seu programa continua com o histórico completo. É um recurso beta, ativado com o header `anthropic-beta: context-management-2025-06-27` e o parâmetro `context_management`. A estratégia `clear_tool_uses_20250919` troca os resultados mais antigos por um texto curto de aviso. Seus controles: `trigger` (quando começar; padrão 100.000 tokens de entrada), `keep` (quantos pares recentes manter; padrão 3), `clear_at_least` (mínimo de tokens que precisa sair, senão a limpeza é pulada), `exclude_tools` (ferramentas que nunca são limpas) e `clear_tool_inputs` (limpar também os argumentos) [3]. Outra estratégia, `clear_thinking_20251015`, cuida dos blocos de raciocínio de turnos antigos, e vem primeiro na lista de `edits` se você combinar as duas. A resposta traz `context_management.applied_edits`, dizendo o que foi limpo [3].
- **Compactação (compaction):** resume o histórico no servidor e o substitui por um bloco de resumo, sem você escrever o código do resumo. A versão "por limite de tokens" usa o header `compact-2026-01-12` e a edição `compact_20260112`, com `trigger` padrão de 150.000 tokens de entrada (mínimo de 50.000). A resposta começa com um bloco `compaction`, e você devolve a resposta inteira na chamada seguinte; a API ignora tudo que veio antes do último bloco de compactação [4]. A própria documentação avisa que existe também a compactação "sob demanda" (você pede o resumo quando quer, com outro header beta), e que ela deve ser preferida onde estiver disponível [4]. Os dois estão em beta.
- **Ferramenta de memória (memory tool):** o modelo grava e lê arquivos de notas num diretório `/memories`, mas quem executa as operações (`view`, `create`, `str_replace`, `insert`, `delete`, `rename`) é o **seu** programa, guardando onde você quiser. Você a liga com `{"type": "memory_20250818", "name": "memory"}`. Ela serve para informação que precisa sobreviver à limpeza do contexto ou durar entre sessões [6].

Elas se combinam: com memória e edição de contexto juntas, o modelo recebe um aviso quando o contexto se aproxima do limite de limpeza e pode salvar o que importa nos arquivos antes de os resultados sumirem [3]. A doc também sugere pareá-la com a compactação: o resumo mantém o contexto ativo pequeno, e a memória guarda o que precisa sobreviver ao resumo [6].

Nomes e headers beta mudam; confirme na documentação antes de usar.

### Mas cada poda não quebra o cache?

Quebra, e é o ponto mais traiçoeiro desta técnica. O [Prompt caching](04-prompt-caching.md) reaproveita o começo do prompt que não mudou. Se você altera uma mensagem antiga, tudo dali em diante deixa de bater com o cache. A doc de edição de contexto diz isso do jeito direto: limpar resultados de ferramentas invalida os trechos em cache a partir do ponto limpo, e por isso existe o `clear_at_least`, para que cada limpeza remova tokens suficientes para valer a pena pagar a escrita de um novo cache [3]. Na prática: limpe em saltos grandes e raros, não um pouquinho a cada turno. Isso também explica por que o meu experimento, que poda a cada passo, é um limite superior de economia: com cache, o ganho real é menor.

## Na prática

A função abaixo é a que rodei no experimento. Ela percorre o histórico, mantém completos só os 3 últimos resultados de ferramentas e troca os mais antigos por uma frase curta. É uma versão sua, do lado do cliente, que não depende do recurso beta. Roda sem chave de API (é só manipulação de listas).

```python
def podar_resultados(mensagens: list[dict], manter: int = 3) -> list[dict]:
    """Troca resultados antigos de ferramentas por um marcador curto."""
    # 1) acha a posição de todos os resultados de ferramenta no histórico
    indices = [
        (i, j)
        for i, m in enumerate(mensagens)
        if m["role"] == "user" and isinstance(m["content"], list)
        for j, bloco in enumerate(m["content"])
        if bloco.get("type") == "tool_result"
    ]
    # 2) todos, menos os `manter` mais recentes, viram um marcador
    for i, j in indices[:-manter]:
        mensagens[i]["content"][j]["content"] = "[resultado removido para economizar contexto]"
    return mensagens
```

Teste que fiz: com 6 resultados e `manter=3`, a saída mostrou os três primeiros virando `[resultado r...` e os três últimos intactos (`r3r3r3r3r3`, `r4r4r4r4r4`, `r5r5r5r5r5`). A função altera a lista recebida; para preservar o histórico completo (auditoria), passe uma cópia (`copy.deepcopy`). Esvazie o conteúdo do `tool_result`, mas não remova o bloco: cada `tool_use` precisa do seu par.

Para usar a versão da API (não executada aqui, porque exige chave e o header beta), o formato da documentação é este [3]:

```python
import anthropic

client = anthropic.Anthropic()

resposta = client.beta.messages.create(
    betas=["context-management-2025-06-27"],   # header beta da edição de contexto
    model="claude-sonnet-5-5",
    max_tokens=4096,
    messages=mensagens,                        # seu histórico completo
    tools=ferramentas,                         # as suas ferramentas
    context_management={
        "edits": [
            {
                "type": "clear_tool_uses_20250919",
                "trigger": {"type": "input_tokens", "value": 30000},   # começa a limpar acima disso
                "keep": {"type": "tool_uses", "value": 3},             # mantém os 3 mais recentes
                "clear_at_least": {"type": "input_tokens", "value": 5000},  # só vale se limpar isso
                "exclude_tools": ["web_search"],                       # nunca limpa esta ferramenta
            }
        ]
    },
)
print(resposta.context_management)   # applied_edits: o que foi limpo nessa chamada
```

Para saber a hora de agir no cliente, olhe `usage.input_tokens` da última resposta. O endpoint de contagem de tokens aceita a mesma configuração `context_management` e devolve a contagem antes e depois da edição [3].

## Decisões e trade-offs

- **Podar ou resumir?** Podar resultado de ferramenta é barato e quase sem perda. Resumir preserva o fio da conversa, mas custa uma chamada e pode perder detalhes que só farão falta depois.
- **Quando limpar?** O padrão da doc de edição é 100.000 tokens [3], mas o ponto ideal depende do seu agente. Teste gatilhos diferentes e compare a nota nos evals.
- **Subagentes:** valem quando o trabalho pode ser dividido ou é maior que uma janela. Numa sequência de passos dependentes que cabe em um contexto, a Anthropic mediu que um modelo só, com menos esforço, saiu na frente [7].
- **Janela grande não é meta:** modelos Claude 4.6 e posteriores (exceto o Haiku 5.5) têm janela de 1M de tokens ao preço normal por token [8]. É um limite, não um convite para encher. O Haiku 5.5 cobra mais quando o prompt passa de 100.000 tokens: de US$ 0,10 para US$ 0,50 por MTok de entrada, em nov/2026 [8].
- **Memória externa** (arquivos, banco de dados) serve para o que precisa durar entre sessões. Cuide da segurança: valide cada caminho para o modelo não sair do `/memories`, limite o tamanho dos arquivos e apague o que não é mais acessado [6].

## Erros comuns

- Mandar o histórico inteiro "por segurança".
- Colocar 50 trechos de RAG no prompt em vez de reordenar e enviar 5.
- Resumir sem medir: o resumo perde a regra importante e o agente a viola 20 passos depois.
- Podar a cada turno e destruir o cache.
- Instruções com dezenas de regras para casos raros, em vez de alguns exemplos bons.

## Resumo para fixar

- Contexto é tudo que o modelo vê em uma chamada; você paga por ele inteiro a cada volta, e a qualidade tende a cair quando ele enche (context rot).
- Meta: o menor conjunto de tokens de alto sinal. Instruções enxutas, ferramentas claras, poucos exemplos bons.
- Traga informação sob demanda (just-in-time) em vez de carregar tudo no começo.
- Para tarefas longas: compactação, anotações em arquivo e subagentes com janela limpa.
- Na API: edição de contexto (`clear_tool_uses_20250919`, beta), compactação (`compact_20260112`, beta) e ferramenta de memória (`memory_20250818`).
- Limpar resultados invalida o cache a partir do ponto limpo. Limpe em saltos grandes (`clear_at_least`), meça custo e nota antes e depois.

## Como estudar

1. Leia o artigo da Anthropic [1] inteiro; ele é o texto de referência do roadmap. Depois leia a página de edição de contexto [3] e anote os parâmetros de `clear_tool_uses`.
2. Exercício pequeno (sem chave): rode a função `podar_resultados` numa lista de 40 pares `tool_use`/`tool_result` com 2.000 tokens cada, e conte os tokens do histórico (com `tiktoken`) antes e depois. Resultado esperado: algo como 80 mil contra 6 mil tokens no passo 40.
3. Com um agente seu (precisa de chave): registre `input_tokens` de cada chamada, aplique a poda e compare custo total e nota nos evals.

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026; as durações vêm da busca do YouTube. As descrições se baseiam só em título, canal e duração.

- **"Engenharia de Contexto: A Chave para Construir Agentes de IA que Realmente Funcionam (com exemplos)"**, canal Ronnald Hawk | Engenharia de IA, cerca de 19 minutos e 24 segundos, em português. Apresenta engenharia de contexto para agentes, com exemplos; bom ponto de partida em português. https://www.youtube.com/watch?v=aMJUnOeOs2k
- **"Context engineering explained: What every AI developer should know"**, canal Google Cloud Tech, cerca de 10 minutos, em inglês. Explicação curta do que é engenharia de contexto, para quem quer o panorama antes do artigo. https://www.youtube.com/watch?v=BBPQYtR7oUk
- **"Context Engineering for Agents"**, canal LangChain, cerca de 22 minutos, em inglês. Palestra sobre engenharia de contexto para agentes; serve para quem já constrói agentes e quer ver as técnicas organizadas. https://www.youtube.com/watch?v=4GiqzUHD5AA
- **"Effective Context Engineering for AI Agents (why agents still fail in practice)"**, canal Dave Ebbelaar, cerca de 25 minutos, em inglês. Pelo título, comenta o tema do artigo de referência da Anthropic e por que agentes ainda falham na prática. https://www.youtube.com/watch?v=nkJXADeI62c

## Conecta com

- [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md): o limite em tokens que tudo isto tenta respeitar.
- [Reranking](../02-rag/03-reranking.md): trazer 5 trechos bons em vez de 50.
- [Agentes](../03-agentes/02-agentes.md) e [Multi-agente](../03-agentes/03-multi-agente.md): onde o contexto cresce a cada passo, e onde subagentes de janela limpa entram.
- [Prompt caching](04-prompt-caching.md): o que a poda pode quebrar, e como evitar.
- [Escolha de modelo](01-escolha-de-modelo.md): modelo menor para subagentes e etapas simples.

## Fontes

1. Anthropic Applied AI, "Effective context engineering for AI agents", 29/09/2025 (roadmap). https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
2. Kelly Hong, Anton Troynikov, Jeff Huber (Chroma), "Context Rot: How Increasing Input Tokens Impacts LLM Performance", 14/07/2025. https://www.trychroma.com/research/context-rot
3. Anthropic, "Context editing" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/build-with-claude/context-editing
4. Anthropic, "Compaction" e "Compaction at a token threshold" (Claude Docs), consultados em nov/2026. https://platform.claude.com/docs/en/build-with-claude/compaction e https://platform.claude.com/docs/en/build-with-claude/compaction-threshold
5. Manus, "Context Engineering for AI Agents: Lessons from Building Manus". https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus
6. Anthropic, "Memory tool" (Claude Docs). https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool
7. Anthropic, "Optimizing for cost and intelligence" (Claude Docs). https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence
8. Anthropic, "Pricing" (Claude Docs), seções de preços e Long context pricing, em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
