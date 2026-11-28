---
titulo: Context engineering
etapa: 05 · Custo e latência
ordem: 3
resumo: Escolher com cuidado o que o modelo vê a cada passo, e o que fica de fora, reduz custo e melhora a resposta, principalmente em agentes que trabalham por muito tempo.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Pense na mesa de trabalho de alguém: com só os papéis certos por cima, a pessoa rende; com 200 papéis espalhados, se perde. Context engineering é arrumar a mesa do modelo, deixando nela o menor conjunto possível de informação realmente útil.

## Por que isso importa

O **contexto** é tudo o que o modelo enxerga em uma chamada: instruções, histórico da conversa, documentos e resultados de ferramentas. Ele não tem memória própria entre chamadas; a cada vez, você reenvia tudo, e paga por tudo.

Agora imagine um agente (um programa em que o modelo decide os próprios passos) que pesquisa em 40 etapas. Cada resultado de busca fica no histórico e é reenviado em todas as chamadas seguintes. Se ele guarda 30 resultados de 2.000 tokens, são 60.000 tokens de peso extra em cada nova chamada, mesmo que só 2 resultados ainda sirvam.

O custo cresce, a resposta demora mais, e a qualidade cai. O time de Applied AI da Anthropic chama esse efeito de *context rot* ("apodrecimento do contexto"): quanto mais cheia a janela, pior o modelo tende a lembrar das informações [1]. A explicação deles é um "orçamento de atenção": cada token novo disputa a atenção do modelo com todos os outros [1]. Contexto é um recurso limitado, não uma lixeira.

## Como funciona

O artigo de referência da Anthropic [1] divide o assunto em partes. Vou resumir do mais simples ao mais avançado, com minhas palavras.

### 1. O que fica sempre no prompt

- **Instruções (system prompt) na medida certa.** Nem uma lista de regras rígidas do tipo "se X faça Y", nem um texto vago que supõe que o modelo já sabe tudo. Comece curto e acrescente regras só quando observar falhas [1].
- **Ferramentas enxutas.** Cada ferramenta com função clara e sem sobreposição. Muitas ferramentas parecidas deixam o modelo indeciso [1].
- **Poucos exemplos bons e variados**, em vez de uma lista de todos os casos de borda [1].

### 2. O que entra só quando precisa (just-in-time)

Em vez de despejar tudo no começo, o agente guarda referências leves (nome de arquivo, uma consulta, um link) e busca o conteúdo quando precisa. Muitos sistemas misturam isso com alguma busca inicial, por velocidade [1]. Isso se parece com o RAG: traga os 5 melhores trechos, não 50.

### 3. Tarefas longas

- **Compactação:** perto do limite, o histórico vira um resumo e uma janela nova começa com ele. Apagar só os resultados antigos de ferramentas é uma versão mais leve [1].
- **Anotações:** o agente escreve notas fora da janela e relê depois, para não perder o fio da meada [1].
- **Subagentes:** cada um trabalha em uma janela limpa e devolve só um resumo curto, na casa de 1.000 a 2.000 tokens, para o agente principal [1].

### 4. O que a API oferece

A documentação da Anthropic descreve três ferramentas [2]:

- **Context editing (edição de contexto):** remove do prompt conteúdo específico, como resultados antigos de ferramentas e, opcionalmente, blocos de raciocínio, antes de o modelo vê-lo. Seu programa continua com o histórico completo. É um recurso beta, ativado com o header `anthropic-beta: context-management-2025-06-27`. A estratégia `clear_tool_uses_20250919` troca os resultados mais antigos por um aviso curto quando o prompt passa de um limite (`trigger`, padrão de 100.000 tokens), mantendo os mais recentes (`keep`, padrão de 3) [2].
- **Compaction (compactação):** resume o histórico e o substitui por um bloco de resumo. A doc recomenda a versão feita no servidor (edição `compact_20260112`) para conversas longas [2].
- **Memory tool (ferramenta de memória):** o modelo grava notas em arquivos fora da conversa para recuperar depois que o contexto for limpo [2].

Nomes e headers beta mudam; confirme na documentação antes de usar.

## Na prática

A função abaixo faz uma "faxina" simples: percorre o histórico, mantém completos só os 3 últimos resultados de ferramentas e troca os mais antigos por uma frase curta. Depois de rodá-la, o histórico fica bem menor, sem depender de recurso beta.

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

Atenção: alterar mensagens antigas **invalida o cache de prompt** a partir do ponto alterado [3]. Por isso a edição de contexto tem o parâmetro `clear_at_least`, que garante que o corte seja grande o bastante para compensar [2]. A regra prática: limpe em saltos grandes e raros, não um pouquinho a cada turno. Veja [Prompt caching](04-prompt-caching.md).

Para saber a hora de limpar, olhe `usage.input_tokens` (somado aos campos de cache) da última resposta, ou conte antes com o endpoint de contagem de tokens.

## Decisões e trade-offs

- **Podar ou resumir?** Podar resultado de ferramenta é barato e quase sem perda. Resumir preserva o fio da conversa, mas custa uma chamada e pode perder detalhes.
- **Quando limpar?** O padrão da doc é 100.000 tokens [2], mas o ponto ideal depende do seu agente. Teste gatilhos diferentes e compare a nota nos evals.
- **Subagentes:** valem quando o trabalho pode ser dividido ou é maior que uma janela. Em uma sequência de passos que cabe em um contexto, a Anthropic mediu que um modelo só, com menos esforço, saiu na frente [4].
- **Janela grande não é meta:** modelos Claude 4.6 e posteriores (exceto o Haiku 5.5) têm janela de 1M de tokens ao preço normal por token [5]. É um limite, não um convite para encher. O Haiku 5.5 cobra mais quando o prompt passa de 100.000 tokens [5].
- **Memória externa** (arquivos, banco de dados) serve para o que precisa durar entre sessões.

## Erros comuns

- Mandar o histórico inteiro "por segurança".
- Colocar 50 trechos de RAG no prompt em vez de reordenar e enviar 5.
- Ferramentas com descrições longas e parecidas entre si.
- Resumir sem medir: o resumo perde a regra importante e o agente a viola 20 passos depois.
- Podar a cada turno e destruir o cache.
- Instruções com dezenas de regras para casos raros, em vez de alguns exemplos bons.

## Como estudar

1. Leia o artigo da Anthropic [1] inteiro. É o texto de referência do roadmap.
2. Leia a página de context editing [2] e anote os parâmetros do `clear_tool_uses`.
3. Exercício: pegue um agente seu com 15 ou mais passos, registre `input_tokens` de cada chamada e faça um gráfico simples. Aplique a poda e compare custo total e nota nos evals.

## Conecta com

- [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md)
- [Reranking](../02-rag/03-reranking.md)
- [Agentes](../03-agentes/02-agentes.md) e [Multi-agente](../03-agentes/03-multi-agente.md)
- [Prompt caching](04-prompt-caching.md)

## Fontes

1. Prithvi Rajasekaran, Ethan Dixon, Carly Ryan, Jeremy Hadfield (Anthropic Applied AI), "Effective context engineering for AI agents", 29/09/2025 (roadmap). https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
2. Anthropic, "Context editing" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/build-with-claude/context-editing
3. Anthropic, "Prompt caching" (Claude Docs). https://platform.claude.com/docs/en/build-with-claude/prompt-caching
4. Anthropic, "Optimizing for cost and intelligence" (Claude Docs). https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence
5. Anthropic, "Pricing" (Claude Docs), seção Long context pricing, em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
