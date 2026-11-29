---
titulo: Custo e latência
etapa: 05 · Custo e latência
ordem: 0
resumo: Como fazer um sistema de IA que já funciona custar menos e responder mais rápido, escolhendo o modelo certo, usando cache, streaming e batch, e mandando só o contexto que importa.
tempo_leitura: 14 min
atualizado_em: 2026-11-28
---

## Em uma frase

Imagine um restaurante que serve comida boa, mas cobra caro e demora. Você não resolveria isso trocando o cardápio inteiro: pediria ao dono que usasse o cozinheiro certo para cada prato, deixasse o molho base pronto de manhã, avisasse o cliente de que o prato já está saindo e preparasse as encomendas grandes de madrugada. Esta etapa é isso para sistemas de IA: fazer o mesmo prato custar menos e chegar mais rápido, sem piorar o sabor, medindo antes e depois.

## O que esta etapa cobre

Dois termos para começar. **Custo** é quanto você paga à API; ela cobra por **token**, um pedacinho de texto (parecido com uma sílaba), com um preço para o que entra e outro, maior, para o que sai. **Latência** é o tempo entre a pergunta e a resposta. Um sistema que funciona na demonstração costuma ficar caro e lento quando muita gente usa, e é nessa hora que esta etapa entra.

A etapa vem depois de ter algo funcionando e avaliado. Otimizar um sistema que ainda erra é como ajustar a velocidade de um carro sem freio: sem os [evals](../04-evals/00-visao-geral.md) da etapa 4, você não sabe se a economia custou qualidade.

### Como as cinco peças se encaixam

Pense numa chamada ao modelo como uma viagem com três trechos: o que você **monta** (o prompt), o que o modelo **lê** (a entrada) e o que ele **escreve** (a saída). Cada alavanca age em um trecho:

- **Escolha de modelo** age no preço de tudo: o mesmo texto custa muito menos num modelo menor, e um esforço de raciocínio menor gera menos tokens de saída.
- **Context engineering** age na montagem: menos texto irrelevante entrando significa menos tokens, menos latência e menos distração para o modelo.
- **Prompt caching** age na leitura: o começo repetido do prompt é lido do cache, a uma fração do preço, e o modelo começa a responder antes.
- **Streaming** age na escrita: não faz a resposta terminar mais cedo, mas mostra as primeiras palavras logo, e a espera parece muito menor.
- **Batch** age na hora de pedir: se ninguém está esperando, o trabalho vai numa fila assíncrona com 50% de desconto.

![Diagrama de uma chamada ao modelo em três caixas em fila, ligadas por setas: "montar o prompt" (context engineering, reduz custo, latência e erros), "ler a entrada" (prompt caching, reduz custo de entrada e TTFT) e "escrever a saída" (streaming, reduz a espera percebida). Por baixo das três, uma faixa "escolha de modelo e esforço", que age no preço de cada etapa e reduz custo e latência. Abaixo, um desvio "sem usuário esperando" leva do batch (pedidos sem pressa, em lote) a uma fila assíncrona, que reduz o custo em 50%.](./img/alavancas-custo-latencia.png)

Veja o resumo:

| Alavanca | Reduz | Como |
| :--- | :--- | :--- |
| Escolha de modelo | custo e latência | cada etapa no menor modelo e esforço que passa nos evals |
| Streaming | latência percebida | tokens aparecem conforme são gerados |
| Context engineering | custo, latência e erros | só o que importa entra no contexto |
| Prompt caching | custo de entrada e tempo até o primeiro token | prefixo repetido é lido do cache |
| Batch | custo (50%) | trabalho sem pressa roda assíncrono |

Os números citados nesta etapa (preços, descontos, TTLs e limites) são da documentação oficial da Anthropic em nov/2026 e mudam com o tempo. Confira a página de preços [1] antes de decidir.

### Três métricas que você vai usar o tempo todo

- **Custo por pergunta:** a soma do custo de todas as chamadas feitas para responder uma pergunta de usuário, incluindo as de classificação, reescrita e validação.
- **TTFT** (time to first token): o tempo até a primeira palavra aparecer. É o que o usuário sente quando há streaming.
- **p95:** o valor abaixo do qual ficam 95% das medições. A média esconde os piores casos; o p95 mostra a experiência dos usuários mais azarados.

## Ordem sugerida de estudo

1. [Escolha de modelo](01-escolha-de-modelo.md): a maior alavanca isolada, porque define o preço base de tudo.
2. [Streaming](02-streaming.md): rápido de aplicar e muda a percepção do usuário.
3. [Context engineering](03-context-engineering.md): entende o que entra no prompt.
4. [Prompt caching](04-prompt-caching.md): só faz sentido depois que você sabe o que é estável no prompt.
5. [Batch](05-batch.md): para tudo o que não tem usuário esperando.

Pré-requisitos: [Tokens](../01-fundamentos/01-tokens.md) e [Golden set](../04-evals/01-golden-set.md).

## Projeto prático: cortar custo e latência

### Objetivo

Em palavras simples: você vai pegar o sistema que já fez, medir quanto ele custa e quanto demora, aplicar as técnicas desta etapa e provar com números que ficou melhor. Pegue o RAG da etapa 2 (com os evals da etapa 4) e reduza custo por pergunta e latência p95, mostrando com números que a qualidade não caiu.

### Passos

