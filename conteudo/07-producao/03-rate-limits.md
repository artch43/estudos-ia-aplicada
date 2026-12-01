---
titulo: Rate limits
etapa: 07 · Produção
ordem: 3
resumo: Provedores limitam requisições e tokens por minuto; aprenda a ler esses limites, reagir ao erro 429 e dividir o consumo entre usuários para que um só não esgote a cota de todos.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/07-producao/rate-limits.mp4
---

## Em um parágrafo

Rate limit é a catraca do provedor: só deixa passar um certo volume por minuto. <mark>Sua aplicação precisa respeitar essa catraca e, por dentro, repartir a cota entre os usuários</mark> para ninguém furar a fila.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa dos rate limits: cada modelo tem três medidores, RPM, ITPM e OTPM; o menor teto efetivo manda; o balde de fichas se repõe aos poucos; os headers remaining avisam antes; o 429 comum traz retry-after."><defs><marker id="seta-rate-limits" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">RPM</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">requisições</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rate-limits)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">ITPM</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">tokens de entrada</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rate-limits)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">OTPM</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">tokens de saída</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rate-limits)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Menor teto</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">é o que manda</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rate-limits)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">leia os headers</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">remaining</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">429</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">use retry-after</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="657.6" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">teto de gasto:</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">não repita</text></svg></figure>

## Por que isso importa

Pense num buffet de self-service com uma balança que limita o total de comida por minuto para o salão inteiro. Se um cliente enche dez pratos de uma vez, os outros ficam esperando de mãos vazias.

Na IA acontece o mesmo. A cota da sua conta é compartilhada por todos os usuários. Um cliente grande que importa mil documentos de uma vez, ou um script preso em loop, pode consumir tudo e deixar os demais com erro. <mark>Sem controle por usuário, quem decide quem fica sem resposta é o provedor.</mark>

Há ainda o custo: um bug que chama o modelo em loop esgota o limite e, pior, o orçamento. Por isso você precisa de duas proteções: a do provedor (que você não controla) e a sua (que protege os usuários uns dos outros).

## Como funciona

### Os três medidores da Claude API

Em nov/2026, a Claude API mede três coisas, separadamente para cada modelo: requisições por minuto (**RPM**), tokens de entrada por minuto (**ITPM**) e tokens de saída por minuto (**OTPM**). Token é o pedacinho de texto que o modelo lê e escreve (veja [Tokens](../01-fundamentos/01-tokens.md)). Passar de qualquer um dos três devolve um erro **429** (o código HTTP para "muitas requisições") com tipo `rate_limit_error`.

Os valores dependem da faixa (tier) da organização, que sobe conforme o histórico de uso. Para o Claude Sonnet 5.5, a documentação mostra [1]:

| Faixa | RPM | ITPM | OTPM |
|---|---|---|---|
| Start | 4.000 | 2.000.000 | 400.000 |
| Build | 10.000 | 5.000.000 | 1.000.000 |
| Scale | 13.000 | 10.000.000 | 2.000.000 |

Cada modelo tem a sua própria linha na tabela, e alguns modelos antigos dividem uma linha só. Confira os números atuais da sua conta no Console (página "Rate limits"), porque eles mudam.

Existe também um **teto de gasto mensal** por faixa: US$ 500 na Start, US$ 1.000 na Build e US$ 200.000 na Scale. Ao atingir o teto, o uso fica pausado até as 00:00 UTC do primeiro dia do mês seguinte, a menos que você peça aumento [1].

### Exemplo trabalhado: qual medidor aperta primeiro?

Suponha uma conta na faixa Build usando o Haiku 5.5 (10.000 RPM, 5.000.000 ITPM, 1.000.000 OTPM, segundo a tabela acima). Cada pergunta do seu assistente envia, em média, 3.000 tokens de entrada novos e recebe 400 de saída. É só aritmética:

1. Pelo RPM: no máximo 10.000 requisições por minuto.
2. Pelo ITPM: 5.000.000 ÷ 3.000 = cerca de 1.666 requisições por minuto.
3. Pelo OTPM: 1.000.000 ÷ 400 = 2.500 requisições por minuto.

<mark>O menor dos três manda: o seu teto real é cerca de 1.666 requisições por minuto, e o gargalo é a entrada, não o número de chamadas.</mark> Se você colocar o prompt de sistema longo em cache (veja abaixo), a conta muda.

