---
titulo: Batch
etapa: 05 · Custo e latência
ordem: 5
resumo: Para trabalho que ninguém está esperando (indexar, rodar testes, classificar em massa), a API de lotes processa tudo mais devagar, mas pela metade do preço.
tempo_leitura: 12 min
atualizado_em: 2026-11-29
video: videos/05-custo-e-latencia/batch.mp4
---

## Em um parágrafo

É a diferença entre o correio expresso e o envio comum: <mark>se você não tem pressa, manda tudo junto no envio comum e paga a metade</mark>. A Message Batches API recebe milhares de pedidos de uma vez, processa depois e cobra 50% a menos [1].

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do batch: você envia muitos pedidos de uma vez, cada um com um custom_id; a API processa em até 24 horas com 50% de desconto; os resultados voltam sem ordem e são ligados pelo custom_id."><defs><marker id="seta-batch" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pedidos</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">cada um com id</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-batch)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Lote</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">envio único</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-batch)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Espera</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">até 24 h</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-batch)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">50% de desconto</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Resultados</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">sem ordem</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-batch)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Ligar</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">pelo custom_id</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="720.0" y="120" text-anchor="end" font-size="12" fill="var(--gold)">succeeded, errored,</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">expired…</text></svg></figure>

## Por que isso importa

Nem toda chamada a um modelo tem uma pessoa esperando na tela. Gerar resumos de 20.000 documentos antes de indexá-los, classificar um histórico de tickets ou rodar todo o seu conjunto de testes depois de mudar um prompt são tarefas que podem esperar minutos ou horas. <mark>Fazê-las em chamadas normais é pagar preço de pressa sem ter pressa.</mark>

Veja a conta para 10.000 documentos, com 2.000 tokens de entrada e 300 de saída cada (preços de nov/2026). Um **token** é um pedacinho de texto, parecido com uma sílaba, e o preço é por milhão deles (MTok). A conta em Python:

- Sonnet 5.5 em chamadas normais (US$ 2 / US$ 10 por MTok): US$ 0,007 por documento, **US$ 70** no total.
- Sonnet 5.5 em lote (US$ 1 / US$ 5): **US$ 35**.
- Haiku 5.5 em chamadas normais (US$ 0,10 / US$ 0,50, para prompts até 100 mil tokens): **US$ 3,50**.
- Haiku 5.5 em lote (US$ 0,05 / US$ 0,25): **US$ 1,75**.

Do primeiro para o último item, o custo cai 40 vezes. <mark>Metade vem do lote, o resto vem de escolher o modelo certo para a tarefa</mark> (veja [Escolha de modelo](01-escolha-de-modelo.md)).

## Como funciona

### A intuição: do restaurante ao pedido por encomenda

Numa chamada normal, você faz o pedido no balcão e espera o prato. No lote, você entrega uma lista de encomendas e volta mais tarde. <mark>Como a Anthropic escolhe quando processar (usando capacidade que estiver livre), ela cobra menos.</mark> Cada pedido é processado de forma independente dos outros.

### Passo a passo, com 10.000 documentos para resumir

1. **Monte a lista de pedidos.** Cada pedido tem um `custom_id` (a etiqueta, por exemplo `doc-00042`) e `params`, que são os mesmos parâmetros de uma chamada normal: modelo, `max_tokens` e mensagens.
2. **Crie o lote.** Você envia a lista inteira numa única requisição. A resposta volta na hora, com um `id` de lote (algo como `msgbatch_...`) e `processing_status` igual a `in_progress` (em andamento).
3. **Espere e consulte.** Você pergunta de tempos em tempos qual é o estado do lote. A maioria termina em menos de 1 hora, mas o limite é 24 horas [1]. O campo `request_counts` mostra quantos pedidos estão processando e quantos terminaram em cada resultado.
4. **Quando o estado vira `ended`,** todos os pedidos têm um resultado, e o lote ganha um `results_url` para baixar as respostas.
5. **Leia os resultados em fluxo** (um por linha, num arquivo `.jsonl`, porque pode ser enorme) e use o `custom_id` para ligar cada resposta ao documento de origem.

![Linha do tempo de um lote de 10.000 documentos: 1, lista de pedidos de doc-00001 a doc-10000; 2, criar o lote devolve msgbatch_... em in_progress; 3, polling com request_counts em que processing vai de 10000 a 3000 a 0; 4, ended com results_url; 5, arquivo de resultados com linhas fora de ordem, cada uma com custom_id e um tipo (succeeded, errored, expired ou canceled). Faixas marcam até 24 h de processamento e resultados disponíveis por 29 dias.](./img/ciclo-do-lote.png)

### O que cada resultado pode ser

