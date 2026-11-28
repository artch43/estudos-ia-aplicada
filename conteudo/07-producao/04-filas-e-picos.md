---
titulo: Filas e picos
etapa: 07 · Produção
ordem: 4
resumo: Tirar o trabalho pesado de dentro da requisição e colocá-lo numa fila, que absorve picos de tráfego e processa no ritmo que os limites do provedor permitem.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Uma fila é a senha da padaria: em vez de o cliente esperar no balcão enquanto o pão assa, ele pega um número, e a cozinha chama cada um na sua vez, no ritmo que consegue.

## Por que isso importa

Suponha que um usuário envie um PDF de 300 páginas para o seu assistente indexar. Dividir o texto, gerar embeddings (números que representam o significado do texto) e gravar tudo pode levar minutos. Se isso roda dentro da requisição, o navegador fica carregando, a conexão estoura o tempo máximo e, se o usuário atualizar a página, o trabalho recomeça do zero.

Agora imagine 500 usuários fazendo o mesmo às 9h da segunda. Sem fila, os 500 trabalhos disparam juntos, estouram o limite do provedor (veja [Rate limits](03-rate-limits.md)) e quase todos falham.

Com fila, a requisição só diz "recebi, vou processar" em milissegundos, e um processo separado (o **consumidor**) pega as tarefas aos poucos. O pico vira uma fila mais longa, não uma enxurrada de erros.

## Como funciona

### Produtor, fila e consumidor

- **Produtor**: o código que coloca uma mensagem na fila (por exemplo, "indexar o documento 42"). Ele termina logo.
- **Fila**: guarda as mensagens até alguém processá-las.
- **Consumidor**: o código que retira mensagens e faz o trabalho pesado.

```
usuário -> API (produtor) -> [ fila: doc 42, doc 43, doc 44 ... ] -> consumidor -> modelo / banco
              |                                                          |
        responde "ok" na hora                              repete se falhar, respeitando limites
```

### Garantias e retries

Quase toda fila oferece entrega "pelo menos uma vez": se o consumidor falhar, a mensagem volta e é entregue de novo. Consequência prática: o seu processamento precisa ser **idempotente**, isto é, rodar duas vezes deve dar o mesmo resultado que rodar uma (por exemplo, "gravar o documento 42" em vez de "somar 1 ao contador").

No **Cloudflare Queues**, os padrões em nov/2026 são [1][2]:

- Lotes de até 10 mensagens (`max_batch_size`, de 1 a 100) ou o que chegar em 5 segundos (`max_batch_timeout`, de 0 a 60 s) [2].
- Até 3 retries por mensagem (`max_retries`) [2].
- `message.ack()` marca uma mensagem como entregue; `message.retry({ delaySeconds })` devolve a mensagem para uma nova tentativa, opcionalmente depois de uma pausa. O atraso máximo é de 24 horas [2][3].
- Mensagens que esgotam as tentativas vão para uma **dead letter queue** (DLQ, a "fila de mensagens mortas", onde ficam as que não deu para processar, para você investigar). Sem DLQ configurada, elas são apagadas. Numa DLQ sem consumidor, as mensagens são apagadas após quatro dias [4].

Limites da plataforma, também em nov/2026: mensagem de até 128 KB, 5.000 mensagens por segundo por fila, retenção de até 14 dias (24 horas no plano gratuito) e até 250 invocações de consumidor em paralelo [3]. Mensagem grande demais? Guarde o arquivo em outro lugar e envie só o ID.

### Controlar o ritmo

A fila protege o provedor quando o consumidor não processa mais rápido do que os limites permitem. No Cloudflare Queues, o consumidor escala automaticamente conforme o tamanho da fila. A documentação descreve a opção `max_concurrency` como um teto fixo de consumidores em paralelo, e observa que, se o fluxo é limitado por uma API externa, pode valer deixar a fila crescer (mais latência) para não sobrecarregá-la [5]. A própria Cloudflare recomenda, em geral, deixar o valor sem definir, então use o teto só quando o limite do provedor realmente apertar [5].

Quando o provedor devolver 429, não adianta falhar à toa: devolva a mensagem à fila com atraso, usando o `retry-after` quando existir (veja [Retries e fallbacks](02-retries-e-fallbacks.md)).

### E a API de batch?

Para lotes grandes sem pressa, a Claude API tem a Message Batches API, assíncrona, com limites próprios e separados dos da API normal. Em nov/2026, a faixa Build permite 2.000 requisições por minuto na API de batch, até 300.000 requisições na fila de processamento e até 100.000 por lote [6]. Dá para combinar: sua fila organiza o trabalho e o batch executa com custo menor (veja [Batch](../05-custo-e-latencia/05-batch.md)).

## Na prática

O exemplo abaixo, em TypeScript para Cloudflare Workers, mostra um produtor que recebe o pedido e responde na hora, e um consumidor que resume cada documento com Claude. Ao rodar, a rota responde "enfileirado" imediatamente e os resumos vão sendo produzidos em segundo plano. Se vier 429, a mensagem volta à fila com atraso.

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

## Decisões e trade-offs

- **Fila ou requisição direta**: se o usuário precisa da resposta agora (chat), use streaming direto. Se pode esperar (indexar, transcrever, rodar evals), use fila.
- **Concurrency**: mais consumidores terminam mais rápido, mas esbarram nos limites do provedor. Ajuste olhando 429 e latência.
- **Tamanho do lote**: lotes maiores reduzem o custo por mensagem; lotes pequenos escalam melhor [5].
- **Quantos retries**: 3 é o padrão da Cloudflare [2]; trabalho que falha sempre merece ir para a DLQ e ser analisado, não insistir.
- **Outras filas**: Amazon SQS, Redis com BullMQ e outras seguem a mesma ideia; o roadmap cita Cloudflare Queues e SQS. Troque a ferramenta sem trocar o desenho.
- **Mostrar o progresso**: guarde o estado ("na fila", "processando", "pronto", "falhou") para o usuário não ficar no escuro.

## Erros comuns

- Processar tudo dentro da requisição e estourar o tempo máximo.
- Consumidor não idempotente: uma reentrega duplica e-mails, cobranças ou registros.
- Sem DLQ: mensagens com erro somem sem deixar rastro [4].
- Mandar o arquivo inteiro na mensagem e passar de 128 KB [3].
- Deixar o consumidor escalar sem limite e bater no rate limit do provedor.
- Retry imediato após 429, sem atraso.
- Não monitorar o tamanho da fila: ela cresce em silêncio até as mensagens expirarem.

## Como estudar

1. Siga o "Get started" do Cloudflare Queues [7] e entenda produtor e consumidor.
2. Leia as páginas de batching e retries [2] e de dead letter queues [4].
3. Exercício: enfileire 100 documentos curtos para resumir. Force um erro em alguns e veja as mensagens irem para a DLQ. Depois ajuste o atraso do retry para respeitar um limite de 10 chamadas por minuto.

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
6. Rate limits (seção Message Batches API). Anthropic. https://platform.claude.com/docs/en/api/rate-limits
7. Queues: Get started. Cloudflare. https://developers.cloudflare.com/queues/get-started/
