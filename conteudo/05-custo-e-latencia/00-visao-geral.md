---
titulo: Custo e latência
etapa: 05 · Custo e latência
ordem: 0
resumo: Como fazer um sistema de IA que já funciona custar menos e responder mais rápido, escolhendo o modelo certo, usando cache, streaming e batch, e mandando só o contexto que importa.
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## Em uma frase

Imagine um restaurante que serve comida boa, mas cobra caro e demora. Esta etapa é sobre fazer o mesmo prato custar menos e chegar mais rápido, sem piorar o sabor. Nos sistemas de IA, isso quer dizer reduzir o custo por pergunta e o tempo de resposta, medindo antes e depois.

## O que esta etapa cobre

Dois termos para começar. **Custo** é quanto você paga à API; ela cobra por **token**, um pedacinho de texto (parecido com uma sílaba). **Latência** é o tempo entre a pergunta e a resposta. Um sistema que funciona na demonstração costuma ficar caro e lento quando muita gente usa. As cinco alavancas desta etapa atacam isso de ângulos diferentes:

| Alavanca | Reduz | Como |
| :--- | :--- | :--- |
| Escolha de modelo | custo e latência | cada etapa no menor modelo e esforço que passa nos evals |
| Streaming | latência percebida | tokens aparecem conforme são gerados |
| Context engineering | custo, latência e erros | só o que importa entra no contexto |
| Prompt caching | custo de entrada e tempo até o primeiro token | prefixo repetido é lido do cache |
| Batch | custo (50%) | trabalho sem pressa roda assíncrono |

Os números citados nesta etapa (preços, descontos, TTLs e limites) são da documentação oficial da Anthropic em nov/2026 e mudam com o tempo. Confira a página de preços [1] antes de decidir.

## Ordem sugerida de estudo

1. [Escolha de modelo](01-escolha-de-modelo.md): a maior alavanca isolada, porque define o preço base de tudo.
2. [Streaming](02-streaming.md): rápido de aplicar e muda a percepção do usuário.
3. [Context engineering](03-context-engineering.md): entende o que entra no prompt.
4. [Prompt caching](04-prompt-caching.md): só faz sentido depois que você sabe o que é estável no prompt.
5. [Batch](05-batch.md): para tudo o que não tem usuário esperando.

Pré-requisitos: [Tokens](../01-fundamentos/01-tokens.md) e [Golden set](../04-evals/01-golden-set.md). Sem evals, você não sabe se a economia custou qualidade.

## Projeto prático: cortar custo e latência

### Objetivo

Em palavras simples: você vai pegar o sistema que já fez, medir quanto ele custa e quanto demora, aplicar as técnicas desta etapa e provar com números que ficou melhor. Pegar o RAG da etapa 2 (com os evals da etapa 4) e reduzir custo por pergunta e latência p95, mostrando com números que a qualidade não caiu.

### Passos sugeridos

1. **Congele o baseline.** Fixe o golden set (30 a 50 perguntas), o código, o modelo e os prompts. Rode tudo e guarde os resultados em um arquivo.
2. **Instrumente.** Em cada chamada, registre: etapa, modelo, `usage` (entrada, saída, leitura e escrita de cache), TTFT e tempo total.
3. **Diagnostique.** Some o custo por etapa. Quase sempre uma ou duas etapas dominam: ataque essas.
4. **Troque etapas para modelos menores.** Classificação, reescrita de query e validação são candidatas ao Haiku 5.5; teste também reduzir `effort`. Aprove cada troca só se os evals se mantiverem.
5. **Enxugue o contexto.** Mande menos chunks (rerank e k menor), poda de resultados antigos de tools, system prompt mais curto.
6. **Ligue prompt caching.** Reordene o prompt para o estável vir primeiro e o variável por último. Verifique `cache_read_input_tokens` > 0 e acompanhe a taxa de leitura.
7. **Ligue streaming** na interface e meça o TTFT.
8. **Mova o que dá para batch:** rodar o próprio golden set e a indexação de conteúdo novo.
9. **Rode os mesmos evals** e compare com o baseline.

Faça uma mudança por vez, anotando o efeito de cada uma. Assim você sabe qual alavanca rendeu.

### Como medir

**Custo por pergunta.** É quanto cada pergunta de usuário custa, somando tudo. Para cada pergunta, some o custo de todas as chamadas feitas para respondê-la (inclusive as de classificação e reescrita). Para cada chamada, use os campos de `usage`:

O código abaixo calcula o custo de uma chamada a partir do campo `usage` da resposta, com os preços em dólares por milhão de tokens:

```python
# preços em USD por milhão de tokens (confira na página de preços; nov/2026)
PRECOS = {
    "claude-haiku-5-5":  {"in": 0.10, "out": 0.50, "leitura": 0.01},
    "claude-sonnet-5-5": {"in": 2.00, "out": 10.00, "leitura": 0.10},
}

def custo(modelo: str, u) -> float:
    p = PRECOS[modelo]
    # tokens gravados no cache (custam 1,25x o preço de entrada)
    escrita = u.cache_creation_input_tokens * p["in"] * 1.25   # cache de 5 min
    leitura = u.cache_read_input_tokens * p["leitura"]   # lidos do cache
    # tokens normais de entrada e de saída
    normal = u.input_tokens * p["in"]
    saida = u.output_tokens * p["out"]
    return (escrita + leitura + normal + saida) / 1_000_000
```

Se usar cache de 1 hora, a escrita custa 2x o preço de entrada; se usar batch, multiplique tudo por 0,5 [1]. Reporte a média e a mediana de custo por pergunta, e o total do golden set.

**Latência p95.** A média esconde os piores casos. O p95 responde: "em 95% das vezes, o tempo foi menor que quanto?". É o número que mostra a experiência dos usuários mais azarados. Meça o tempo de relógio de ponta a ponta (da pergunta até o último token) para cada pergunta. O p95 é o valor abaixo do qual ficam 95% das medições: ordene os tempos e pegue o do percentil 95. Com 40 perguntas, o p95 é praticamente o 38º valor, então repita a rodada 3 a 5 vezes para ter amostra melhor. Meça também o TTFT, que é o que o usuário sente com streaming. Rode em horários parecidos entre baseline e versão final, e diferencie chamada com cache frio da com cache quente.

Para o p95, o NumPy faz a conta por você a partir de uma lista de tempos em segundos:

```python
import numpy as np
p95 = float(np.percentile(tempos_em_segundos, 95))
```

**Qualidade.** Use a mesma pontuação dos evals (acerto, recall@k, nota do juiz) no baseline e na versão final.

### Critérios de pronto

- Existe uma tabela antes e depois com: custo médio por pergunta, latência p95 total, TTFT p95 e nota nos evals.
- O custo por pergunta caiu de forma mensurável (uma meta razoável é um corte grande, como 50% ou mais, mas o importante é o número real e a causa).
- A nota nos evals não caiu além de uma margem que você definiu antes (por exemplo, no máximo 2 pontos percentuais).
- Cada troca de modelo está justificada por eval, não por palpite.
- `cache_read_input_tokens` é maior que zero nas chamadas repetidas, e a taxa de leitura está registrada.
- O streaming está ligado na interface e o TTFT medido.
- Pelo menos uma tarefa sem pressa (evals ou indexação) roda em batch.
- Um README curto lista o que foi feito, o efeito de cada mudança e o que você não conseguiu melhorar.

## Fontes

1. Anthropic, "Pricing" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
2. Anthropic, "Choosing the right model" (Claude Docs) (roadmap). https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
