---
titulo: Streaming
etapa: 05 · Custo e latência
ordem: 2
resumo: Mostrar a resposta aos poucos, conforme o modelo escreve, faz o usuário começar a ler em menos de um segundo em vez de olhar para uma tela parada.
tempo_leitura: 13 min
atualizado_em: 2026-11-29
video: videos/05-custo-e-latencia/streaming.mp4
---

## Em um parágrafo

Streaming é como uma conversa ao vivo em vez de uma carta: <mark>você recebe as palavras conforme são ditas, sem esperar o texto inteiro ficar pronto</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do streaming: a requisição pede stream; o primeiro pedaço chega cedo, e esse é o TTFT; os pedaços de texto chegam em eventos; o tempo total e o custo não mudam, só a espera percebida."><defs><marker id="seta-streaming" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pedido</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">stream: true</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-streaming)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">1º pedaço</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">TTFT</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-streaming)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">o que o usuário</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">sente</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pedaços</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">eventos delta</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-streaming)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Fim</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">message_stop</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-streaming)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Total</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">igual, mesmo custo</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="657.6" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">mede em</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">percentis</text></svg></figure>

## Por que isso importa

Um modelo escreve um **token** por vez (um pedaço de texto, parecido com uma sílaba; veja [Tokens](../01-fundamentos/01-tokens.md)). Uma resposta de 600 tokens pode levar vários segundos. Se a tela só atualiza no final, o usuário vê um botão girando e pensa que travou.

Com streaming, o primeiro texto aparece assim que o modelo o produz, e a pessoa começa a ler enquanto o resto é escrito. É a sensação que você tem no ChatGPT ou no Claude no navegador.

Um aviso importante: <mark>streaming **não deixa a resposta mais rápida nem mais barata**</mark>. O tempo total e o custo são praticamente os mesmos. O que melhora é a latência *percebida*. A métrica que muda é o **TTFT** (time to first token, "tempo até o primeiro token"): quanto tempo passa entre apertar enviar e ver a primeira palavra.

Uma analogia: pedir uma pizza e esperar 30 minutos sem notícia é diferente de acompanhar "massa aberta, forno, saiu". <mark>A pizza chega na mesma hora, mas a espera é muito mais suportável.</mark>

## Como funciona

### A ideia: uma conexão que fica aberta

Normalmente, uma requisição HTTP funciona assim: você pergunta, espera, recebe tudo de uma vez. No streaming, o servidor mantém a conexão aberta e vai mandando mensagens pequenas conforme tem novidade. O formato usado se chama **SSE** (server-sent events, "eventos enviados pelo servidor"). Ele é texto puro: cada mensagem é um bloco de linhas `campo: valor` terminado por uma linha em branco, e os campos mais usados são `event:` (o nome do evento) e `data:` (o conteúdo). O formato exato está em "Para ir além".

Na API da Anthropic, basta ligar `"stream": true`, e o SDK (a biblioteca oficial) cuida dos detalhes.

### Passo a passo: o que chega, e em que ordem

Segundo a documentação, uma resposta em streaming é uma sequência de eventos nesta ordem:

1. **`message_start`:** a mensagem começou, ainda com `content` vazio.
2. **Para cada bloco de conteúdo** (um texto, um raciocínio, uma chamada de ferramenta): um `content_block_start`, vários `content_block_delta` (cada um com um pedacinho novo) e um `content_block_stop`. Cada bloco tem um `index`, que é a posição dele na lista `content` da mensagem final.
3. **Um ou mais `message_delta`:** mudanças gerais da mensagem, como o `stop_reason`. Os contadores de `usage` aqui são **cumulativos**, não incrementais.
4. **`message_stop`:** acabou.

No meio, podem aparecer eventos `ping` (só para manter a conexão viva).

Veja o exemplo da própria documentação, com a pergunta "Hello" (resumido):

```
event: message_start
data: {"type": "message_start", "message": {"id": "msg_...", "type": "message", "role": "assistant", "content": [], "model": "claude-opus-5-5", "stop_reason": null, ..., "usage": {"input_tokens": 25, "output_tokens": 1}}}

event: content_block_start
data: {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}}

event: content_block_delta
data: {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "Hello"}}

event: content_block_delta
data: {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "!"}}

event: content_block_stop
data: {"type": "content_block_stop", "index": 0}

event: message_delta
data: {"type": "message_delta", "delta": {"stop_reason": "end_turn", "stop_sequence":null}, "usage": {"output_tokens": 15}}

event: message_stop
data: {"type": "message_stop"}
```