### Detalhes que mudam o planejamento

- **Cache e ITPM.** O limite de entrada conta só tokens **não cacheados**; tokens lidos do cache não contam. Com 80% de acerto de cache, uma cota de 2.000.000 de ITPM processa até 10.000.000 de tokens de entrada por minuto [1]. Veja [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md).
- **OTPM em tempo real.** É medido pelos tokens realmente gerados. O `max_tokens` não entra na conta, então não há desvantagem de limite em pedir um `max_tokens` alto.
- **Balde de fichas (token bucket).** A capacidade é reposta continuamente até o máximo, em vez de zerar a cada minuto. Por isso rajadas curtas já podem causar 429, mesmo abaixo do limite por minuto.
- **Ramp limits (limites de aceleração).** Um salto brusco de uso pode dar 429 mesmo abaixo dos limites. A orientação é subir o tráfego aos poucos e começar jobs em massa devagar.
- **Teto de gasto.** O 429 do teto mensal **não** traz `retry-after`; repetir falha até o acesso voltar.
- **Workspaces.** Dá para definir limites menores por workspace, protegendo, por exemplo, produção dos testes.

### Headers de resposta: o painel do carro

Toda resposta traz o estado dos limites, como um painel que mostra o combustível [1]:

- `retry-after`: segundos até poder tentar de novo. Nem todo 429 traz (o do teto de gasto nunca traz).
- `anthropic-ratelimit-*`: para requisições, tokens de entrada e tokens de saída, mostram o máximo (`limit`), quanto ainda resta (`remaining`) e quando a capacidade volta a encher (`reset`).

<mark>Leia `remaining` para desacelerar antes do 429, não depois.</mark>

### O que o SDK já faz por você

O SDK oficial refaz a requisição até 2 vezes por padrão. Se a resposta traz `retry-after`, ele espera o que o header manda [3]. Mais detalhes em [Retries e fallbacks](02-retries-e-fallbacks.md).

### Duas camadas de proteção

![Duas camadas de proteção. Três usuários chegam: Ana com 1 requisição a cada 3 s, Bruno com 10 por segundo e Carla ocasional. Primeiro passam por um balde de fichas por usuário no seu servidor (capacidade 10, reposição 0,5 ficha por segundo); o excesso do Bruno recebe 429 do seu sistema e não chega ao provedor. O que passa chega ao balde da organização na Claude API (por exemplo 10.000 RPM), de onde o 429 do provedor volta com retry-after.](./img/rate-limit-duas-camadas.png)

O limite do provedor vale para a organização inteira: ele não sabe quem é o Bruno ou a Ana. Para proteger usuários uns dos outros, você aplica seu próprio limite, normalmente com um balde de fichas por usuário ou por plano, contando requisições e, melhor ainda, tokens estimados. O estado fica num armazenamento rápido (Redis, Durable Objects, KV).

Como funciona o balde de fichas, passo a passo, com os números do código abaixo (capacidade 10, reposição de 0,5 ficha por segundo):

1. O balde começa cheio: 10 fichas.
2. Cada requisição gasta 1 ficha. Se não há ficha inteira, a requisição é recusada com 429.
3. Com o passar do tempo, o balde ganha fichas (0,5 por segundo, ou 1 a cada 2 s), sem passar de 10.
4. Resultado: o usuário pode fazer uma rajada de até 10 de uma vez, mas, a longo prazo, só 1 requisição a cada 2 segundos.

O **Cloudflare AI Gateway** tem rate limiting pronto: você define uma quantidade de requisições, um intervalo e o tipo de janela, e o que passa do limite recebe 429 sem ser processado. Na documentação, a regra vale igual para todas as requisições de um gateway, sem menção a limite por usuário; para isso, você implementa a sua camada [2]. Os tipos de janela estão em "Para ir além".

## Na prática

### Sem código

Simule o balde de fichas no papel. Separe 10 moedas (as fichas). A cada pedido, tire 1 moeda; sem moeda, o pedido é recusado. A cada 2 segundos de um cronômetro, devolva 1 moeda (sem passar de 10). Peça 12 vezes seguidas: os 10 primeiros passam, os 2 últimos são recusados. Depois espere 6 segundos e peça de novo: passam 3. Você acabou de ver a rajada permitida e o ritmo de longo prazo. No dia a dia, o mesmo efeito aparece quando um aplicativo diz "aguarde 30 segundos para reenviar o código".

### Com código

#### 1. Simular o balde por usuário

Para ver o balde funcionando sem precisar de chave de API, veja uma simulação com relógio simulado: durante 20 segundos, um usuário abusivo manda 10 requisições por segundo e a Ana manda 1 a cada 3 segundos. A função `permitir` é a mesma do código da próxima seção.

```
{ abusivo: { ok: 19, bloq: 181 }, ana: { ok: 7, bloq: 0 } }
```

O abusivo passou 19 de 200 (as 10 fichas iniciais mais as repostas ao longo de 20 s) e foi bloqueado 181 vezes. <mark>A Ana passou em todas as 7 tentativas: o abuso de um não afetou o outro.</mark>

#### 2. Aplicar no servidor, com o Claude por trás

O código abaixo implementa o mesmo balde e chama o Claude só se o usuário tiver ficha.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

O estado fica em memória (vale por instância); em produção, use Redis ou Durable Objects.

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

<mark>A ordem dos `catch` importa: o teto de gasto também é um 429, então o caso específico vem antes</mark>; a documentação avisa exatamente isso [4]. Repare também que o Haiku 5.5 não recebe `temperature` aqui: os modelos 5.5 não aceitam esse parâmetro (veja [Temperatura e top-p](../01-fundamentos/02-temperatura-e-top-p.md)).

Para tráfego que não exige resposta imediata, não fique repetindo em loop: mande para uma fila (veja [Filas e picos](04-filas-e-picos.md)).

#### 3. Ler os headers (exercício)

Os headers aparecem na resposta HTTP. Com o SDK de TypeScript, `client.messages.withResponse()` devolve a resposta junto com os dados; confira o nome exato do método na documentação do SDK antes de usar. A ideia: após cada chamada, registre `anthropic-ratelimit-input-tokens-remaining` e, quando ele cair abaixo de uma fração do `-limit` (digamos 20%), reduza a velocidade do seu consumidor.

## Decisões e trade-offs

- **Limitar por requisição ou por token.** Requisição é simples; token reflete melhor o custo e o ITPM/OTPM do provedor. <mark>Quem manda prompts gigantes passa batido num limite só de requisições.</mark> Uma saída comum é cobrar "ficha por token estimado".
- **Limites por plano.** Gratuito, pago e interno com baldes diferentes (capacidade e reposição).
- **Rejeitar, enfileirar ou degradar.** Rejeitar com 429 é o mais simples; enfileirar serve para trabalho que pode esperar; degradar (modelo menor, menos contexto) serve para tempo real.
- **Gateway ou código próprio.** O gateway liga rápido e dá métricas, mas a regra uniforme pode não bastar; limite por usuário costuma exigir código seu.
- **Margem de segurança.** Mire em 70 a 80% do limite como meta interna (regra prática, não vem da documentação) para absorver rajadas.
- **Subir de faixa.** O Console tem o botão "Request tier increase" na página de rate limits; peça com antecedência de um lançamento [1].
- **Workspaces separados.** <mark>Um workspace para produção e outro para testes e avaliações evita que um script de eval esgote a cota dos clientes.</mark>
- **Usar Batch para o que não é urgente.** A Message Batches API tem limites próprios e não sofre ramp limits.

## Erros comuns

- Tratar todo 429 como passageiro, incluindo o teto mensal de gasto.
- Ignorar `retry-after` e repetir na hora.
- Ir para produção sem nenhum limite por usuário.
- Dar um salto de tráfego (reprocessamento, campanha) e bater no ramp limit.
- Só reagir ao 429 e nunca olhar os headers `anthropic-ratelimit-*-remaining`.
- Estimar consumo por palavras em vez de tokens.
- Guardar o balde só em memória de uma instância e achar que ele vale para o sistema todo: com várias instâncias, cada uma tem o seu balde.

## Resumo para fixar

- Há três medidores por modelo: RPM, ITPM e OTPM. O menor teto efetivo manda.
- Tokens lidos do cache não contam no ITPM: prompt caching aumenta a vazão.
- O limite é um balde de fichas reposto continuamente; rajadas curtas e saltos de uso podem dar 429, mesmo abaixo do limite por minuto.
- O 429 do teto de gasto (`enforced_spend_limit_reached`) não adianta repetir; o 429 comum traz `retry-after` e deve ser respeitado.
- O provedor limita a organização; quem protege um usuário do outro é o seu limite por usuário.
- Leia os headers `remaining` para desacelerar antes do erro.

