---
titulo: Custo e latência
etapa: 05 · Custo e latência
ordem: 0
resumo: Como fazer um sistema de IA que já funciona custar menos e responder mais rápido, escolhendo o modelo certo, usando cache, streaming e batch, e mandando só o contexto que importa.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
---

## Em um parágrafo

Imagine um restaurante que serve comida boa, mas cobra caro e demora. Você não resolveria isso trocando o cardápio inteiro: pediria ao dono que usasse o cozinheiro certo para cada prato, deixasse o molho base pronto de manhã, avisasse o cliente de que o prato já está saindo e preparasse as encomendas grandes de madrugada. Esta etapa é isso para sistemas de IA: <mark>fazer o mesmo prato custar menos e chegar mais rápido, sem piorar o sabor, medindo antes e depois</mark>.

## O que esta etapa cobre

Dois termos para começar. **Custo** é quanto você paga à API; ela cobra por **token**, um pedacinho de texto (parecido com uma sílaba), com um preço para o que entra e outro, maior, para o que sai. **Latência** é o tempo entre a pergunta e a resposta. <mark>Um sistema que funciona na demonstração costuma ficar caro e lento quando muita gente usa</mark>, e é nessa hora que esta etapa entra.

A etapa vem depois de ter algo funcionando e avaliado. <mark>Otimizar um sistema que ainda erra é como ajustar a velocidade de um carro sem freio</mark>: sem os [evals](../04-evals/00-visao-geral.md) da etapa 4, você não sabe se a economia custou qualidade.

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
- **p95:** o valor abaixo do qual ficam 95% das medições. <mark>A média esconde os piores casos; o p95 mostra a experiência dos usuários mais azarados.</mark>

## Ordem sugerida de estudo

1. [Escolha de modelo](01-escolha-de-modelo.md): a maior alavanca isolada, porque define o preço base de tudo.
2. [Streaming](02-streaming.md): rápido de aplicar e muda a percepção do usuário.
3. [Context engineering](03-context-engineering.md): entende o que entra no prompt.
4. [Prompt caching](04-prompt-caching.md): só faz sentido depois que você sabe o que é estável no prompt.
5. [Batch](05-batch.md): para tudo o que não tem usuário esperando.

Pré-requisitos: [Tokens](../01-fundamentos/01-tokens.md) e [Golden set](../04-evals/01-golden-set.md).

## Quiz: Custo e latência

Pense na resposta antes de abrir. Cada pergunta aplica um tópico da etapa a um caso novo; se errar, o link leva ao tópico.

<details class="quiz">
<summary><span class="quiz-n">1</span> Seu chatbot usa o maior modelo em todas as etapas: classificar a pergunta, buscar e responder. Como decidir onde trocar por um modelo menor?</summary>

Pelo eval. Cada etapa merece o menor modelo que passa no seu eval, e sem eval a escolha é palpite. Comece por onde a conta se concentra, geralmente a resposta. E tente reduzir o esforço antes de trocar de modelo.

Reveja: [Escolha de modelo](01-escolha-de-modelo.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">2</span> Os usuários reclamam que o assistente "demora". A resposta completa leva 8 segundos. Ligar o streaming reduz o custo e o tempo total?</summary>

Não. O custo e o tempo total continuam iguais. O que cai é a espera até a primeira palavra (TTFT), que é o que o usuário sente. Meça TTFT e tempo total em percentis, e desligue o buffer de proxies, senão o streaming chega todo de uma vez.

Reveja: [Streaming](02-streaming.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">3</span> Durante o streaming de uma chamada de ferramenta, você tenta ler o JSON dos argumentos a cada pedaço e o parser vive quebrando. Por quê?</summary>

Os pedaços de argumentos de ferramenta são JSON incompleto. Junte os pedaços e só interprete quando o bloco terminar.

Reveja: [Streaming](02-streaming.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">4</span> Um agente de suporte carrega, no começo de cada conversa, o manual inteiro de 300 páginas "para garantir". O que isso custa, e qual a alternativa?</summary>

Você paga por todo o contexto a cada volta, e a qualidade tende a cair quando ele enche (context rot). Busque o menor conjunto de tokens de alto sinal e traga a informação sob demanda, por uma ferramenta de busca no manual.

Reveja: [Context engineering](03-context-engineering.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">5</span> Você ligou o prompt caching, mas o usage mostra cache_read_input_tokens sempre zero. Seu system prompt começa com a data e a hora atuais. Qual a relação?</summary>

O cache guarda o prefixo, e só vale se ele for idêntico até o ponto de corte. A hora muda a cada chamada, então o prefixo nunca se repete. O que é fixo vai no começo, o que muda vai no fim. Confira também o tamanho mínimo: abaixo dele não há cache, sem aviso.

Reveja: [Prompt caching](04-prompt-caching.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">6</span> Gravar no cache custa mais que a entrada normal. Vale a pena para um system prompt usado só duas vezes?</summary>

Em geral, sim. A gravação custa 1,25 vez a entrada (cache de 5 minutos), e a leitura custa uma fração dela, então compensa já na primeira releitura. E cada leitura renova o prazo.

Reveja: [Prompt caching](04-prompt-caching.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">7</span> Toda noite você gera resumos de 50 mil documentos para o relatório da manhã. Que recurso da API corta essa conta?</summary>

A API de lote (batch): 50% de desconto em entrada e saída, em troca de até 24 horas de espera (em geral, menos de uma). Soma com o prompt caching e com um modelo menor. Ligue cada resultado ao pedido pelo custom_id, porque a ordem não é garantida.

Reveja: [Batch](05-batch.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">8</span> Dá para usar a API de lote no chat de atendimento, para economizar?</summary>

Não. O lote não serve para o que tem usuário esperando, porque a resposta pode levar horas. Para o chat, os caminhos são o prompt caching, um modelo menor por etapa e um contexto mais enxuto.

Reveja: [Batch](05-batch.md)

</details>

## Vídeos para estudar

- **"LLM Cost and Latency: Prompt Caching, Model Routing and Batching"**, canal Techie Ennum Naan, cerca de 13 minutos, em inglês. Panorama que reúne três das alavancas desta etapa (cache, escolha de modelo e batch) num vídeo só. https://www.youtube.com/watch?v=Xk6aVm8MbQ0
- **"How to Calculate LLM Token Costs (and Lower Your AI Bill)"**, canal AgileWoW, cerca de 10 minutos, em inglês. Ensina a calcular o custo de tokens e a reduzir a fatura; serve para praticar a conta do passo "Como medir". https://www.youtube.com/watch?v=5I_2ROtwTCM
- **"Cost Optimization Techniques for LLM Applications — Faster, Cheaper & Scalable AI | Uplatz"**, canal Uplatz, cerca de 7 minutos, em inglês. Visão rápida de técnicas de otimização de custo em aplicações com LLM, para um primeiro contato. https://www.youtube.com/watch?v=KkE2NJpnq2s

## Fontes

1. Anthropic, "Pricing" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
2. Anthropic, "Prompt caching" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/build-with-claude/prompt-caching
3. Anthropic, "Batch processing" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/build-with-claude/batch-processing
4. Anthropic, "Choosing the right model" (Claude Docs) (roadmap). https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
