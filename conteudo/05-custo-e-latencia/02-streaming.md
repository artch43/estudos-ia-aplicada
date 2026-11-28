---
titulo: Streaming
etapa: 05 · Custo e latência
ordem: 2
resumo: Mostrar a resposta aos poucos, conforme o modelo escreve, faz o usuário começar a ler em menos de um segundo em vez de olhar para uma tela parada.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

Streaming é como uma conversa ao vivo em vez de uma carta: você recebe as palavras conforme são ditas, sem esperar o texto inteiro ficar pronto.

## Por que isso importa

Um modelo escreve uma palavra (ou pedaço de palavra, o **token**) por vez. Uma resposta de 600 tokens pode levar vários segundos. Se a tela só atualiza no final, o usuário vê um botão girando e pensa que travou.

Com streaming, o primeiro texto aparece em geral em menos de um segundo, e a pessoa começa a ler enquanto o resto é escrito. É a mesma sensação do ChatGPT ou do Claude no navegador.

Um aviso importante: streaming **não deixa a resposta mais rápida nem mais barata**. O tempo total e o custo são praticamente iguais. O que melhora é a latência *percebida*. A métrica que muda é o **TTFT** (time to first token): o tempo até chegar o primeiro token.

## Como funciona

### A ideia: uma conexão que fica aberta

Normalmente, uma requisição HTTP funciona assim: você pergunta, espera, recebe tudo de uma vez. No streaming, o servidor mantém a conexão aberta e vai mandando mensagens pequenas conforme tem novidade. Esse formato se chama **SSE** (server-sent events, "eventos enviados pelo servidor"). Na API da Anthropic, basta ligar `"stream": true`, e o SDK (a biblioteca oficial) cuida dos detalhes [1].

### A sequência de eventos

Segundo a documentação [1], uma resposta em streaming chega nesta ordem:

1. `message_start`: a mensagem começou, ainda vazia.
2. Para cada bloco de conteúdo (um texto, por exemplo): `content_block_start`, vários `content_block_delta` (cada um com um pedacinho novo) e `content_block_stop`.
3. Um ou mais `message_delta`, com mudanças gerais da mensagem. Os contadores de `usage` aqui são cumulativos.
4. `message_stop`: acabou.

No meio, podem aparecer eventos `ping` (só para manter a conexão viva) e até um evento `error`, por exemplo `overloaded_error` quando o serviço está sobrecarregado [1].

Os pedaços (`delta`) têm tipos: `text_delta` para texto, `thinking_delta` para o raciocínio interno e `input_json_delta` para os argumentos de uma ferramenta, que chegam como JSON incompleto e só ficam válidos no fim [1].

### Quando streaming ajuda mais

- **Chats e telas de leitura:** o ganho de percepção é óbvio.
- **Respostas longas:** quando `max_tokens` é muito alto, o SDK exige streaming para evitar que a conexão estoure o tempo limite [1]. A doc de esforço recomenda streaming para agentes de código com `max_tokens` de 128.000 no Sonnet 5.5 [2].
- **Agentes:** você pode mostrar "buscando documentos..." assim que a ferramenta começa a ser chamada.

### Como medir

Em produção, guarde dois tempos por requisição: o TTFT (do envio até o primeiro texto) e o tempo total (até `message_stop`). Um TTFT alto sugere prompt grande demais ou fila no provedor. Tempo total alto com TTFT bom sugere resposta longa demais. Prompt caching ajuda no primeiro caso; pedir respostas mais curtas ajuda no segundo.

## Na prática

O código abaixo pede uma explicação em streaming, imprime o texto conforme chega e mostra no final o TTFT e o tempo total. Você verá o texto "digitando" no terminal.

```python
import time
import anthropic

client = anthropic.Anthropic()

inicio = time.perf_counter()   # marca o momento do envio
ttft = None                    # ainda não chegou nada

with client.messages.stream(
    model="claude-sonnet-5-5",
    max_tokens=1024,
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

O `get_final_message()` junta todos os pedaços no mesmo objeto que uma chamada normal devolveria, então você ainda consegue ler o `usage` para calcular o custo [1].

No front-end, o AI SDK da Vercel é um kit em TypeScript para criar apps com IA em React, Next.js, Vue, Svelte e Node, com uma API única para vários provedores e ganchos prontos para interfaces de chat [3]. Ele leva o stream até o componente na tela. Duas peças principais: no servidor, `streamText` (do pacote `ai`) chama o modelo e devolve o texto aos poucos, por exemplo em `textStream` ou como resposta HTTP com `toUIMessageStreamResponse()`; na tela, o gancho `useChat` (em React, do pacote `@ai-sdk/react`) devolve `messages`, `sendMessage` e `status` [5][6]. Os nomes e as opções mudam entre versões, então confira a documentação da versão que você instalar.

## Decisões e trade-offs

- **Use streaming** sempre que uma pessoa espera a resposta na tela.
- **Dispense** quando só código lê a resposta no final (extração, classificação): não há ganho. Se precisar de streaming só por causa do tempo limite, use `get_final_message`.
- **Proxies e CDNs** que seguram a resposta num buffer anulam o efeito. Desligue o buffer nessa rota.
- **Ferramentas:** como o JSON dos argumentos chega em pedaços, só execute a ferramenta depois do `content_block_stop`.
- **Velocidade de escrita:** o fast mode entrega até 2,5 vezes mais tokens por segundo, a preço premium, em modelos selecionados [4]. Combina com streaming.

## Erros comuns

- Medir só o tempo total e concluir que streaming "não ajudou". Meça o TTFT.
- Tentar ler o JSON de uma ferramenta antes de ele estar completo.
- Ignorar o evento `error` no meio do stream: a resposta pode vir cortada mesmo com o HTTP já tendo dito "ok".
- Não cancelar quando o usuário fecha a aba: o modelo continua gerando, e você continua pagando.
- Mostrar Markdown pela metade sem cuidado: blocos de código e listas aparecem quebrados até fechar.

## Como estudar

1. Leia a página de streaming [1] até a lista de eventos.
2. Exercício: rode o código acima com `claude-haiku-5-5` e com `claude-sonnet-5-5`, 10 vezes cada, e compare TTFT e tempo total. Depois ligue `stream=True` direto no `create` e imprima os eventos crus, de `message_start` até `message_stop`.

## Conecta com

- [Escolha de modelo](01-escolha-de-modelo.md)
- [Prompt caching](04-prompt-caching.md), que reduz o TTFT em prompts longos
- [Tool use](../03-agentes/01-tool-use.md)
- [Observabilidade](../07-producao/01-observabilidade.md)

## Fontes

1. Anthropic, "Streaming messages" (Claude Docs) (roadmap). https://platform.claude.com/docs/en/build-with-claude/streaming
2. Anthropic, "Effort" (Claude Docs). https://platform.claude.com/docs/en/build-with-claude/effort
3. Vercel, "AI SDK, Introduction" (roadmap). https://ai-sdk.dev/docs/introduction
4. Anthropic, "Pricing" (Claude Docs), seção Fast mode, em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
5. Vercel, "AI SDK Core: streamText". https://ai-sdk.dev/docs/reference/ai-sdk-core/stream-text
6. Vercel, "AI SDK UI: useChat". https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat
