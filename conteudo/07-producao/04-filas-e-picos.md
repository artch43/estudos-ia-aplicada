---
titulo: Filas e picos
etapa: 07 · Produção
ordem: 4
resumo: Tirar o trabalho pesado de dentro da requisição e colocá-lo numa fila, que absorve picos de tráfego e processa no ritmo que os limites do provedor permitem.
tempo_leitura: 14 min
atualizado_em: 2026-11-28
---

## Em uma frase

Uma fila é a senha da padaria: em vez de o cliente esperar no balcão enquanto o pão assa, ele pega um número, e a cozinha chama cada um na sua vez, no ritmo que consegue.

## Por que isso importa

Suponha que um usuário envie um PDF de 300 páginas para o seu assistente indexar. Dividir o texto, gerar embeddings (listas de números que representam o significado do texto) e gravar tudo pode levar minutos. Se isso roda dentro da requisição, o navegador fica carregando, a conexão estoura o tempo máximo e, se o usuário atualizar a página, o trabalho recomeça do zero.

Agora imagine 500 usuários fazendo o mesmo às 9h da segunda. Sem fila, os 500 trabalhos disparam juntos, estouram o limite do provedor (veja [Rate limits](03-rate-limits.md)) e quase todos falham.

Com fila, a requisição só diz "recebi, vou processar" em milissegundos, e um processo separado (o **consumidor**) pega as tarefas aos poucos. O pico vira uma fila mais longa, não uma enxurrada de erros.

## Como funciona

### Produtor, fila e consumidor

- **Produtor:** o código que coloca uma mensagem na fila (por exemplo, "indexar o documento 42"). Ele termina logo.
- **Fila:** guarda as mensagens até alguém processá-las. Se o consumidor cair, as mensagens esperam.
- **Consumidor:** o código que retira mensagens e faz o trabalho pesado, uma a uma ou em lotes.

![Dois cenários para 100 documentos que chegam de uma vez no segundo 0. Com fila: entram na fila (doc 1 até doc 100) e um consumidor retira uma mensagem a cada 6 segundos, respeitando o limite de 10 chamadas por minuto do provedor, e chama o modelo; uma mensagem que falha 3 vezes desvia para a dead letter queue resumos-dlq. Sem fila: 10 passam e 90 recebem 429.](./img/fila-absorve-pico.png)

### Exemplo trabalhado: o pico das 9h

Imagine que o seu limite efetivo seja 10 chamadas ao modelo por minuto (valor didático; o seu depende da faixa e do modelo). Chegam 100 documentos no mesmo segundo. Rodei a conta numa simulação em Node, sem chamar API nenhuma:

```
sem fila: 10 processados, 90 com 429
com fila: 0 falhas; a última mensagem sai em 594 s (~9.9 min)
idempotente (gravar por id): 2 registros; não idempotente (somar 1): contador=3
```

Sem fila, com um balde de 10 fichas que ninguém repõe durante o pico, passam 10 e os outros 90 recebem 429. Com fila, o consumidor puxa 1 mensagem a cada 6 segundos (60 s ÷ 10): ninguém falha, e a centésima mensagem sai com 99 × 6 = 594 segundos, cerca de 10 minutos. Esse é o acordo: você troca **latência** (o último espera 10 minutos) por **confiabilidade** (nenhum erro). Para indexar documentos, é um ótimo negócio; para um chat, não é (veja "Decisões e trade-offs").

A terceira linha mostra por que o consumidor precisa ser idempotente, explicado a seguir.

### Garantias e retries

Quase toda fila oferece entrega "pelo menos uma vez" (at-least-once): se o consumidor falhar, a mensagem volta e é entregue de novo. O Amazon SQS afirma isso na documentação: pelo modelo de entrega at-least-once, não há garantia absoluta de que uma mensagem não será entregue mais de uma vez [8]. A página do Cloudflare Queues não usa a expressão, mas descreve o comportamento: se uma mensagem do lote falha, o lote é repetido, exceto as mensagens que você confirmou com `ack()` [2].

A consequência prática: o seu processamento precisa ser **idempotente**, isto é, rodar duas vezes deve dar o mesmo resultado que rodar uma. "Gravar o resumo do documento 42" é idempotente; "somar 1 ao contador" não é. Na simulação acima, o doc42 foi entregue duas vezes: gravando por id sobraram 2 registros (certo), somando 1 o contador foi a 3 (errado).