Repare no `stop_reason: "end_turn"` chegando só no `message_delta`: enquanto o texto corre, você ainda não sabe por que ele vai parar. E repare que cada `text_delta` traz só um pedaço (`"Hello"`, depois `"!"`). Quem quer o texto completo precisa juntar os pedaços, e é isso que o SDK faz por você.

![Linha do tempo vertical dos eventos SSE enviados pelo servidor: message_start, content_block_start (index 0), content_block_delta "Hello", content_block_delta "!", content_block_stop, message_delta (end_turn, 15 tokens) e message_stop. Ao lado, a tela do usuário: vazia nos dois primeiros eventos, "Hello" quando chega o primeiro delta, "Hello!" no segundo, e assim até o fim.](./img/sequencia-de-eventos-sse.png)

### Os tipos de pedaço (delta)

Cada `content_block_delta` tem um tipo de `delta` que depende do bloco:

- **`text_delta`:** um pedaço de texto da resposta.
- **`thinking_delta`:** um pedaço do raciocínio interno do modelo (quando o raciocínio está ligado).
- **`input_json_delta`:** os argumentos de uma ferramenta que o modelo quer chamar. Eles chegam como **JSON incompleto** (por exemplo, `{"location": "San Fra`), e só viram um objeto válido no fim do bloco. Você acumula os pedaços e só interpreta o JSON ao receber o `content_block_stop`.

Por que isso importa? Se você mostra "buscando documentos..." ao ver o início de um bloco de ferramenta, ganha uma interface viva. <mark>Se você tenta executar a ferramenta antes do `content_block_stop`, vai executá-la com argumentos pela metade.</mark>

### Mas e o TTFT? De onde vem o tempo antes do primeiro token?

Mesmo com streaming, existe uma espera inicial. Antes de escrever a primeira palavra, o servidor precisa receber a sua requisição, esperar a vez, ler o prompt inteiro e (se houver) raciocinar. Por isso o TTFT cresce com o tamanho do prompt, e [Prompt caching](04-prompt-caching.md) ajuda a reduzi-lo em prompts longos.

Uma pegadinha com modelos que raciocinam: o primeiro *evento* pode chegar cedo (um `thinking_delta`), mas o primeiro *texto* para o usuário só aparece depois que o raciocínio termina. A documentação de esforço diz que, nesses modelos, o raciocínio conta no `max_tokens` e que o esforço controla quanto o modelo pensa [2]. Se a sua tela só mostra texto, meça o TTFT até o primeiro `text_delta`, e considere mostrar um indicador "pensando..." quando chegarem `thinking_delta`.

![Linha do tempo horizontal do clique em enviar até o fim da resposta, de 0 a 2,9 segundos. Com streaming: de 0 a 0,86 s a fase de espera (rede, fila e leitura do prompt), marcada como TTFT de 0,86 s, e de 0,86 a 2,9 s a fase de escrita, com 9 pedaços de texto aparecendo; total de 2,9 s. Sem streaming: a tela fica vazia durante 2,9 s e o texto inteiro aparece de uma vez no fim. Valores do experimento local, ilustrativos.](./img/ttft-linha-do-tempo.png)

### Quando streaming ajuda mais

- **Chats e telas de leitura:** o ganho de percepção é óbvio.
- **Respostas longas:** com `max_tokens` muito alto, o SDK exige streaming para evitar que a conexão estoure o tempo limite. Nesse caso, dá para usar streaming por dentro e receber só a mensagem final (`get_final_message()` em Python).
- **Agentes:** você pode mostrar "buscando documentos..." assim que a ferramenta começa a ser chamada.

### Como medir

Em produção, guarde dois tempos por requisição: o TTFT (do envio até o primeiro texto) e o tempo total (até `message_stop`). Um TTFT alto sugere prompt grande demais, raciocínio longo ou fila no provedor. Tempo total alto com TTFT bom sugere resposta longa demais: peça respostas mais curtas no prompt. Meça em percentis (p50, p95), porque a média esconde as requisições lentas, que são justo as que o usuário lembra (veja [Observabilidade](../07-producao/01-observabilidade.md)).

