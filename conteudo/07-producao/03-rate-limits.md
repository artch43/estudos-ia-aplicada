---
titulo: Rate limits
etapa: 07 · Produção
ordem: 3
resumo: Provedores limitam requisições e tokens por minuto; aprenda a ler esses limites, reagir ao erro 429 e dividir o consumo entre usuários para que um só não esgote a cota de todos.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Rate limit é a catraca do provedor: só deixa passar um certo volume por minuto. Sua aplicação precisa respeitar essa catraca e, por dentro, repartir a cota entre os usuários para ninguém furar a fila.

## Por que isso importa

Pense num buffet de self-service com uma balança que limita o total de comida por minuto para o salão inteiro. Se um cliente enche dez pratos de uma vez, os outros ficam esperando de mãos vazias.

Na IA acontece o mesmo. A cota da sua conta é compartilhada por todos os usuários. Um cliente grande que importa mil documentos de uma vez, ou um script preso em loop, pode consumir tudo e deixar os demais com erro. Sem controle por usuário, quem decide quem fica sem resposta é o provedor.

Há ainda o custo: um bug que chama o modelo em loop esgota o limite e, pior, o orçamento. Por isso você precisa de duas proteções: a do provedor e a sua.

## Como funciona

### Os limites da Claude API

Em nov/2026, a Claude API mede três coisas por modelo: requisições por minuto (**RPM**), tokens de entrada por minuto (**ITPM**) e tokens de saída por minuto (**OTPM**). Token é o pedacinho de texto que o modelo lê e escreve. Passar de qualquer um dos três devolve um erro **429** (código HTTP para "muitas requisições") com tipo `rate_limit_error` [1].

Os valores dependem da faixa (tier) da organização, que sobe conforme o histórico de uso. Como exemplo, na faixa Build a tabela mostra para o Claude Sonnet 5.5: 10.000 RPM, 5.000.000 ITPM e 1.000.000 OTPM [1]. Confira os números atuais da sua conta no Console, porque eles mudam.

Alguns detalhes mudam o planejamento [1]:

- **Cache e ITPM**: tokens lidos do cache de prompt (`cache_read_input_tokens`) não contam no ITPM. Contam `input_tokens` (os que vêm depois do último ponto de cache) e `cache_creation_input_tokens`. Ou seja, prompt caching aumenta sua vazão efetiva.
- **OTPM** é medido em tempo real, pelos tokens realmente gerados. O `max_tokens` não entra na conta.
- **Token bucket** (balde de fichas): a capacidade se recompõe continuamente, em vez de zerar a cada minuto. Um limite de 60 RPM pode ser aplicado como 1 por segundo, então rajadas curtas já causam 429.
- **Ramp limits**: um salto brusco de uso pode dar 429 mesmo abaixo dos limites, com `error.details.error_code` igual a `ramp_limit_exceeded`. A recomendação é subir o tráfego aos poucos, no máximo um "passo" por minuto, e espalhar jobs grandes em vez de disparar tudo junto.
- **Teto de gasto**: cada faixa tem um teto mensal. Ao atingi-lo, vem um 429 com `enforced_spend_limit_reached` e sem `retry-after`; repetir não adianta até o acesso voltar. Se você mesmo definir um limite menor, a API responde 400 (`invalid_request_error`).
- **Workspaces**: dá para definir limites menores por workspace, protegendo, por exemplo, produção dos testes.

### Headers de resposta: o painel do carro

Toda resposta traz o estado dos limites, como um painel que mostra o combustível [1]:

- `retry-after`: segundos até poder tentar de novo (nem todo 429 traz).
- `anthropic-ratelimit-requests-limit`, `-remaining` e `-reset`.
- `anthropic-ratelimit-input-tokens-limit`, `-remaining` e `-reset`.
- `anthropic-ratelimit-output-tokens-limit`, `-remaining` e `-reset`.
- `anthropic-ratelimit-tokens-*`: o limite mais restritivo em vigor.

`limit` é o máximo, `remaining` é quanto ainda resta e `reset` é quando a capacidade volta a encher (em formato RFC 3339, um padrão de data e hora). Os `remaining` de tokens vêm arredondados ao milhar. Leia `remaining` para desacelerar antes do 429, não depois.

### Limite por usuário: a sua camada

O limite do provedor vale para a organização inteira. Para proteger usuários uns dos outros, você aplica seu próprio limite, normalmente com um token bucket por usuário ou por plano, contando requisições e, melhor ainda, tokens estimados. O estado fica num armazenamento rápido (Redis, Durable Objects, KV).

O **Cloudflare AI Gateway** tem rate limiting pronto: você define uma quantidade de requisições, um intervalo e a técnica, **janela fixa** ou **deslizante**, e o que passa do limite recebe 429 sem ser processado [2]. Na janela fixa o tempo é cortado em blocos (com 10 requisições a cada 10 minutos, dá para mandar 10 às 12:09 e mais 10 às 12:11). Na deslizante, conta-se sempre os últimos 10 minutos, então esse truque não funciona [2]. Na documentação que li, a regra vale igual para todas as requisições de um gateway e não há menção a limite por usuário; para isso, você implementa a sua camada [2].

## Na prática