Cada pedido termina em um de quatro tipos:

| Tipo | O que significa | Cobrado? |
| :--- | :--- | :--- |
| `succeeded` | Deu certo; traz a mensagem. | Sim |
| `errored` | Erro (pedido inválido ou erro interno); não gerou mensagem. | Não |
| `canceled` | Você cancelou o lote antes de o pedido ser enviado ao modelo. | Não |
| `expired` | Passaram 24 horas antes de o pedido ser processado. | Não |

O erro de um pedido não derruba os outros: cada um é independente. Para pedidos `errored`, `invalid_request_error` pede que você **corrija** o pedido antes de reenviar; os outros erros (de servidor) podem ser reenviados como estão [1].

### Limites e prazos

Os principais limites, segundo a documentação oficial [1]:

- Um lote aceita até **100.000 pedidos** ou **256 MB**, o que for atingido primeiro.
- Os resultados ficam disponíveis por **29 dias contados da criação do lote**. Depois, você ainda vê o lote, mas não baixa os resultados.
- Lotes ficam restritos ao **workspace** (espaço de trabalho do Console) em que foram criados.
- Cada pedido precisa de `custom_id` único.
- O processamento pode ficar mais lento conforme a demanda, com mais pedidos expirando.

Os limites de taxa próprios da Batch API e outros detalhes estão em "Para ir além".

Um lote não pode ser editado depois de enviado. Se errou algo, cancele e envie outro; mas o cancelamento pode não ser imediato (o estado passa por `canceling` antes de `ended`).

### O que pode e o que não pode entrar num lote

Quase tudo que a Messages API aceita entra no lote: visão (imagens), uso de ferramentas, mensagens de sistema, conversas com vários turnos e raciocínio estendido. Não entra o que depende de resposta em fluxo, como `stream: true` (os resultados vêm num arquivo único). A lista completa está em "Para ir além".

### Preços (em nov/2026)

Desconto de 50% na entrada e na saída [2]:

| Modelo | Entrada | Saída |
| :--- | :--- | :--- |
| Fable 5.2 | $4 / MTok | $20 / MTok |
| Opus 5.5 | $2 / MTok | $10 / MTok |
| Sonnet 5.5 | $1 / MTok | $5 / MTok |
| Haiku 5.5 (até 100 mil tokens) | $0,05 / MTok | $0,25 / MTok |
| Haiku 5.5 (acima de 100 mil tokens) | $0,25 / MTok | $1,25 / MTok |

<mark>O desconto do lote **se soma** ao do prompt caching</mark>. Por exemplo, ler 8.000 tokens do cache no Sonnet 5.5 em lote custa metade de US$ 0,10 por MTok, e o resultado final cai para cerca de 1/9 do da chamada normal sem cache (US$ 0,0021 contra US$ 0,0194 por pedido, no exemplo do tópico de [Prompt caching](04-prompt-caching.md)).

### Cache dentro do lote: "na medida do possível"

Como o lote processa pedidos ao mesmo tempo e em qualquer ordem, os acertos de cache são dados de forma **best-effort** (na medida do possível). Para aumentar a chance:

1. Coloque blocos `cache_control` idênticos em todos os pedidos.
2. Mantenha um fluxo constante de pedidos para o cache de 5 minutos não expirar.
3. Estruture os pedidos para compartilhar o máximo de conteúdo.

Há um truque da documentação de caching: junte os pedidos que têm o mesmo prefixo, envie primeiro um lote com um único pedido que grave o prefixo no cache de 1 hora, e só quando ele terminar envie o resto. Como lotes levam entre 5 minutos e 1 hora com frequência, o cache de 1 hora costuma ser melhor que o de 5 minutos [3].

## Na prática

### Sem código

Não há um botão de "lote" no chat comum, mas você pode treinar o raciocínio que decide quando usar batch. Faça uma lista de dez tarefas que uma empresa poderia pedir a uma IA (por exemplo: responder um cliente que espera no chat, resumir 5.000 avaliações de produtos, gerar o relatório semanal, sugerir a próxima frase enquanto o usuário digita, classificar o histórico de tickets do ano). <mark>Para cada uma, pergunte: "alguém está esperando agora?"</mark>. As que têm resposta "não" são candidatas a lote. Depois, no chat do Claude, peça uma tarefa em massa pequena (classificar dez frases curtas de uma vez) e observe como um único pedido agrupado já economiza o vaivém, mesmo que o desconto de 50% exista só na API.

### Com código

O código abaixo envia dois documentos para o Haiku 5.5 resumir, espera o lote terminar e guarda cada resumo ao lado do seu `custom_id`; os que não foram processados vão para uma lista de "refazer". Você verá no final um dicionário de resumos e a lista de pedidos a reenviar.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado contra a API real.

```python
import time
import anthropic

client = anthropic.Anthropic()  # lê a chave ANTHROPIC_API_KEY do ambiente

documentos = {"doc-001": "texto 1...", "doc-002": "texto 2..."}  # id -> texto

# 1) Cria o lote: um pedido por documento
lote_criado = client.messages.batches.create(
    requests=[
        {
            "custom_id": doc_id,   # a etiqueta que volta junto com a resposta
            "params": {            # os mesmos parâmetros de uma chamada normal
                "model": "claude-haiku-5-5",
                "max_tokens": 300,
                "messages": [{"role": "user", "content": f"Resuma em 3 frases:\n\n{texto}"}],
            },
        }
        for doc_id, texto in documentos.items()
    ]
)

# 2) Espera terminar (em produção, use uma tarefa agendada, não um loop parado)
while (estado := client.messages.batches.retrieve(lote_criado.id)).processing_status != "ended":
    time.sleep(60)   # pergunta de novo a cada minuto
print(estado.request_counts)

# 3) Lê os resultados um a um (em fluxo) e trata cada tipo
resumos, refazer = {}, []
for item in client.messages.batches.results(lote_criado.id):
    resultado = item.result
    match resultado.type:
        case "succeeded":
            # o primeiro bloco pode não ser texto (ex.: raciocínio); pegue o de texto
            resumos[item.custom_id] = next(b.text for b in resultado.message.content if b.type == "text")
        case "errored":
            refazer.append(item.custom_id)   # erro de servidor: tente de novo; invalid_request_error: corrija o pedido
        case "expired" | "canceled":
            refazer.append(item.custom_id)   # não processado (e não cobrado): reenvie em outro lote

print(resumos)
print("refazer:", refazer)
```

**Teste com servidor falso.** Esse código, com o SDK `anthropic` 2.14.0, pode ser executado contra um servidor falso (um `MockTransport`) que devolve um lote com um resultado `succeeded` e um `expired`, propositalmente na ordem inversa da enviada. A saída:

```
MessageBatchRequestCounts(canceled=0, errored=0, expired=1, processing=0, succeeded=1)
{'doc-001': 'Resumo do doc 1'}
refazer: ['doc-002']
```

Isso confirma que a sintaxe do SDK está certa e que a lógica casa os resultados pelo `custom_id`, não pela ordem. Um detalhe que o teste mostra: `client.messages.batches.results(...)` falha com "No `results_url`" se o lote ainda não terminou, por isso o código espera o estado `ended` antes. Os textos e os números do resultado são inventados pelo servidor falso.

Se os pedidos compartilham um trecho grande (instruções, documento de referência), combine com [prompt caching](04-prompt-caching.md) e use o cache de 1 hora, como descrito acima.

## Decisões e trade-offs

- **Use** para indexação, enriquecimento de dados, avaliação em massa (rodar o golden set), relatórios, moderação de conteúdo e tudo o que for agendado.
- **Não use** <mark>quando há uma pessoa esperando ou o fluxo tem vários passos interativos: o resultado pode levar até 24 horas</mark>.
- **Modelo menor + lote:** os dois descontos se acumulam. Para classificar e extrair dados, Haiku 5.5 em lote é a opção mais barata deste material.
- **Fila própria ou lote?** Uma fila com trabalhadores em chamadas normais dá controle de ritmo e resposta mais rápida, mas a preço cheio. <mark>O lote troca tempo por 50% de desconto.</mark> Veja [Filas e picos](../07-producao/04-filas-e-picos.md).
- **Antes de enviar 10.000 pedidos,** teste um pedido só na Messages API normal: a doc recomenda esse "ensaio" para pegar erros de validação.
- **Privacidade:** a doc marca o batch como **não elegível** a zero data retention, com retenção de 29 dias [1]. É possível apagar um lote já processado (detalhe em "Para ir além"). Veja se isso serve para os seus dados.

## Erros comuns

- Ligar resultados a pedidos pela posição em vez de pelo `custom_id`: a ordem não é garantida.
- Esquecer de tratar `errored` e `expired`: itens somem do seu fluxo sem aviso.
- Usar lote numa etapa que o usuário está esperando.
- Não baixar os resultados dentro dos 29 dias (contados da criação).
- Usar `max_tokens: 0` (aquecimento de cache) ou `stream: true`: não são aceitos em lote.
- Contar com o cache de 5 minutos em um lote demorado.
- Assumir que o primeiro bloco da resposta é texto: com raciocínio ligado, pode vir outro tipo de bloco [4].
- Reenviar tudo quando só alguns falharam: reenvie só os `custom_id` que falharam.