### E se a conexão cair no meio?

Streaming tem um modo de falha novo: <mark>o HTTP já respondeu "200 ok" e a resposta ainda pode quebrar depois</mark>. A API pode mandar um evento `error` no meio do fluxo, por exemplo quando está sobrecarregada. Com o SDK, você não recebe o evento: o SDK encerra o stream e o seu código recebe uma exceção, que você precisa tratar.

Para retomar, guarde o que já chegou, monte uma nova requisição pedindo a continuação e siga em streaming. Blocos de ferramenta e de raciocínio não podem ser recuperados pela metade: retome a partir do último bloco de texto. A documentação detalha o formato dessa requisição [1].

## Na prática

### Sem código

Abra o chat do Claude (claude.ai ou o app) e faça duas perguntas. Primeiro, uma que gere uma resposta longa, como "Explique em cinco parágrafos como funciona um motor de carro". Observe: o texto começa a aparecer quase de imediato e vai crescendo, em vez de surgir pronto. Isso é streaming. Depois, peça algo curto, como "Responda só sim ou não: o céu é azul?". Compare quanto tempo leva até a primeira palavra nos dois casos: costuma ser parecido, enquanto o tempo até o fim muda bastante. Em qualquer aplicativo de chat que você usa, repare também se existe um botão "parar": ele é o cancelamento que a seção de decisões descreve.

### Com código

O código abaixo pede uma explicação em streaming, imprime cada pedaço assim que chega e mostra no final o TTFT e o tempo total. Com chave de API, você verá o texto "digitando" no terminal.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
import time
import anthropic

client = anthropic.Anthropic()

inicio = time.perf_counter()   # marca o momento do envio
ttft = None                    # ainda não chegou nada

with client.messages.stream(
    model="claude-sonnet-5-5",
    max_tokens=4096,           # folga: raciocínio e texto dividem esse limite
    messages=[{"role": "user", "content": "Explique prompt caching em 3 parágrafos."}],
) as stream:
    for texto in stream.text_stream:          # cada pedaço de texto, assim que chega
        if ttft is None:
            ttft = time.perf_counter() - inicio   # tempo até o primeiro pedaço
        print(texto, end="", flush=True)          # imprime sem pular linha
    mensagem = stream.get_final_message()     # a mensagem completa, no fim

total = time.perf_counter() - inicio
print(f"\nTTFT: {ttft:.2f}s | total: {total:.2f}s")
print("tokens:", mensagem.usage.input_tokens, "->", mensagem.usage.output_tokens)
```

Esse padrão (`client.messages.stream(...)`, `stream.text_stream` e `get_final_message()`) é o da documentação oficial. `get_final_message()` junta todos os pedaços no mesmo objeto que uma chamada normal devolveria, então você ainda lê o `usage` para calcular o custo [1].

### O mesmo código contra um servidor de mentira

Para ver o mecanismo sem chave de API, o **mesmo código** (SDK oficial `anthropic` 2.14.0, em Python 3.14) roda contra um servidor local que imita o SSE da API. Ele envia a sequência de eventos da documentação, com tempos programados: 0,6 s de espera antes do primeiro evento e 0,25 s entre pedaços. **Não é a API real**: os números de tempo são os programados (o TTFT medido, 0,86 s, inclui a conexão e o SDK) e servem só para mostrar o mecanismo. A saída:

```
[0.86s] 'Prompt '
[1.12s] 'caching '
[1.37s] 'guarda '
[1.63s] 'o '
[1.88s] 'começo '
[2.13s] 'do '
[2.39s] 'prompt '
[2.64s] 'já '
[2.90s] 'processado.'
TTFT: 0.86s | total: 2.90s
texto final: Prompt caching guarda o começo do prompt já processado.
stop_reason: end_turn | tokens: 25 -> 15
```

Sem streaming, o usuário veria a tela vazia por 2,90 s e depois a frase inteira. <mark>Com streaming, a primeira palavra aparece em 0,86 s. O tempo total é o mesmo.</mark>

Para ver os eventos crus, basta percorrer o próprio `stream` em vez de `text_stream`. Nessa execução, o SDK entregou:

```
message_start  content_block_start  content_block_delta  text  content_block_delta  text  ...  content_block_stop  message_delta  message_stop
```

(O `text` entre os deltas é um evento de conveniência que o SDK acrescenta; o `ping` é tratado internamente e não apareceu na lista.)

### No front-end

O AI SDK da Vercel é um kit em TypeScript para criar apps com IA em React, Next.js, Vue, Svelte e Node, com uma API única para vários provedores e ganchos prontos para interfaces de chat. No servidor, `streamText` (do pacote `ai`) chama o modelo e devolve o resultado imediatamente, sem `await`; você lê o texto aos poucos em `textStream` ou devolve uma resposta HTTP de streaming com `toUIMessageStreamResponse()`, que casa com o gancho `useChat` do lado da tela [3]. Ele aceita um `abortSignal` para cancelar a chamada. Um exemplo no estilo da documentação:

> ⚠ Precisa de chave de API (ou de acesso a um gateway de modelos). Código conferido com a documentação oficial, mas não executado.

```ts
import { streamText } from 'ai';

const controller = new AbortController();

const result = streamText({
  model: 'anthropic/claude-sonnet-5.5',   // string do gateway; confirme o formato na doc da sua versão
  prompt: 'Descreva um festival fictício.',
  abortSignal: controller.signal,         // controller.abort() cancela a geração
});

for await (const pedaco of result.textStream) {
  process.stdout.write(pedaco);
}
```

Os nomes e as opções mudam entre versões, então confira a documentação da versão que você instalar [5][7].

## Decisões e trade-offs

- **Use streaming** sempre que uma pessoa espera a resposta na tela.
- **Dispense** <mark>quando só código lê a resposta no final (extração, classificação): não há ganho</mark>. Se precisar de streaming só por causa do tempo limite, use `get_final_message`.
- **Proxies e CDNs** que seguram a resposta num buffer anulam o efeito: o usuário continua vendo tudo de uma vez. Desligue o buffer nessa rota. Um sinal clássico é o stream "chegar de uma vez só" em produção, mas fluir bem no seu computador.
- **Ferramentas:** como o JSON dos argumentos chega em pedaços, só execute a ferramenta depois do `content_block_stop`.
- **Velocidade de escrita:** existe um modo rápido, a preço premium, que aumenta a velocidade depois do primeiro token e combina com streaming (detalhes em "Para ir além").
- **Cancelamento:** quando o usuário fecha a aba ou clica em "parar", encerre a requisição. <mark>Senão você continua pagando pela geração que ninguém lê</mark> (no AI SDK, use o `abortSignal`; no SDK Python, feche o stream; confira na documentação do SDK como cancelar).
- **Markdown pela metade:** durante o stream, um bloco de código ou uma lista ainda não fechou. Renderizar com cuidado (ou esperar fechar) evita a tela piscando.

## Erros comuns

- Medir só o tempo total e concluir que streaming "não ajudou". Meça o TTFT.
- Ignorar o evento `error` no meio do stream: a resposta pode vir cortada mesmo com o HTTP já tendo dito "ok".
- Fixar `max_tokens` baixo em modelos com raciocínio: o raciocínio consome o limite e a resposta pode vir curta ou vazia [2].
- Medir o TTFT pelo primeiro evento de qualquer tipo, em vez do primeiro texto visível.

## Resumo para fixar

- Streaming entrega a resposta em pedaços por SSE: o tempo total e o custo não mudam, mas a espera até a primeira palavra (TTFT) cai.
- A sequência é `message_start`, blocos de conteúdo com vários pedaços (`content_block_delta`), `message_delta` e `message_stop`. Os pedaços têm tipos: texto, raciocínio e argumentos de ferramenta (JSON incompleto, só interprete no fim do bloco).
- Meça TTFT e tempo total, em percentis. Com raciocínio ligado, meça até o primeiro texto.
- Trate o evento `error`, cancele quando o usuário sair e desligue o buffer de proxies.
- Para respostas muito longas, o SDK exige streaming; `get_final_message()` entrega o objeto completo.

## Para ir além

- **Formato do SSE:** a resposta HTTP tem o tipo `text/event-stream`, e uma linha que começa com dois-pontos é só um comentário, útil para manter a conexão viva [4].
- **`signature_delta`:** pouco antes do `content_block_stop` de um bloco de raciocínio, chega esse evento, usado para verificar a integridade do bloco [1].
- **Pausas no JSON de ferramenta:** por padrão, a API espera cada chave e valor ficarem completos antes de mandar, então pode haver pausas entre eventos quando o modelo escreve um valor longo [1].
- **Erro no meio do fluxo:** `overloaded_error` aparece em períodos de uso alto e equivale ao HTTP 529 de uma chamada normal. Para Claude 4.6 e posteriores, ao retomar, em vez de pôr o texto parcial numa mensagem do assistente, mande uma mensagem do usuário com o trecho parcial e a instrução de continuar [1].
- **Limite de conexões SSE no navegador:** com HTTP/1.1, são 6 conexões abertas por navegador e por domínio, compartilhadas entre abas; com HTTP/2, o número é negociado e o padrão é 100 [4].
- **Fast mode:** até 2,5 vezes mais tokens por segundo, a preço premium, em modelos selecionados (em nov/2026, inclui Opus 5.5 e Fable 5.2) [6]. A doc de esforço também recomenda streaming para agentes de código com `max_tokens` de 128.000 no Sonnet 5.5 [2].

## Como estudar

1. Leia a página de streaming [1] até a lista de eventos e o exemplo de requisição com ferramenta.
2. Exercício pequeno (precisa de chave): rode o código acima com `claude-haiku-5-5` e com `claude-sonnet-5-5`, 10 vezes cada, e compare TTFT e tempo total. Resultado esperado: o TTFT muda pouco com o tamanho da resposta, enquanto o tempo total cresce com ela.
3. Sem chave: copie o servidor-de-mentira da seção "Na prática" (um `http.server` que escreve os eventos de `text/event-stream`), mude o atraso entre pedaços e observe o SDK lendo o stream. Depois ligue `stream=True` no `create` e imprima os eventos crus, de `message_start` até `message_stop`.

## Vídeos para estudar

- **"Server-Sent Events: como funciona o streaming de LLM"**, canal JohnnyDev, cerca de 5 minutos, em português. Explica o SSE por trás do streaming de LLMs; bom primeiro contato antes de ler a documentação. https://www.youtube.com/watch?v=nT47xyKkrIQ
- **"Streaming LLM Responses with FastAPI"**, canal Irtiza Hafiz, cerca de 10 minutos e 38 segundos, em inglês. Mostra como servir respostas de LLM em streaming com FastAPI (Python); serve para quem vai construir o lado do servidor. https://www.youtube.com/watch?v=xTTtqwGWemw
- **"Vercel AI SDK in React (Beginner Tutorial)"**, canal Cosden Solutions, cerca de 20 minutos, em inglês. Tutorial introdutório do AI SDK da Vercel em React, para o lado do navegador. https://www.youtube.com/watch?v=y4IMq43KvRw

## Conecta com

- [Escolha de modelo](01-escolha-de-modelo.md): modelo menor e esforço menor também reduzem o TTFT.
- [Prompt caching](04-prompt-caching.md): reduz o TTFT em prompts longos.
- [Tool use](../03-agentes/01-tool-use.md): os argumentos de ferramenta chegam como JSON em pedaços.
- [Observabilidade](../07-producao/01-observabilidade.md): onde registrar TTFT e tempo total.
- [Retries e fallbacks](../07-producao/02-retries-e-fallbacks.md): o que fazer quando o stream quebra no meio.

## Fontes

1. Anthropic, "Streaming messages" (Claude Docs) (roadmap). https://platform.claude.com/docs/en/build-with-claude/streaming
2. Anthropic, "Effort" (Claude Docs). https://platform.claude.com/docs/en/build-with-claude/effort
3. Vercel, "AI SDK, Introduction" (roadmap). https://ai-sdk.dev/docs/introduction
4. MDN Web Docs, "Using server-sent events". https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events
5. Vercel, "AI SDK Core: streamText". https://ai-sdk.dev/docs/reference/ai-sdk-core/stream-text
6. Anthropic, "Pricing" (Claude Docs), seção Fast mode, em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
7. Vercel, "AI SDK UI: useChat". https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat
