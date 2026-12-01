---
titulo: Escolha de modelo
etapa: 05 · Custo e latência
ordem: 1
resumo: Usar o menor modelo (e o menor esforço) que ainda passa nos seus testes, e reservar os modelos grandes para os problemas difíceis, é a forma mais forte de economizar.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/05-custo-e-latencia/escolha-de-modelo.mp4
---

## Em um parágrafo

Pense em contratar pessoas: você não chama o especialista mais caro para separar correspondência. Com modelos de IA é igual: <mark>cada etapa do seu sistema deve usar o modelo mais barato e rápido que ainda faz o trabalho bem</mark>, e quem decide o que é "bem" é um teste seu, não a fama do modelo.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa da escolha de modelo: cada etapa do sistema tem seu eval; você testa do menor modelo para o maior e ajusta o esforço antes de trocar; fica o menor que passa; a resposta final costuma concentrar a conta."><defs><marker id="seta-escolha-de-modelo" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Etapa</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">cada passo</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-escolha-de-modelo)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Eval</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">da etapa</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-escolha-de-modelo)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">sem eval,</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">é palpite</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Menor modelo</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">testa primeiro</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-escolha-de-modelo)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Esforço</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">ajusta antes</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-escolha-de-modelo)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Escolha</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">o menor que passa</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="657.6" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">a saída custa</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">5× a entrada</text></svg></figure>

## Por que isso importa

Imagine um assistente de suporte que, para cada pergunta, faz quatro coisas: entende a intenção, reescreve a busca, escreve a resposta e confere o resultado. <mark>Se as quatro etapas usam o modelo mais poderoso, você paga caro por tarefas simples e ainda espera mais.</mark>

A API cobra por **token**, que é um pedacinho de texto (algo como uma sílaba ou uma palavra curta; veja [Tokens](../01-fundamentos/01-tokens.md)). O preço é dado por milhão de tokens, abreviado MTok, com valores separados para o que você envia (entrada) e para o que o modelo escreve (saída). Em nov/2026, segundo a página de preços da Anthropic [1]:

| Modelo | Entrada (US$ por MTok) | Saída (US$ por MTok) |
| :--- | :--- | :--- |
| Haiku 5.5 (prompts até 100 mil tokens) | 0,10 | 0,50 |
| Sonnet 5.5 | 2 | 10 |
| Opus 5.5 | 4 | 20 |
| Fable 5.2 | 8 | 40 |

Faça a conta para uma chamada com 3.000 tokens de entrada e 400 de saída. Veja a conta em Python com esses preços:

```
haiku-5-5   1 chamada (3000 in, 400 out): $0.0005 | 100 mil chamadas: $50.00
sonnet-5-5  1 chamada (3000 in, 400 out): $0.0100 | 100 mil chamadas: $1,000.00
opus-5-5    1 chamada (3000 in, 400 out): $0.0200 | 100 mil chamadas: $2,000.00
fable-5-2   1 chamada (3000 in, 400 out): $0.0400 | 100 mil chamadas: $4,000.00
```

De ponta a ponta, o Haiku sai 20 vezes mais barato que o Sonnet e 80 vezes mais barato que o Fable. Esse espalhamento não é novidade: o artigo FrugalGPT (Chen, Zaharia e Zou, Stanford, 2023) já apontava diferenças de até duas ordens de grandeza entre APIs de LLM e mostrou que <mark>dava para igualar o melhor modelo da época com até 98% menos custo, escolhendo qual modelo atende cada pergunta</mark> [6]. Os números daquele artigo são de 2023 e de outros modelos, mas a ideia continua valendo.

## Como funciona

A escolha de modelo tem três botões, nesta ordem de "barateza" para mexer: o **esforço** dentro de um modelo, o **modelo** em si e a **combinação** de modelos. Antes de girar qualquer um, você precisa de uma régua.

### Passo 0: a régua (o eval)

Um **eval** é um conjunto de perguntas suas, com respostas esperadas, usado para dar nota ao sistema. É a régua que diz se um modelo menor "ainda passa". A documentação da Anthropic é direta: ter um bom conjunto de avaliação é o passo mais importante da escolha, e ele deve usar os seus prompts e os seus dados reais [2]. Se você ainda não tem um, veja [Golden set](../04-evals/01-golden-set.md). <mark>Sem régua, qualquer troca de modelo é aposta.</mark>

