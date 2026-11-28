---
titulo: Escolha de modelo
etapa: 05 · Custo e latência
ordem: 1
resumo: Usar o menor modelo (e o menor esforço) que ainda passa nos seus testes, e reservar os modelos grandes para os problemas difíceis, é a forma mais forte de economizar.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Pense em contratar pessoas: você não chama o especialista mais caro para separar correspondência. Com modelos de IA é igual: cada etapa do seu sistema deve usar o modelo mais barato e rápido que ainda faz o trabalho bem.

## Por que isso importa

Imagine um assistente de suporte que, para cada pergunta, faz quatro coisas: entende a intenção, reescreve a busca, escreve a resposta e confere o resultado. Se as quatro etapas usam o modelo mais poderoso, você paga caro por tarefas simples e ainda espera mais.

A diferença de preço é enorme. A API cobra por **token**, que é um pedacinho de texto (algo como uma sílaba ou uma palavra curta). O preço é dado por milhão de tokens, abreviado MTok. Em nov/2026, segundo a página de preços da Anthropic [1]:

| Modelo | Entrada (o que você envia) | Saída (o que o modelo escreve) |
| :--- | :--- | :--- |
| Haiku 5.5 (prompts até 100 mil tokens) | $0,10 | $0,50 |
| Sonnet 5.5 | $2 | $10 |
| Opus 5.5 | $4 | $20 |
| Fable 5.2 | $8 | $40 |

Faça a conta para uma chamada com 3.000 tokens de entrada e 400 de saída. Custa cerca de $0,0005 no Haiku 5.5, $0,010 no Sonnet 5.5, $0,020 no Opus 5.5 e $0,040 no Fable 5.2. O Haiku sai uns 20 vezes mais barato que o Sonnet. Com milhares de usuários, isso decide se o produto se paga.

## Como funciona

### A família de modelos

Pense nos modelos como tamanhos de uma mesma ferramenta. A documentação oficial descreve assim [2]:

- **Haiku 5.5** (`claude-haiku-5-5`): o mais rápido e barato. Bom para tempo real, grande volume e tarefas simples.
- **Sonnet 5.5** (`claude-sonnet-5-5`): equilíbrio entre velocidade e capacidade, para o trabalho do dia a dia.
- **Opus 5.5** (`claude-opus-5-5`): para programação e tarefas complexas com muitos passos. A doc o indica como ponto de partida para a maioria das cargas.
- **Fable 5.2** (`claude-fable-5-2`): o mais capaz aberto a todos os clientes, para raciocínio muito exigente.

Um detalhe do Haiku 5.5: acima de 100 mil tokens no prompt, o preço sobe (entrada $0,50 e saída $2,50 por MTok) [1].

### Duas formas de começar

A documentação sugere dois caminhos [2]:

1. **Eficiência primeiro:** comece pelo Haiku 5.5, teste, e só suba de modelo se algo realmente faltar. Ótimo para protótipos e tarefas de alto volume.
2. **Capacidade primeiro:** comece pelo Opus 5.5 para ter uma boa referência e vá reduzindo (menos esforço ou modelo menor) enquanto a qualidade se mantém.

Nos dois casos, quem decide é um **eval**: um conjunto de perguntas suas, com respostas esperadas, usado para dar nota ao sistema. A doc diz que ter um bom conjunto de testes é o passo mais importante [2].

### O botão de esforço

Antes de trocar de modelo, existe outro botão: o **esforço** (`effort`). Ele diz ao modelo quanto "pensar" antes de responder. Os níveis são `low`, `medium`, `high`, `xhigh` e `max`, e afetam todos os tokens da resposta, inclusive o raciocínio interno e as chamadas de ferramentas [3]. A doc de escolha de modelo diz que ajustar o esforço costuma ser melhor que trocar de modelo [2].

O padrão varia: `high` na maioria dos modelos, `medium` no Opus 5.5 e no Haiku 5.5 [3]. Para o Haiku 5.5, a recomendação é começar em `medium` e usar `low` em chat e tarefas simples e frequentes [3].

### Combinar modelos

Dá para usar mais de um modelo no mesmo fluxo. A Anthropic descreve dois padrões [4]: um modelo pequeno conduz o trabalho e consulta o grande só quando precisa; ou um modelo grande planeja e delega o trabalho em volume a modelos menores. Os números dela são internos e indicativos, mas o recado é claro: delegar compensou quando o trabalho era grande demais para um único contexto. Quando era uma sequência de passos dependentes, um modelo só, com esforço menor, saiu na frente [4].

### Gateways