1. **Congele o baseline.** Fixe o golden set (30 a 50 perguntas), o código, o modelo e os prompts. Rode tudo e guarde os resultados em um arquivo. Sem esse ponto de partida, nenhuma melhoria é demonstrável.
2. **Instrumente.** Em cada chamada, registre: etapa, modelo, `usage` (entrada, saída, leitura e escrita de cache), TTFT e tempo total. Grave numa tabela ou num arquivo `.jsonl`.
3. **Diagnostique.** Some o custo por etapa. Quase sempre uma ou duas etapas dominam (por exemplo, a geração final com o modelo grande): ataque essas primeiro.
4. **Troque etapas para modelos menores.** Classificação, reescrita de query e validação são candidatas ao Haiku 5.5; teste também reduzir `effort`. Aprove cada troca só se os evals se mantiverem.
5. **Enxugue o contexto.** Mande menos chunks (rerank e k menor), poda de resultados antigos de tools, system prompt mais curto.
6. **Ligue prompt caching.** Reordene o prompt para o estável vir primeiro e o variável por último. Verifique `cache_read_input_tokens` maior que zero e acompanhe a taxa de leitura.
7. **Ligue streaming** na interface e meça o TTFT.
8. **Mova o que dá para batch:** rodar o próprio golden set e a indexação de conteúdo novo.
9. **Rode os mesmos evals** e compare com o baseline.

Faça uma mudança por vez, anotando o efeito de cada uma. Assim você sabe qual alavanca rendeu, e consegue desfazer a que piorou.

### Como medir

**Custo por pergunta.** Para cada pergunta, some o custo de todas as chamadas feitas para respondê-la. Para cada chamada, use os campos de `usage`. O código abaixo calcula o custo de uma chamada, com os preços em dólares por milhão de tokens:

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

**Latência p95.** Meça o tempo de relógio de ponta a ponta (da pergunta até o último token) para cada pergunta. Para o p95, ordene os tempos e pegue o do percentil 95. Com 40 perguntas, o p95 é praticamente o 38º valor, então repita a rodada 3 a 5 vezes para ter amostra melhor. O NumPy faz a conta a partir de uma lista de tempos em segundos:

```python
import numpy as np
p95 = float(np.percentile(tempos_em_segundos, 95))
```

Meça também o TTFT. Rode em horários parecidos entre baseline e versão final, e diferencie chamada com cache frio (primeira vez) da com cache quente.

**Qualidade.** Use a mesma pontuação dos evals (acerto, recall@k, nota do juiz) no baseline e na versão final.

### Critérios de pronto

- Existe uma tabela antes e depois com: custo médio por pergunta, latência p95 total, TTFT p95 e nota nos evals.
- O custo por pergunta caiu de forma mensurável. Uma meta razoável é um corte grande, como 50% ou mais, mas o importante é o número real e a causa.
- A nota nos evals não caiu além de uma margem que você definiu **antes** de começar (por exemplo, no máximo 2 pontos percentuais).
- Cada troca de modelo está justificada por eval, não por palpite.
- `cache_read_input_tokens` é maior que zero nas chamadas repetidas, e a taxa de leitura está registrada.
- O streaming está ligado na interface e o TTFT medido.
- Pelo menos uma tarefa sem pressa (evals ou indexação) roda em batch.
- Um README curto lista o que foi feito, o efeito de cada mudança e o que você não conseguiu melhorar.

### Armadilhas comuns

- **Otimizar sem baseline.** Sem a rodada inicial guardada, "ficou mais rápido" é impressão, não resultado.
- **Mudar várias coisas de uma vez.** Se custo e qualidade mudam juntos, você não sabe quem causou o quê.
- **Esquecer a primeira chamada do cache.** Ela custa mais que uma chamada normal (gravar custa 1,25x). Meça a média de várias perguntas, não uma só [2].
- **Cache que nunca acerta.** Um dado variável no começo do prompt (data, nome do usuário) muda o prefixo e zera `cache_read_input_tokens`.
- **Medir a latência só com média.** Um p95 alto com média boa é o que os usuários reclamam.
- **Trocar para um modelo menor sem rodar os evals.** A queda de qualidade pode ser silenciosa.
- **Ignorar tokenizador e `max_tokens` ao trocar de modelo.** Modelos mais novos podem gerar cerca de 30% mais tokens para o mesmo texto [1]; um `max_tokens` apertado pode cortar a resposta.
- **Pôr batch onde há usuário esperando.** O lote pode levar até 24 horas [3].
- **Confiar em preços decorados.** Eles mudam; leia a página de preços na data do experimento.

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026; as durações vêm da página do vídeo. As descrições se baseiam em título e canal.

- **"LLM Cost and Latency: Prompt Caching, Model Routing and Batching"**, canal Techie Ennum Naan, cerca de 13 minutos, em inglês. Panorama que reúne três das alavancas desta etapa (cache, escolha de modelo e batch) num vídeo só. https://www.youtube.com/watch?v=Xk6aVm8MbQ0
- **"How to Calculate LLM Token Costs (and Lower Your AI Bill)"**, canal AgileWoW, cerca de 10 minutos, em inglês. Ensina a calcular o custo de tokens e a reduzir a fatura; serve para praticar a conta do passo "Como medir". https://www.youtube.com/watch?v=5I_2ROtwTCM
- **"Cost Optimization Techniques for LLM Applications — Faster, Cheaper & Scalable AI | Uplatz"**, canal Uplatz, cerca de 7 minutos, em inglês. Visão rápida de técnicas de otimização de custo em aplicações com LLM, para um primeiro contato. https://www.youtube.com/watch?v=KkE2NJpnq2s

## Fontes

1. Anthropic, "Pricing" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
2. Anthropic, "Prompt caching" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/build-with-claude/prompt-caching
3. Anthropic, "Batch processing" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/build-with-claude/batch-processing
4. Anthropic, "Choosing the right model" (Claude Docs) (roadmap). https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