## Para ir além

- **Ramp limits.** O 429 por salto brusco vem com `error.details.error_code` igual a `ramp_limit_exceeded`. O limite de aceleração é o seu maior pico recente por minuto mais um "passo", e a Message Batches API não está sujeita a ele [1].
- **Teto de gasto.** O 429 do teto mensal traz `enforced_spend_limit_reached`; as tentativas automáticas do SDK também falham. Se você definir um limite de gasto próprio menor que o da faixa, o erro é outro: um 400 (`invalid_request_error`) [1][4].
- **Contas do cache.** Contam `input_tokens` (os que vêm depois do último ponto de cache) e `cache_creation_input_tokens`; `cache_read_input_tokens` não conta [1].
- **Limites por workspace.** Dá para definir RPM, ITPM e OTPM separadamente por workspace; os limites da organização valem sempre, mesmo que a soma dos workspaces seja maior [1].
- **Detalhes dos headers.** Há trios `-limit`, `-remaining` e `-reset` para `requests`, `input-tokens` e `output-tokens`, e `anthropic-ratelimit-tokens-*` mostra o mais restritivo. O `reset` vem em RFC 3339 (padrão de data e hora) e os `remaining` de tokens são arredondados ao milhar [1].
- **Janela fixa x deslizante.** Na fixa o tempo é cortado em blocos: com 10 requisições a cada 10 minutos, dá para mandar 10 às 12:09 e mais 10 às 12:11. Na deslizante conta-se sempre os últimos 10 minutos, então o truque não funciona [2].

## Como estudar

1. Leia a página de rate limits da Claude API inteira, atentando às seções de cache e ramp limits.
2. Leia a documentação de rate limiting do AI Gateway e a explicação do algoritmo de balde de fichas na Wikipedia [5].
3. Exercício: copie a função `permitir`, rode uma simulação com dois usuários (um abusivo e um normal) e confirme que o abusivo é bloqueado e o normal não. Resultado esperado: algo próximo da saída mostrada acima. Depois, se tiver chave, faça 30 chamadas pequenas seguidas e imprima os headers `anthropic-ratelimit-*` para ver o `remaining` cair e voltar.

## Vídeos para estudar

- **"Rate Limiter | Explicação Completa"**, canal Augusto Galego, cerca de 28 minutos, em português. Explica o que é um rate limiter. Serve para quem prefere um vídeo em português mais longo sobre o tema. https://www.youtube.com/watch?v=mlzPJlQeqBM
- **"Rate Limiter System Design: Token Bucket, Leaky Bucket, Scaling"**, canal ByteByteGo, cerca de 8 minutos, em inglês. Cobre os algoritmos de balde de fichas e balde furado e como escalar um rate limiter. Bom resumo curto dos algoritmos. https://www.youtube.com/watch?v=YXkOdWBwqaA

## Conecta com

- [Tokens](../01-fundamentos/01-tokens.md): a unidade que os limites medem.
- [Retries e fallbacks](02-retries-e-fallbacks.md): como reagir ao 429.
- [Filas e picos](04-filas-e-picos.md): a fila absorve o excesso e segue o ritmo permitido.
- [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md): reduz o consumo de ITPM.
- [Batch](../05-custo-e-latencia/05-batch.md): tem limites próprios, separados dos da API de mensagens.

## Fontes

1. Rate limits. Anthropic (Claude Docs). https://platform.claude.com/docs/en/api/rate-limits (roadmap)
2. AI Gateway: Rate limiting. Cloudflare. https://developers.cloudflare.com/ai-gateway/features/rate-limiting/ (a página-raiz https://developers.cloudflare.com/ai-gateway/ é do roadmap)
3. Claude API errors (inclui a seção "Retries"). Anthropic. https://platform.claude.com/docs/en/api/errors
4. Handle errors. Anthropic. https://platform.claude.com/docs/en/api/handle-errors
5. Token bucket. Wikipedia. https://en.wikipedia.org/wiki/Token_bucket (indicada pela própria documentação da Anthropic [1])