No **Cloudflare Queues**, os padrões em nov/2026 são [2][4]:

- Lotes de até 10 mensagens (`max_batch_size`, de 1 a 100) ou o que chegar em 5 segundos (`max_batch_timeout`, de 0 a 60 s) [2].
- Até 3 retries por mensagem (`max_retries`) [2].
- `message.ack()` marca uma mensagem como entregue; `message.retry({ delaySeconds })` devolve a mensagem para nova tentativa, opcionalmente depois de uma pausa. O atraso máximo é de 24 horas. O primeiro `ack()` ou `retry()` chamado numa mensagem vale; chamadas posteriores são ignoradas [2][3].
- Mensagens que esgotam as tentativas vão para uma **dead letter queue** (DLQ, a "fila de mensagens mortas", onde ficam as que não deu para processar, para você investigar). Sem DLQ configurada, elas são apagadas. Numa DLQ sem consumidor, as mensagens são apagadas após quatro dias [4].

Limites da plataforma, também em nov/2026: mensagem de até 128 KB, 5.000 mensagens por segundo por fila, retenção configurável até 14 dias (fixa em 24 horas no plano gratuito), até 250 invocações de consumidor em paralelo, e `sendBatch` de até 100 mensagens ou 256 KB no total [3]. Mensagem grande demais? Guarde o arquivo em outro lugar (um bucket) e envie só o ID.

### Controlar o ritmo

A fila protege o provedor quando o consumidor não processa mais rápido do que os limites permitem. No Cloudflare Queues, o consumidor escala automaticamente conforme o backlog (as mensagens acumuladas). A opção `max_concurrency` (de 1 a 250) é um teto fixo de consumidores em paralelo. A documentação trata o caso de um consumidor que depende de um sistema externo: você pode limitar a concorrência para o backlog crescer em vez de sobrecarregá-lo, ao custo de mais latência. Mesmo assim, a Cloudflare recomenda deixar o valor sem definir, e avisa que `max_concurrency` = 1 desliga o autoscaling por completo [5]. Use o teto só quando o limite do provedor realmente apertar.

Quando o provedor devolver 429, não adianta falhar à toa: devolva a mensagem à fila com atraso, usando o `retry-after` quando existir (veja [Retries e fallbacks](02-retries-e-fallbacks.md)). Se o 429 for o do teto mensal de gasto (`enforced_spend_limit_reached`), sem `retry-after`, repetir não resolve até o acesso voltar: pause o consumidor ou mande para a DLQ [6].

### E a API de batch?

Para lotes grandes sem pressa, a Claude API tem a Message Batches API, assíncrona, com limites próprios e separados dos da API normal, e que não sofre ramp limits. Em nov/2026, a faixa Build permite 2.000 requisições por minuto na API de batch, até 300.000 requisições na fila de processamento e até 100.000 por lote [6]. Dá para combinar: sua fila organiza o trabalho e o batch executa com custo menor (veja [Batch](../05-custo-e-latencia/05-batch.md)).

### Outras filas: o mesmo desenho

O Amazon SQS funciona com a mesma ideia, com palavras diferentes. Ao receber uma mensagem, ela não some: fica invisível para outros consumidores durante o **visibility timeout** (30 segundos por padrão). Se você não a apagar antes disso, ela volta a ficar visível e outro consumidor a recebe. Você pode estender o prazo com `ChangeMessageVisibility`, até o máximo de 12 horas, e recomenda-se configurar uma DLQ para as mensagens que falham várias vezes [8]. A correspondência com o Cloudflare Queues: `DeleteMessage` é o `ack()`, e o visibility timeout é o "prazo para você confirmar antes de a fila reentregar".

## Na prática

O exemplo abaixo, em TypeScript para Cloudflare Workers, mostra um produtor que recebe o pedido e responde na hora, e um consumidor que resume cada documento com Claude. Ao rodar, a rota responde "enfileirado" imediatamente e os resumos vão sendo produzidos em segundo plano. Se vier 429, a mensagem volta à fila com atraso.

Não executei este trecho: ele exige conta Cloudflare e chave da Anthropic. Conferi a API de `ack()`, `retry({ delaySeconds })` e a configuração do consumidor nas páginas oficiais [2][4][7], e a classe `Anthropic.RateLimitError` na documentação de tratamento de erros da Anthropic [9].