### A família de modelos

Pense nos modelos como tamanhos de uma mesma ferramenta. A documentação oficial descreve assim:

- **Haiku 5.5** (`claude-haiku-5-5`): menor latência e menor preço. Indicado para tempo real, grande volume, tarefas com custo apertado e subagentes.
- **Sonnet 5.5** (`claude-sonnet-5-5`): velocidade e capacidade para o trabalho do dia a dia (código, análise de dados, criação de conteúdo, uso de ferramentas).
- **Opus 5.5** (`claude-opus-5-5`): agentes que programam por horas, refatorações grandes, sistemas complexos. A doc diz que a maioria das cargas pode começar por ele. [2]
- **Fable 5.2** (`claude-fable-5-2`): o modelo mais capaz aberto a todos os clientes, para raciocínio muito exigente e trabalho de longo prazo.

### Duas formas de começar

A documentação sugere dois caminhos. Os dois terminam no mesmo lugar (o menor modelo que passa na régua), só que partem de pontas opostas:

1. **Eficiência primeiro.** Comece pelo Haiku 5.5, teste, e só suba se faltar capacidade em algo específico. Bom para protótipos, alto volume e prazos de resposta apertados.
2. **Capacidade primeiro.** Comece pelo Opus 5.5, ajuste o prompt para ele, confirme que a qualidade é boa e então reduza (menos esforço ou modelo menor) enquanto a nota se mantiver. Bom para raciocínio complexo, ciência e problemas em que errar custa mais que gastar. Se mesmo em `xhigh` ou `max` a nota ficar abaixo do necessário, a doc manda considerar o Fable 5.2 [2].

![Escada de quatro degraus, do mais barato ao mais caro, com o preço de uma chamada de 3.000 tokens de entrada e 400 de saída: Haiku 5.5, US$ 0,0005; Sonnet 5.5, US$ 0,010; Opus 5.5, US$ 0,020; Fable 5.2, US$ 0,040. Uma seta para cima indica que, se a nota do eval ficar abaixo da meta, sobe-se um degrau; uma seta para baixo indica que, se a nota estiver sobrando, desce-se um degrau.](./img/escada-de-modelos.png)

### O botão de esforço

Antes de trocar de modelo, existe outro botão: o **esforço** (`effort`). Ele diz ao modelo quanto trabalho investir na resposta. Os níveis são `low`, `medium`, `high`, `xhigh` e `max`, e valem para todos os tokens da resposta: texto, argumentos de ferramentas e raciocínio interno. Esforço baixo também significa menos chamadas de ferramenta e mais diretas. A página de escolha de modelo diz que <mark>ajustar o esforço costuma ser uma alavanca melhor que trocar de modelo</mark> [2][3].

O padrão varia de modelo para modelo. Isso tem uma consequência prática: ao copiar um código que não define `effort` de um modelo para outro, o comportamento muda sem você mexer em nada. Além disso, os níveis são calibrados de modo diferente em cada modelo, então um `medium` do Sonnet não pensa o mesmo tanto que um `medium` do Opus. A doc pede um novo teste de esforço (um "sweep") nos seus evals sempre que você muda de modelo [3]. Os padrões e os pontos de partida de cada modelo estão em "Para ir além".

### Combinar modelos (e quando não vale a pena)

Dá para usar mais de um modelo no mesmo fluxo. A Anthropic descreve dois padrões [4]:

- **Conselheiro (advisor):** um modelo menor conduz o trabalho e consulta o grande só nas decisões difíceis. Serve para trabalho em série que é difícil só em alguns pontos, como um agente de código com muitos turnos e poucas decisões de verdade.
- **Orquestrador:** um modelo grande planeja e delega o trabalho em volume a modelos menores. Serve para trabalho que se divide em partes independentes, principalmente se for maior que uma janela de contexto.

A Anthropic publicou testes internos em que um orquestrador Opus 5.5 com subagentes mais baratos custou bem menos que um modelo único, às vezes com uma pequena perda de nota. Nos casos de trabalho em sequência (cada passo depende do anterior), um modelo só, com menos esforço, venceu. Os números estão em "Para ir além".

A recomendação oficial é uma ordem de teste: (1) varra o esforço no seu modelo atual e desenhe a curva nota versus gasto; (2) se faltar nota, teste o modelo mais forte em esforço baixo; (3) só então teste uma combinação, e a mantenha só se ela vencer a curva inteira do modelo único. [4]