Um gateway é um "guichê único" para vários provedores. O OpenRouter oferece um endereço único para centenas de modelos, com fallback automático (se um falha, tenta outro) e compatibilidade com o SDK da OpenAI [5]. É útil para comparar provedores; para usar só Claude, a API da Anthropic basta.

## Na prática

O código abaixo monta um "porteiro": o Haiku lê a pergunta e diz se é simples ou difícil, e só as difíceis vão para o modelo maior. Você verá que a mesma função responde com modelos diferentes conforme a pergunta.

```python
import anthropic

client = anthropic.Anthropic()  # lê a chave da variável ANTHROPIC_API_KEY

def classificar(pergunta: str) -> str:
    """O Haiku decide: a pergunta é 'simples' ou 'dificil'?"""
    r = client.messages.create(
        model="claude-haiku-5-5",          # modelo barato para tarefa simples
        max_tokens=10,                     # resposta de uma palavra
        output_config={"effort": "low"},   # pouco esforço: a tarefa é fácil
        system="Responda só 'simples' ou 'dificil'. Dificil = exige comparar "
               "várias fontes ou raciocinar em vários passos.",
        messages=[{"role": "user", "content": pergunta}],
    )
    # a resposta vem em blocos; pegue o primeiro de tipo "text" (podem existir outros tipos)
    texto = next((b.text for b in r.content if b.type == "text"), "")
    return texto.strip().lower()

def responder(pergunta: str, contexto: str) -> str:
    # escolhe o modelo conforme a dificuldade
    modelo = "claude-opus-5-5" if classificar(pergunta) == "dificil" else "claude-sonnet-5-5"
    r = client.messages.create(
        model=modelo,
        max_tokens=1024,
        messages=[{"role": "user",
                   "content": f"Contexto:\n{contexto}\n\nPergunta: {pergunta}"}],
    )
    # procura o bloco do tipo texto (pode haver blocos de raciocínio antes dele)
    return next((b.text for b in r.content if b.type == "text"), "")
```

Para validar a troca, rode o mesmo conjunto de perguntas com cada modelo e compare nota, custo e tempo lado a lado.

## Decisões e trade-offs

- **Classificar, extrair dados, rotear, reescrever buscas:** comece pelo Haiku 5.5.
- **Resposta final de um RAG:** o Sonnet 5.5 costuma ser um bom meio-termo; teste o Haiku antes de descartá-lo.
- **Raciocínio longo e código complexo:** Opus 5.5. Fable 5.2 só se os testes em `xhigh` ou `max` ainda ficarem aquém [2].
- **Tokenizador:** modelos a partir do Claude 4.7 geram cerca de 30% mais tokens para o mesmo texto [1]. Ao comparar custos, meça tokens reais.
- **Fast mode:** gera até 2,5 vezes mais tokens por segundo, a preço premium, em modelos selecionados (inclui Opus 5.5 e Fable 5.2) [1]. Só vale se a velocidade de escrita for o gargalo.
- Preços mudam: confira a página oficial antes de decidir.

## Erros comuns

- Escolher o modelo pela fama, sem testar com seus dados.
- Comparar modelos usando o mesmo prompt, sem ajustá-lo: cada modelo reage de um jeito.
- Copiar o nível de esforço de um modelo para outro sem testar de novo; os níveis são calibrados de forma diferente em cada um [3].
- Esquecer que a saída custa 5 vezes mais que a entrada nos modelos 5.5 [1].
- Esquecer que o raciocínio interno também conta nos tokens de saída.
- Trocar de modelo no meio de uma conversa e perder o cache de prompt (veja [Prompt caching](04-prompt-caching.md)).

## Como estudar

1. Leia a página "Choosing a model" [2] e a de esforço [3].
2. Exercício: separe 20 perguntas, rode no Haiku 5.5, no Sonnet 5.5 e no Opus 5.5, e monte uma tabela com acertos, custo por pergunta (o campo `usage` da resposta traz os tokens) e tempo. Decida qual modelo vai em cada etapa.

## Conecta com

- [Tokens](../01-fundamentos/01-tokens.md)
- [Golden set](../04-evals/01-golden-set.md)
- [Prompt caching](04-prompt-caching.md)
- [Retries e fallbacks](../07-producao/02-retries-e-fallbacks.md)
- [Visão geral da etapa](00-visao-geral.md)

## Fontes

1. Anthropic, "Pricing" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
2. Anthropic, "Choosing the right model" (Claude Docs) (roadmap). https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
3. Anthropic, "Effort" (Claude Docs). https://platform.claude.com/docs/en/build-with-claude/effort
4. Anthropic, "Optimizing for cost and intelligence" (Claude Docs). https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence
5. OpenRouter, "OpenRouter Docs" (roadmap). https://openrouter.ai/docs