```typescript
import Anthropic from "@anthropic-ai/sdk";

interface Env {
  FILA: Queue;               // binding da fila, configurado no wrangler
  ANTHROPIC_API_KEY: string;
}

type Tarefa = { docId: string; texto: string };

export default {
  // PRODUTOR: recebe o pedido, enfileira e responde logo
  async fetch(req: Request, env: Env): Promise<Response> {
    const tarefa = (await req.json()) as Tarefa;
    await env.FILA.send(tarefa);                       // grava na fila
    return new Response("enfileirado", { status: 202 }); // 202 = aceito, será processado
  },

  // CONSUMIDOR: recebe lotes de mensagens
  async queue(batch: MessageBatch<Tarefa>, env: Env): Promise<void> {
    // maxRetries: 0 porque quem controla as tentativas aqui é a fila
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 0 });

    for (const msg of batch.messages) {
      try {
        const r = await client.messages.create({
          model: "claude-haiku-5-5",
          max_tokens: 300,
          messages: [{ role: "user", content: `Resuma:\n${msg.body.texto}` }],
        });
        // aqui você gravaria o resumo r.content em um banco, usando docId (idempotente)
        msg.ack();                                     // deu certo: não reentregar
      } catch (err) {
        if (err instanceof Anthropic.RateLimitError) {
          msg.retry({ delaySeconds: 30 });             // limite: tenta de novo em 30 s
        } else {
          msg.retry();                                 // outro erro: nova tentativa padrão
        }
      }
    }
  },
} satisfies ExportedHandler<Env>;
```

Uma observação sobre este código: como o `RateLimitError` também cobre o teto de gasto, em produção você checaria `Anthropic.EnforcedSpendLimitReachedError` antes, como mostra o tópico de [Rate limits](03-rate-limits.md) [9].

E a configuração (`wrangler.jsonc`), com o binding do produtor e o consumidor com DLQ [3][4][7]:

```jsonc
{
  "queues": {
    "producers": [{ "queue": "resumos", "binding": "FILA" }],
    "consumers": [{
      "queue": "resumos",
      "max_batch_size": 10,
      "max_batch_timeout": 5,
      "max_retries": 3,
      "dead_letter_queue": "resumos-dlq"
    }]
  }
}
```

O 202 retornado pelo produtor é o contrato certo: "aceitei, ainda não terminei". O front-end consulta o status depois (polling) ou recebe um aviso quando acabar.

### Um consumidor idempotente, em miniatura

A ideia central em poucas linhas (executada na simulação acima): grave pelo identificador do documento, não "acrescente".

```javascript
const banco = new Map();                 // no mundo real: uma tabela com chave primária docId
banco.set("doc42", "resumo de doc42");   // 1ª entrega
banco.set("doc42", "resumo de doc42");   // reentrega: sobrescreve com o mesmo valor, sem duplicar
```

## Decisões e trade-offs

- **Fila ou requisição direta.** Se o usuário precisa da resposta agora (chat), use streaming direto. Se pode esperar (indexar, transcrever, rodar evals), use fila.
- **Concurrency.** Mais consumidores terminam mais rápido, mas esbarram nos limites do provedor. Ajuste olhando 429 e latência, e lembre que a Cloudflare recomenda deixar o autoscaling agir, salvo quando um sistema externo é o gargalo [5].
- **Tamanho do lote.** Lotes maiores reduzem o custo por mensagem; lotes pequenos escalam melhor [5].
- **Quantos retries.** 3 é o padrão da Cloudflare [2]; trabalho que falha sempre merece ir para a DLQ e ser analisado, não insistir.
- **Outras filas.** Amazon SQS, Redis com BullMQ e outras seguem a mesma ideia; o roadmap cita Cloudflare Queues e SQS. Troque a ferramenta sem trocar o desenho [8].
- **Mostrar o progresso.** Guarde o estado ("na fila", "processando", "pronto", "falhou") para o usuário não ficar no escuro.
- **Fila ou workflow.** Se o trabalho tem vários passos com estado (extrair, dividir, embedar, gravar), um workflow durável pode ser melhor que uma fila simples (veja [Workflows](../03-agentes/05-workflows.md)).
- **Priorização.** Se pedidos interativos e trabalho em massa dividem a mesma cota, use filas separadas, para o lote de madrugada não atrasar o usuário que está esperando.

## Erros comuns