## Resumo para fixar

- O lote troca tempo por dinheiro: até 24 horas de espera (em geral menos de 1 hora) por 50% de desconto em entrada e saída.
- Cada pedido tem um `custom_id` único; os resultados voltam sem ordem garantida e precisam ser ligados por ele.
- Existem quatro resultados: `succeeded`, `errored`, `canceled` e `expired`. Só `succeeded` é cobrado.
- O desconto do lote soma com o do prompt caching e com a escolha de um modelo menor.
- Não serve para o que tem usuário esperando, e os resultados ficam disponíveis por 29 dias.

## Para ir além

- **Limites de taxa da Batch API** (compartilhados entre todos os modelos): em nov/2026, no nível Start são 1.000 requisições por minuto e 200.000 pedidos na fila; no Build, 2.000 e 300.000; no Scale, 4.000 e 500.000 [5].
- **Regras de pedido:** `custom_id` de 1 a 64 caracteres (letras, números, hífen e sublinhado) e `max_tokens` de pelo menos 1. Acima de 100.000 pedidos ou 256 MB, o erro é 413 (`request_too_large`) [1].
- **O que não entra em lote:** `stream: true`, `speed` (o fast mode), `fallbacks` e `max_tokens: 0` [1].
- **Gasto e retenção:** os lotes podem ultrapassar um pouco o limite de gasto do workspace, por causa da alta concorrência. Um lote processado se apaga com `DELETE /v1/messages/batches/{batch_id}` (cancele antes se estiver em andamento) [1].
- **Cache em lote:** a documentação cita taxas típicas de acerto de 30% a 98% [1].

## Como estudar

1. Leia a página de batch processing [1], nas seções de limites e de resultados, e veja o caderno do Cookbook [4]. Depois assista a um dos vídeos abaixo.
2. Exercício: rode seu conjunto de testes em lote com o Haiku 5.5 e depois em chamadas normais. Compare o custo (pelo `usage` de cada resultado) e o tempo. Resultado esperado: custo do lote perto de 50% do normal, e tempo total bem maior. Repita com um prefixo compartilhado e cache de 1 hora, e veja `cache_read_input_tokens` aparecer em parte dos pedidos.

## Vídeos para estudar

- **"Claude Message Batches API Explained: Save 50% on Cost and Handle Large Workloads"**, canal theAI Dev, cerca de 9 minutos, em inglês. Explica a Message Batches API da Anthropic e a economia de 50%. Serve para quem quer uma visão geral antes de ler a documentação. https://www.youtube.com/watch?v=BwW8Z6KrPRE
- **"Como usar os modelos Sabiá via Batch API (processamento em lotes)"**, canal Rodrigo Nogueira, cerca de 6 minutos, em português. Mostra o processamento em lotes com os modelos Sabiá (de outro provedor, não da Anthropic); serve para ver a mesma ideia de lote em português. https://www.youtube.com/watch?v=_olpSI9ZGK8
- **"Batch Processing in the Claude API: Cut Costs 50% on Large Jobs | Claude Master"**, canal Cognitive Capital, cerca de 4 minutos, em inglês. Resumo curto sobre cortar custos em tarefas grandes com batch na API do Claude. https://www.youtube.com/watch?v=Oj5TUWXmTK4

## Conecta com

- [Prompt caching](04-prompt-caching.md): o outro desconto, que se soma ao do lote.
- [Escolha de modelo](01-escolha-de-modelo.md): o modelo menor multiplica a economia.
- [Golden set](../04-evals/01-golden-set.md) e [Evals no CI](../04-evals/03-evals-no-ci.md): candidatos naturais a rodar em lote.
- [Filas e picos](../07-producao/04-filas-e-picos.md): a alternativa com ritmo controlado e preço cheio.
- [Observabilidade](../07-producao/01-observabilidade.md): para registrar custo e falhas por `custom_id`.

## Fontes

1. Anthropic, "Batch processing" (Claude Docs) (roadmap), em nov/2026. https://platform.claude.com/docs/en/build-with-claude/batch-processing
2. Anthropic, "Pricing" (Claude Docs), seções "Batch processing" e "Prompt caching", em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
3. Anthropic, "Prompt caching" (Claude Docs), FAQ sobre uso com a Message Batches API. https://platform.claude.com/docs/en/build-with-claude/prompt-caching
4. Anthropic, "Batch processing with Message Batches API" (Claude Cookbook). https://platform.claude.com/cookbook/misc-batch-processing
5. Anthropic, "Rate limits" (Claude Docs), seção "Message Batches API", em nov/2026. https://platform.claude.com/docs/en/api/rate-limits