O código abaixo implementa um balde de fichas por usuário e chama o Claude só se o usuário tiver ficha. Ao rodar, um usuário que mandar muitas requisições seguidas começa a receber 429 do seu servidor, enquanto os outros continuam normais. O estado fica em memória (vale por instância); em produção, use Redis ou Durable Objects.

```typescript
import Anthropic from "@anthropic-ai/sdk";

type Balde = { fichas: number; atualizadoEm: number };
const baldes = new Map<string, Balde>();

const CAPACIDADE = 10;       // rajada máxima: 10 requisições de uma vez
const REPOSICAO_POR_S = 0.5; // ganha 1 ficha a cada 2 segundos

function permitir(usuario: string): boolean {
  const agora = Date.now();
  const b = baldes.get(usuario) ?? { fichas: CAPACIDADE, atualizadoEm: agora };
  // repõe fichas conforme o tempo passou, sem passar da capacidade
  b.fichas = Math.min(CAPACIDADE, b.fichas + ((agora - b.atualizadoEm) / 1000) * REPOSICAO_POR_S);
  b.atualizadoEm = agora;
  const ok = b.fichas >= 1;  // precisa de pelo menos 1 ficha
  if (ok) b.fichas -= 1;     // gasta a ficha desta requisição
  baldes.set(usuario, b);
  return ok;
}

const client = new Anthropic({ maxRetries: 2 }); // o SDK já respeita o retry-after

export async function responder(usuario: string, pergunta: string) {
  if (!permitir(usuario)) {
    // limite seu: responde 429 e diz ao front-end para esperar 2 s
    return new Response("Muitas requisições", { status: 429, headers: { "Retry-After": "2" } });
  }
  try {
    const msg = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 512,
      messages: [{ role: "user", content: pergunta }],
    });
    return Response.json({ texto: msg.content[0].type === "text" ? msg.content[0].text : "" });
  } catch (err) {
    if (err instanceof Anthropic.EnforcedSpendLimitReachedError) {
      return new Response("Serviço indisponível", { status: 503 }); // teto de gasto: sem retry
    }
    if (err instanceof Anthropic.RateLimitError) {
      // o limite da conta estourou mesmo depois dos retries do SDK
      return new Response("Alta demanda, tente em instantes", { status: 429 });
    }
    throw err;
  }
}
```

A ordem dos `catch` importa: o teto de gasto também é um 429, então o caso específico vem antes [3]. Para tráfego que não exige resposta imediata, não fique repetindo em loop: mande para uma fila (veja [Filas e picos](04-filas-e-picos.md)).

## Decisões e trade-offs

- **Limitar por requisição ou por token**: requisição é simples; token reflete melhor o custo e o ITPM/OTPM do provedor. Quem manda prompts gigantes passa batido num limite só de requisições.
- **Limites por plano**: gratuito, pago e interno com baldes diferentes.
- **Rejeitar, enfileirar ou degradar**: rejeitar com 429 é o mais simples; enfileirar serve para trabalho que pode esperar; degradar (modelo menor, menos contexto) serve para tempo real.
- **Gateway ou código próprio**: o gateway liga rápido e dá métricas, mas a regra uniforme pode não bastar; limite por usuário costuma exigir código seu.
- **Margem de segurança**: mire em 70 a 80% do limite como meta interna (regra prática, não vem da documentação) para absorver rajadas.
- **Subir de faixa**: o Console tem um botão para pedir aumento de limites [1]; peça com antecedência de um lançamento.

## Erros comuns

- Tratar todo 429 como passageiro, incluindo o teto mensal de gasto [1].
- Ignorar `retry-after` e repetir na hora.
- Ir para produção sem nenhum limite por usuário.
- Dar um salto de tráfego (reprocessamento, campanha) e bater no ramp limit [1].
- Só reagir ao 429 e nunca olhar os headers `anthropic-ratelimit-*-remaining`.
- Estimar consumo por palavras em vez de tokens (veja [Tokens](../01-fundamentos/01-tokens.md)).
- Usar a mesma chave e o mesmo workspace para produção, testes e scripts de avaliação.

## Como estudar

1. Leia a página de rate limits da Claude API inteira [1].
2. Leia a documentação de rate limiting do AI Gateway [2].
3. Exercício: faça 30 chamadas pequenas seguidas, imprima os headers `anthropic-ratelimit-*` de cada resposta e observe o `remaining` caindo e voltando. Depois implemente o balde de fichas acima e teste com dois usuários, um abusivo e um normal.

## Conecta com

- [Retries e fallbacks](02-retries-e-fallbacks.md): como reagir ao 429.
- [Filas e picos](04-filas-e-picos.md): a fila absorve o excesso e segue o ritmo permitido.
- [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md): reduz o consumo de ITPM.
- [Batch](../05-custo-e-latencia/05-batch.md): tem limites próprios, separados dos da API de mensagens.

## Fontes

1. Rate limits. Anthropic. https://platform.claude.com/docs/en/api/rate-limits (roadmap)
2. AI Gateway: Rate limiting. Cloudflare. https://developers.cloudflare.com/ai-gateway/features/rate-limiting/ (a página-raiz https://developers.cloudflare.com/ai-gateway/ é do roadmap)
3. Handle errors. Anthropic. https://platform.claude.com/docs/en/api/handle-errors
4. Claude API errors. Anthropic. https://platform.claude.com/docs/en/api/errors