### Um exemplo trabalhado: o assistente de suporte

Voltemos às quatro etapas. Estime os tokens de cada uma (valores ilustrativos) e calcule o custo por pergunta com tudo no Opus 5.5 e com uma mistura: Haiku nas etapas simples e Sonnet na resposta.

```
pipeline 4 etapas tudo Opus: $0.03820 | misto: $0.01046 | razao 3.7x
```

Detalhe por etapa no modelo misto: intenção (300 tokens de entrada, 10 de saída, Haiku) custa US$ 0,000035; reescrita da busca (400 e 30, Haiku) custa US$ 0,000055; a resposta (3.000 e 400, Sonnet) custa US$ 0,0100; a conferência (3.400 e 50, Haiku) custa US$ 0,000365. A resposta sozinha é 96% da conta. Moral: trocar as três etapas pequenas para o Haiku quase não muda o total; o dinheiro está na etapa de resposta, e é nela que você mais deve testar um modelo menor (ou um esforço menor).

![Pipeline do assistente de suporte em quatro etapas: intenção com Haiku 5.5 ($0,000035), reescrita da busca com Haiku 5.5 ($0,000055), resposta com Sonnet 5.5 ($0,0100, destacada) e conferência com Haiku 5.5 ($0,000365). Embaixo, o custo por pergunta: tudo no Opus 5.5 custa $0,0382; a mistura de modelos custa $0,01046, 3,7 vezes mais barato.](./img/roteamento-por-etapa.png)

### Gateways

Um gateway é um "guichê único" para vários provedores de modelos. O OpenRouter, por exemplo, oferece um endereço único (`https://openrouter.ai/api/v1`) para centenas de modelos, trata fallbacks automaticamente e é compatível com o SDK da OpenAI. É útil para comparar provedores ou para ter um plano B. Se você usa só Claude, a API da Anthropic direta basta, e os recursos específicos da Claude (cache, esforço, edição de contexto) são os que você está estudando nesta etapa. [5][7]

## Na prática

### Sem código

Abra o chat do Claude (claude.ai ou o app) e, se o seletor de modelos oferecer mais de um, faça este experimento. Escolha duas tarefas: uma simples (por exemplo, "Diga se esta mensagem é uma reclamação, um elogio ou uma dúvida: 'Chegou ontem, obrigado!'") e uma difícil (por exemplo, pedir para comparar dois textos longos e apontar contradições). Envie as duas ao modelo menor e ao maior. Observe: na tarefa simples, as respostas costumam ser equivalentes e a do modelo menor chega mais rápido; na difícil, procure onde o modelo menor erra ou simplifica. Se o seletor tiver só um modelo, mande a mesma tarefa duas vezes, uma pedindo "responda em uma palavra" e outra pedindo "explique seu raciocínio passo a passo", e compare tamanho e tempo da resposta. O objetivo é sentir que nem toda tarefa precisa do modelo mais forte.

### Com código

O código abaixo monta um "porteiro": o Haiku lê a pergunta e diz se ela é simples ou difícil, e só as difíceis vão para o modelo maior. Em Haiku 5.5 o raciocínio vem ligado por padrão e conta no `max_tokens` [3], por isso o porteiro o desliga (permitido em `high` ou abaixo) para caber numa resposta de uma palavra.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
import anthropic

client = anthropic.Anthropic()  # lê a chave da variável ANTHROPIC_API_KEY

def classificar(pergunta: str) -> str:
    """O Haiku decide: a pergunta é 'simples' ou 'dificil'?"""
    r = client.messages.create(
        model="claude-haiku-5-5",             # modelo barato para tarefa simples
        max_tokens=16,                        # resposta de uma palavra
        output_config={"effort": "low"},      # pouco esforço: a tarefa é fácil
        thinking={"type": "disabled"},        # sem raciocínio: permitido em esforço high ou menor
        system="Responda só 'simples' ou 'dificil'. Dificil = exige comparar "
               "várias fontes ou raciocinar em vários passos.",
        messages=[{"role": "user", "content": pergunta}],
    )
    # a resposta vem em blocos; pegue o primeiro de tipo "text"
    texto = next((b.text for b in r.content if b.type == "text"), "")
    return texto.strip().lower()