- Processar tudo dentro da requisição e estourar o tempo máximo.
- Consumidor não idempotente: uma reentrega duplica e-mails, cobranças ou registros.
- Sem DLQ: mensagens com erro somem sem deixar rastro [4].
- Mandar o arquivo inteiro na mensagem e passar de 128 KB [3].
- Deixar o consumidor escalar sem limite e bater no rate limit do provedor.
- Retry imediato após 429, sem atraso.
- Repetir sem parar um 429 de teto de gasto, que não se resolve com tentativa [6].
- Visibility timeout (no SQS) menor que o tempo real de processamento: a mensagem reaparece e é processada em dobro [8].
- Não monitorar o tamanho da fila: ela cresce em silêncio até as mensagens expirarem.

## Resumo para fixar

- Fila separa "receber o pedido" de "fazer o trabalho": o produtor responde rápido, o consumidor trabalha no seu ritmo.
- O pico vira espera, não erro: você troca latência por confiabilidade.
- A entrega é "pelo menos uma vez": faça o consumidor idempotente.
- Retries com atraso e uma dead letter queue evitam perder ou repetir para sempre uma mensagem problemática.
- Limite a concorrência só quando o provedor for o gargalo; respeite `retry-after` e nunca repita o 429 do teto de gasto.
- Para lotes sem pressa, a Message Batches API tem limites próprios e custo menor.

## Como estudar

1. Leia o "Get started" do Cloudflare Queues [7] e entenda produtor e consumidor.
2. Leia as páginas de batching e retries [2] e de dead letter queues [4]; para comparar, a de visibility timeout do SQS [8].
3. Assista a um dos vídeos abaixo.
4. Exercício: com a simulação (Map em memória), enfileire 100 documentos curtos, force erro em alguns e veja quais iriam para a DLQ. Depois ajuste o atraso do retry para respeitar um limite de 10 chamadas por minuto. Resultado esperado: nenhum 429, e o tempo total perto de 10 minutos.

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026; as durações vêm da página do YouTube. As descrições se baseiam apenas em título, canal e duração.

- **"Por que sistemas GRANDES usam FILAS? (RabbitMQ e mensageria explicados)"**, canal Dev Will, cerca de 13 minutos, em português. Apresenta filas e mensageria (com RabbitMQ) e por que sistemas grandes as usam. Porta de entrada em português para a ideia de produtor e consumidor. https://www.youtube.com/watch?v=a74RRDTfJds
- **"Stop Wasting Money on AI APIs: Use Cloudflare Queues"**, canal Cloudflare Developers, cerca de 5 minutos, em inglês. Trata do uso do Cloudflare Queues com APIs de IA. Curto e diretamente ligado ao exemplo deste tópico. https://www.youtube.com/watch?v=ZDv4iYaLbpI
- **"How to Build Event-Driven Applications: Cloudflare Queues"**, canal Cloudflare Developers, cerca de 5 minutos, em inglês. Mostra a construção de aplicações orientadas a eventos com o Cloudflare Queues. Para ver a ferramenta em uso. https://www.youtube.com/watch?v=HXOpxNaKUzw

## Conecta com

- [Rate limits](03-rate-limits.md): o ritmo da fila deve caber nos limites.
- [Retries e fallbacks](02-retries-e-fallbacks.md): retry com atraso e DLQ.
- [Observabilidade](01-observabilidade.md): trace do produtor ao consumidor.
- [Batch](../05-custo-e-latencia/05-batch.md): processamento assíncrono mais barato.
- [Workflows](../03-agentes/05-workflows.md): quando o trabalho tem vários passos com estado.

## Fontes

1. Cloudflare Queues. Cloudflare. https://developers.cloudflare.com/queues/ (roadmap)
2. Queues: Batching, retries and delays. Cloudflare. https://developers.cloudflare.com/queues/configuration/batching-retries/
3. Queues: Limits. Cloudflare. https://developers.cloudflare.com/queues/platform/limits/
4. Queues: Dead Letter Queues. Cloudflare. https://developers.cloudflare.com/queues/configuration/dead-letter-queues/
5. Queues: Consumer concurrency. Cloudflare. https://developers.cloudflare.com/queues/configuration/consumer-concurrency/
6. Rate limits (seções "Reaching your spend cap" e "Message Batches API"). Anthropic. https://platform.claude.com/docs/en/api/rate-limits
7. Queues: Get started. Cloudflare. https://developers.cloudflare.com/queues/get-started/
8. Amazon SQS visibility timeout. AWS. https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html (o roadmap cita SQS sem link)
9. Handle errors. Anthropic. https://platform.claude.com/docs/en/api/handle-errors