def responder(pergunta: str, contexto: str) -> str:
    # escolhe o modelo conforme a dificuldade
    modelo = "claude-opus-5-5" if classificar(pergunta) == "dificil" else "claude-sonnet-5-5"
    r = client.messages.create(
        model=modelo,
        max_tokens=2048,   # folga: o raciocínio também conta nesse limite
        messages=[{"role": "user",
                   "content": f"Contexto:\n{contexto}\n\nPergunta: {pergunta}"}],
    )
    # procura o bloco do tipo texto (pode haver blocos de raciocínio antes dele)
    return next((b.text for b in r.content if b.type == "text"), "")
```

<mark>O porteiro também erra: se ele manda uma pergunta difícil para o modelo pequeno, a resposta sai pior sem aviso.</mark> Inclua-o no eval.

Para validar a troca, rode o mesmo conjunto de perguntas com cada modelo e compare nota, custo e tempo lado a lado. O custo de cada chamada sai do campo `usage` da resposta (`input_tokens` e `output_tokens`); multiplique pelos preços da tabela.

Sonnet 5.5 e Haiku 5.5 não aceitam `temperature`, `top_p` nem `top_k` (veja [Temperatura e top-p](../01-fundamentos/02-temperatura-e-top-p.md)). Ao migrar entre modelos, tire esses parâmetros do código.

## Decisões e trade-offs

- **Classificar, extrair dados, rotear, reescrever buscas:** comece pelo Haiku 5.5, em `low` ou `medium`.
- **Resposta final de um RAG:** o Sonnet 5.5 costuma ser um bom meio-termo; teste o Haiku antes de descartá-lo, porque <mark>é aqui que está a maior parte da conta</mark>.
- **Raciocínio longo e código complexo:** Opus 5.5. Fable 5.2 só se os testes em `xhigh` ou `max` ainda ficarem aquém.
- **Tokenizador:** modelos mais novos geram mais tokens para o mesmo texto. Ao comparar custos entre gerações, meça tokens reais com a contagem de cada modelo (detalhe em "Para ir além").
- **Velocidade de escrita:** existe um modo rápido, a preço premium, em modelos selecionados. Só vale se a velocidade de escrita for o gargalo (detalhes em "Para ir além").
- **Latência versus custo:** modelo menor e esforço menor reduzem as duas. <mark>Streaming só melhora a latência percebida; cache só barateia a entrada repetida</mark> (veja [Streaming](02-streaming.md) e [Prompt caching](04-prompt-caching.md)).

## Erros comuns

- Escolher o modelo pela fama, sem testar com seus dados.
- Comparar modelos com o mesmo prompt sem ajustá-lo: cada modelo reage de um jeito.
- Copiar o nível de esforço de um modelo para outro sem notar que o padrão e a calibração mudam, e sem refazer o teste [3].
- Esquecer que a saída custa 5 vezes mais que a entrada nos modelos da tabela e que o raciocínio interno também conta como saída [1].
- Trocar de modelo no meio de uma conversa e perder o cache de prompt (veja [Prompt caching](04-prompt-caching.md)).

## Resumo para fixar

- Cada etapa do sistema merece o menor modelo que passa no seu eval. Sem eval, a escolha é palpite.
- Em nov/2026 o preço de entrada vai de US$ 0,10 (Haiku 5.5) a US$ 8 (Fable 5.2) por MTok, e a saída custa 5 vezes mais que a entrada.
- Mexa no esforço antes de trocar de modelo, e refaça o teste de esforço ao trocar: os níveis e o padrão variam por modelo.
- Procure onde a conta se concentra (geralmente a etapa de resposta) antes de otimizar o resto.
- Combinar modelos só compensa em trabalho que se divide em partes ou que tem poucas decisões difíceis; em sequências de passos dependentes, um modelo só costuma ganhar.
- Preços e limites mudam: guarde o link da página oficial, não a tabela.

## Para ir além

- **Haiku 5.5 acima de 100 mil tokens:** o preço sobe (entrada US$ 0,50 e saída US$ 2,50 por MTok). Já os modelos 4.6 em diante, exceto o Haiku 5.5, usam a janela de 1M de tokens ao preço normal por token [1].
- **Pontos de partida de esforço por modelo:** o padrão é `high` no Sonnet 5.5 e no Fable 5.2, e `medium` no Opus 5.5 e no Haiku 5.5. No Haiku, `low` serve para chat e alto volume, mas em prompts longos de agente aumenta a chance de pular uma busca. No Sonnet, `medium` se o trabalho é de agente ou sensível à latência. No Opus, o raciocínio adaptativo fica sempre ligado. No Fable, reserve `max` para medir o teto, pois é mais lento e caro que `xhigh` [3].
- **Testes internos da Anthropic sobre combinar modelos:** um orquestrador Opus 5.5 com subagentes Sonnet 5.5 custou cerca de um terço menos que uma sessão Opus por parte, com nota parecida, numa busca de defeitos em material maior que uma janela de contexto. Subagentes Haiku 5.5 sob um Opus 5.5 em `medium` cortaram o custo por tentativa em 32%, mas a taxa de acerto caiu cerca de 4 pontos percentuais [4].
- **Tokenizador novo:** modelos a partir do Claude 4.7 geram cerca de 30% mais tokens para o mesmo texto [1].
- **Fast mode:** entrega até 2,5 vezes mais tokens por segundo, a preço premium. Em nov/2026 isso inclui Opus 5.5 (US$ 8 de entrada e US$ 40 de saída por MTok) e Fable 5.2 (US$ 16 e US$ 80), e não está disponível na API de batch [1].

## Como estudar

1. Leia a página "Choosing the right model" [2] e a de esforço [3]; depois a de combinação de modelos [4].
2. Exercício pequeno: separe 20 perguntas do seu domínio, com a resposta esperada de cada uma. Rode no Haiku 5.5, no Sonnet 5.5 e no Opus 5.5, e monte uma tabela com acertos, custo por pergunta (do campo `usage`) e tempo. Resultado esperado: uma linha em que o menor modelo já passa na sua meta (por exemplo, 90% de acertos) e uma em que não passa. Decida qual modelo vai em cada etapa e repita com `effort` mais baixo no que sobrou.

## Vídeos para estudar

- **"Sua conta de IA dobrou? Custo de LLM em produção com Laravel (cache, roteamento e orçamento)"**, canal Tiago Kochem, cerca de 6 minutos e 47 segundos, em português. Pelo título, trata de custo de LLM em produção, com cache, roteamento de modelos e orçamento; os exemplos são em Laravel. https://www.youtube.com/watch?v=62rZ768Ubi8
- **"How to Choose Large Language Models: A Developer's Guide to LLMs"**, canal IBM Technology, cerca de 6 minutos e 57 segundos, em inglês. Guia curto de critérios para escolher um LLM, para quem está começando. https://www.youtube.com/watch?v=pYax2rupKEY
- **"LLM Cost and Latency: Prompt Caching, Model Routing and Batching"**, canal Techie Ennum Naan, cerca de 12 minutos e 37 segundos, em inglês. Junta três alavancas de custo e latência (cache, roteamento de modelo e batch), o que dá uma visão do restante desta etapa. https://www.youtube.com/watch?v=Xk6aVm8MbQ0

## Conecta com

- [Tokens](../01-fundamentos/01-tokens.md): por que o preço é por token e como contar.
- [Temperatura e top-p](../01-fundamentos/02-temperatura-e-top-p.md): parâmetros que Sonnet 5.5 e Haiku 5.5 não aceitam.
- [Golden set](../04-evals/01-golden-set.md): a régua que decide se o modelo menor passa.
- [Prompt caching](04-prompt-caching.md): o outro grande corte de custo, que a troca de modelo pode quebrar.
- [Batch](05-batch.md): metade do preço para o que não precisa de resposta na hora.
- [Retries e fallbacks](../07-producao/02-retries-e-fallbacks.md): usar outro modelo quando o primeiro falha.
- [Visão geral da etapa](00-visao-geral.md)

## Fontes

1. Anthropic, "Pricing" (Claude Docs), consultado em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
2. Anthropic, "Choosing the right model" (Claude Docs) (roadmap). https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
3. Anthropic, "Effort" (Claude Docs). https://platform.claude.com/docs/en/build-with-claude/effort
4. Anthropic, "Optimizing for cost and intelligence" (Claude Docs). https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence
5. OpenRouter, "OpenRouter Docs" (roadmap). https://openrouter.ai/docs
6. Lingjiao Chen, Matei Zaharia, James Zou, "FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance" (arXiv, 2023). https://arxiv.org/abs/2305.05176
7. OpenRouter, "Quickstart". https://openrouter.ai/docs/quickstart
