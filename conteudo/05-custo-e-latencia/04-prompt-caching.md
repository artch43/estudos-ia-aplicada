---
titulo: Prompt caching
etapa: 05 · Custo e latência
ordem: 4
resumo: Guardar o começo repetido do prompt (instruções, ferramentas, documentos) para reaproveitá-lo corta o custo da entrada e o tempo até a primeira palavra da resposta.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/05-custo-e-latencia/prompt-caching.mp4
---

## Em um parágrafo

É como ler um manual de 50 páginas uma vez e deixar um marcador onde parou: <mark>nas próximas perguntas, você não relê tudo, só vai até o marcador</mark>. O modelo faz o mesmo com a parte repetida do seu prompt, e a API cobra bem menos por essa parte.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do prompt caching: a ordem é tools, system e messages; o cache guarda o prefixo até o ponto de corte; o que é fixo vai no começo e o que muda vai no fim; as próximas chamadas leem o prefixo por uma fração do preço."><defs><marker id="seta-prompt-caching" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Tools</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">fixo</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-prompt-caching)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">System</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">fixo</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-prompt-caching)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Corte</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">cache_control</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-prompt-caching)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">prefixo idêntico</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">até aqui</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Mensagens</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">o que muda</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-prompt-caching)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Leitura</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">fração do preço</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="657.6" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">confira</text><text x="720.0" y="138" text-anchor="end" font-size="12" fill="var(--gold)">cache_read no usage</text></svg></figure>

## Por que isso importa

**Prompt** é o texto que você envia ao modelo. Em um assistente de suporte, quase todo o prompt é igual em toda pergunta: as instruções, a lista de ferramentas e o manual do produto. Só a pergunta do cliente muda.

<mark>Sem cache, o modelo reprocessa esse bloco repetido toda vez, e você paga por ele toda vez.</mark> Veja a conta no Sonnet 5.5, com 8.000 tokens fixos (o manual), 200 tokens novos (a pergunta) e 300 tokens de resposta. Um **token** é um pedacinho de texto, parecido com uma sílaba, e o preço é por milhão deles (MTok). Em nov/2026, o Sonnet 5.5 custa US$ 2 por MTok de entrada e US$ 10 por MTok de saída [1]:

- **Sem cache:** 8.200 tokens de entrada = US$ 0,0164, mais US$ 0,003 de saída. Total: cerca de **US$ 0,0194** por pergunta.
- **Com cache (a partir da segunda pergunta):** 8.000 tokens lidos do cache a US$ 0,10 por MTok = US$ 0,0008, mais 200 tokens normais (US$ 0,0004), mais a saída (US$ 0,003). Total: cerca de **US$ 0,0042**.
- **Primeira pergunta (grava o cache):** gravar 8.000 tokens custa 8.000 x US$ 2,50 / 1.000.000 = US$ 0,02. Total: cerca de **US$ 0,0234**, um pouco mais que sem cache.

Em Python, a conta para 10 perguntas seguidas dá <mark>US$ 0,194 sem cache contra US$ 0,0612 com cache, cerca de 68% a menos</mark>.

Há um segundo ganho, a velocidade. Como o modelo não reprocessa os 8.000 tokens, o **TTFT** (time to first token, o tempo até a primeira palavra da resposta aparecer) também cai. Os números de latência do anúncio do recurso estão em "Para ir além".

## Como funciona

### A intuição: o modelo não precisa "reler" o que já leu

Quando você envia um prompt, o modelo primeiro **lê** tudo (essa fase se chama processamento da entrada) e só depois começa a escrever. Ler gera uma representação interna do texto, chamada de **KV cache** (key-value cache, "memória de chaves e valores"): um resumo numérico do que já foi lido, que o modelo consulta enquanto escreve. O prompt caching é a Anthropic guardar essa representação por alguns minutos, para a próxima requisição que começar igual retomar dali em vez de refazer a leitura. A documentação diz que essas representações e os hashes (impressões digitais) do conteúdo ficam apenas em memória, sem ir para o disco [3].

### Passo a passo, com o exemplo do assistente de suporte

Imagine o prompt do assistente, nesta ordem:

1. `tools`: duas ferramentas (buscar pedido, abrir ticket), 600 tokens.
2. `system`: instruções e manual do produto, 7.400 tokens.
3. `messages`: a pergunta do cliente, 200 tokens.

O cache funciona assim:

1. **Você marca o ponto de corte.** Coloca `cache_control` dizendo "guarde tudo até aqui". O prefixo guardado vai de `tools` até o fim do `system`, 8.000 tokens.
2. **A API calcula uma impressão digital** (um hash) desse prefixo inteiro, do primeiro ao último token.
3. **Primeira chamada: miss.** Não há entrada com essa impressão. O modelo processa tudo e grava o prefixo. Você paga a gravação.
4. **Segunda chamada: hit.** O prefixo é idêntico, a impressão bate, e o modelo retoma do cache. Só a pergunta nova (200 tokens) é processada de verdade.
5. **Cada leitura renova o prazo.** Enquanto houver chamadas dentro do prazo, o cache continua vivo.

O ponto central é o passo 2: <mark>o casamento exige que o prefixo seja **100% idêntico**, byte a byte, até o ponto de corte</mark>. Uma vírgula diferente produz outra impressão digital e o cache não vale.

![Duas chamadas lado a lado do assistente de suporte, cada uma com pilha na ordem tools (600 tokens), system (7.400) e messages (200), separadas por um ponto de corte. Na chamada 1, o prefixo de 8.000 tokens é gravado no cache (1,25x) e a pergunta "Como redefino minha senha?" é normal. Na chamada 2, o mesmo prefixo é lido do cache (0,05x) e só a nova pergunta, "Como cancelo o plano?", é processada.](./img/prefixo-cache-suporte.png)

### A ordem do prompt manda

O prefixo segue sempre a mesma ordem: primeiro `tools`, depois `system`, depois `messages`. Por isso, a regra de ouro é: <mark>**o que muda a cada chamada vai no fim; o que é fixo vai no começo.**</mark>

Veja o que acontece se você colocar a hora no começo do `system`. Veja uma simulação em Python (um simulador didático, sem API, que calcula a impressão digital do prefixo):

```
estavel            ['6a876bc5', '6a876bc5']
com data no começo ['04d0cbb2', '04d0cbb2']
data muda a cada chamada: ['c2b47bcc', 'a13baec7', '238af58e']
```

Com o prefixo estável, as duas chamadas têm a mesma impressão (`6a876bc5`) e o cache funciona. Com a data no começo, enquanto o minuto não muda, as impressões também batem; mas basta o minuto virar e cada chamada gera uma impressão nova: nunca há hit. A documentação dá o mesmo conselho: se um bloco muda a cada requisição (um timestamp, por exemplo), mova o ponto de corte para o último bloco estável antes dele [3].

### Duas formas de ligar

- **Automática:** um único campo `cache_control` no topo da requisição. O ponto de corte acompanha o último bloco que pode ser guardado conforme a conversa cresce. É o ponto de partida recomendado.
- **Manual (explícita):** `cache_control` em blocos específicos. Serve quando partes diferentes mudam em ritmos diferentes: por exemplo, instruções que quase nunca mudam e um contexto de RAG que muda todo dia ganham um ponto de corte cada.

Os pontos de corte são gratuitos: você só paga pelo que grava e lê [3]. Limites da forma manual e da automática estão em "Para ir além".

### Quanto custa (em nov/2026)

Os preços são multiplicadores sobre o preço normal de entrada:

| Operação | Multiplicador | Dura |
| :--- | :--- | :--- |
| Gravar, cache de 5 minutos | 1,25x | 5 minutos |
| Gravar, cache de 1 hora | 2x | 1 hora |
| Ler (hit) | 0,1x na maioria dos modelos | o mesmo da gravação |

A leitura é ainda mais barata em alguns modelos (0,05x no Opus 5.5 e no Sonnet 5.5, e 0,025x no Fable 5.2). Em dólares por milhão de tokens [1]:

| Modelo | Entrada | Gravar 5 min | Gravar 1 h | Ler |
| :--- | :--- | :--- | :--- | :--- |
| Fable 5.2 | $8 | $10 | $16 | $0,20 |
| Opus 5.5 | $4 | $5 | $8 | $0,20 |
| Sonnet 5.5 | $2 | $2,50 | $4 | $0,10 |
| Haiku 5.5 (prompts até 100 mil tokens) | $0,10 | $0,125 | $0,20 | $0,01 |

Quando compensa? Com o cache de 5 minutos, a gravação custa 0,25x a mais que o normal, e uma única leitura já devolve mais que isso. Com o de 1 hora (gravação 2x), a partir da segunda leitura.

### Por quanto tempo vale (TTL)

TTL (time to live) é o prazo de validade. O padrão é 5 minutos, e cada leitura renova o prazo sem custo extra. Para 1 hora, use `"ttl": "1h"`. O relógio é medido a partir do início da requisição: se uma resposta em streaming demora 4 minutos, sobra cerca de 1 minuto para a próxima chamada aproveitar. Não dá para limpar o cache manualmente; ele só expira [3].

### Tamanho mínimo

O prefixo precisa ter um tamanho mínimo para ser guardado: 512 tokens nos modelos desta página. Abaixo disso, a chamada funciona normalmente, só que sem cache e **sem aviso de erro** [3].

### Mas e se eu mudar uma coisinha no meio do prompt?

Muda a impressão digital daquele ponto em diante. A regra: mudar algo invalida o que está **naquele nível e nos seguintes** (a ordem é tools, system, messages). Segundo a documentação [3], trocar as **definições das ferramentas** invalida tudo (tools, system e messages). Mudar opções de busca na web, citações, escolha de ferramenta, imagens, raciocínio ou `effort` invalida o `system` ou só as `messages`, conforme o caso (a lista completa está em "Para ir além").

Na dúvida, trate qualquer mudança de configuração no meio de uma conversa como suspeita e confira `cache_read_input_tokens`.

### Conversas que crescem

Numa conversa de várias rodadas, o modo automático move o ponto de corte para o último bloco a cada turno. Em cada rodada, `input_tokens` fica pequeno (só a mensagem nova), `cache_creation_input_tokens` cobre as últimas mensagens e `cache_read_input_tokens` cobre a conversa até a rodada anterior. Agentes longos, que repetem milhares de tokens de histórico a cada passo, são o caso em que o cache mais rende.

![Três turnos de uma conversa em colunas. No turno 1, system e usuário 1 são gravados. No turno 2, system e usuário 1 são lidos do cache, e assistente 1 e usuário 2 são gravados. No turno 3, system, usuário 1, assistente 1 e usuário 2 são lidos, e assistente 2 e usuário 3 são gravados. O ponto de corte avança para o último bloco a cada turno. Legenda dos campos de usage: cache_read, cache_creation e input_tokens.](./img/cache-conversa-crescendo.png)

### E se várias chamadas chegarem ao mesmo tempo?

O cache só passa a existir quando a primeira resposta **começa** a ser gerada. Se você dispara 20 chamadas paralelas com o mesmo prefixo, todas podem ser "miss" e todas pagam a gravação. Envie a primeira e espere ela começar a responder antes de soltar as demais [3]. Existe também uma técnica de aquecimento (pre-warming), descrita em "Para ir além".

## Na prática

### Sem código

Abra o chat do Claude, cole um texto longo (por exemplo, um capítulo de um livro ou um manual) e faça uma primeira pergunta sobre ele. Depois, na mesma conversa, faça mais duas perguntas sobre o mesmo texto. Observe: você não precisa colar o texto de novo, e o assistente continua respondendo sobre ele. É o mesmo princípio do cache de prompt: a parte repetida fica de um lado, e só a pergunta nova muda. Agora, fora do chat, faça uma conta de papel: se o texto tem 8.000 tokens e você faz 10 perguntas, quantos tokens "repetidos" a API processaria sem cache? Compare com a tabela de preços desta página para ver quanto o cache pouparia. Nota: a interface do chat gerencia isso por conta própria; a economia de preço de que esta página fala vale para quem usa a API.

### Com código

O código abaixo faz duas perguntas seguidas sobre o mesmo manual e imprime quantos tokens foram gravados, lidos do cache e processados normalmente. Na primeira chamada você verá "escrito" maior que zero; na segunda, "lido" maior que zero.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado contra a API real.

```python
import anthropic

client = anthropic.Anthropic()  # lê a chave ANTHROPIC_API_KEY do ambiente

# Parte fixa: o manual (precisa de pelo menos 512 tokens para ser guardado)
SYSTEM = open("manual_do_produto.txt").read()

def perguntar(pergunta: str):
    r = client.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=500,
        cache_control={"type": "ephemeral"},   # liga o cache automático (5 min)
        # para 1 hora: {"type": "ephemeral", "ttl": "1h"}
        system=SYSTEM,                                    # parte fixa, no começo
        messages=[{"role": "user", "content": pergunta}], # parte variável, no fim
    )
    u = r.usage  # contadores de uso devolvidos pela API
    total = u.cache_read_input_tokens + u.cache_creation_input_tokens + u.input_tokens
    print(f"escrito={u.cache_creation_input_tokens} lido={u.cache_read_input_tokens} "
          f"normal={u.input_tokens} total={total}")
    return r

perguntar("Como redefino minha senha?")  # 1a vez: grava no cache
perguntar("Como cancelo o plano?")       # 2a vez (em até 5 min): lê do cache
```

**Teste com servidor falso.** Para checar a forma do código sem chave, dá para usar o SDK `anthropic` 2.14.0 apontado para um servidor falso (um `MockTransport`) que devolve um `usage` fabricado. Isso confirma que o SDK aceita `cache_control` no topo da requisição, que o corpo enviado é o esperado e que os campos de `usage` existem. A saída abaixo é desse teste, e os números de tokens são inventados pelo servidor falso, não medições reais:

```
escrito=8000 lido=0 normal=12
escrito=0 lido=8000 normal=12
corpo enviado: {'max_tokens': 500, 'messages': [{'role': 'user', 'content': 'Como redefino minha senha?'}], 'model': 'claude-sonnet-5-5', 'cache_control': {'type': 'ephemeral'}}
```

Se os campos de gravação e de leitura vierem os dois em zero, o prompt não foi guardado. <mark>Em produção, acompanhe a proporção de leitura: é a métrica que diz se o cache funciona.</mark>

## Decisões e trade-offs

- **Vale muito** com prefixo grande e estável e várias chamadas dentro do prazo: chatbots com instruções longas, RAG sobre um documento fixo, agentes com muitas ferramentas, conversas longas. A própria Anthropic lista esses casos no anúncio, e o time do Claude Code diz que constrói todo o seu ambiente em torno do prompt caching [6].
- **Não vale** com prompts abaixo do mínimo ou <mark>com prefixo diferente a cada chamada: você paga a gravação (1,25x) e nunca lê</mark>.
- **5 minutos ou 1 hora?** <mark>Com tráfego contínuo, o de 5 minutos se mantém vivo sozinho, porque cada leitura renova o prazo</mark>. Com tráfego esparso, ou tarefas demoradas, o de 1 hora custa mais para gravar (2x), mas evita regravar.
- **Um ponto de corte ou vários?** Na maioria dos casos, um ponto no fim do conteúdo estável basta. Use vários quando partes diferentes mudam em ritmos diferentes, ou quando a conversa cresce muito entre requisições.
- **Limites de taxa:** os tokens lidos do cache **não contam** no limite de tokens de entrada por minuto; só contam os não cacheados e os gravados. Ou seja, o cache também aumenta sua vazão (veja o exemplo em "Para ir além").
- **Com batch:** os descontos se somam [1]. Como o lote é processado de forma assíncrona e em qualquer ordem, os acertos de cache acontecem "na medida do possível". Detalhes em [Batch](05-batch.md).
- **Com limpeza de contexto:** podar histórico no meio da conversa muda o prefixo e quebra o cache. Se for podar, faça em saltos grandes e raros, não a cada turno.

## Erros comuns

- Reordenar ferramentas ou mudar a descrição de uma delas a cada versão ou por usuário: mudar as definições invalida o cache inteiro.
- Colocar o ponto de corte num bloco que muda sempre (como a pergunta do usuário): a cada chamada você grava uma entrada nova e nunca lê [3].
- Não acompanhar `cache_read_input_tokens`. Sem essa métrica, você não sabe se está economizando.

## Resumo para fixar

- O cache guarda o **prefixo** do prompt (tools, depois system, depois messages) e só vale se ele for idêntico até o ponto de corte.
- Regra de ouro: o que é fixo vai no começo, o que muda vai no fim.
- Gravar custa mais (1,25x para 5 minutos, 2x para 1 hora); ler custa muito menos. Compensa já na primeira releitura.
- Cada leitura renova o prazo, e abaixo do tamanho mínimo não há cache, sem aviso.
- Confira sempre `cache_creation_input_tokens` e `cache_read_input_tokens` no `usage`.

## Para ir além

- **Números do anúncio do recurso:** para um prompt de 100.000 tokens (um livro inteiro), a Anthropic mediu uma queda de 11,5 s para 2,4 s no TTFT e de 90% no custo. São números do lançamento, com modelos antigos [2].
- **Origem da ideia:** reaproveitar o KV cache é estudado em sistemas de servidores de LLM, como o vLLM, e no artigo do PagedAttention [5].
- **Pontos de corte e plataformas:** a forma manual aceita até 4 pontos por requisição (a automática usa um deles). A forma automática não está disponível no Amazon Bedrock (`bedrock-runtime`), que devolve erro 400 [3].
- **Tamanho mínimo em outros modelos:** além de 512 tokens, alguns modelos pedem 1.024, 2.048 ou 4.096 [3].
- **Prazos misturados:** se misturar prazos na mesma requisição, os de 1 hora vêm antes dos de 5 minutos [3].
- **O que invalida o quê:** mudar `tool_choice` ou adicionar e remover imagens invalida só as `messages`. Ligar ou desligar busca na web ou citações invalida `system` e `messages`, mas não `tools`. Mudar a configuração de raciocínio (thinking) ou o `effort` invalida as `messages`; se também atinge os níveis acima depende do modelo [3].
- **Janela de busca:** a cada requisição, o sistema olha até 20 posições para trás à procura de uma entrada gravada. Numa conversa que cresce 20 blocos ou mais entre requisições, a entrada fica fora da janela, e se usam pontos de corte extras [3].
- **Aquecimento (pre-warming):** `max_tokens: 0` grava o cache sem gerar texto. Não funciona com streaming, thinking, saída estruturada nem dentro de lotes [3][4].
- **Exemplo de vazão:** com 80% de leitura de cache, um limite de 2 milhões de tokens de entrada por minuto processa na prática 10 milhões [7]. Em batch, a doc cita taxas típicas de acerto de cache de 30% a 98% [4].

## Como estudar

1. Leia a página de prompt caching [3]. É longa; foque em preços, TTL, prefixo e invalidação. Depois veja um dos vídeos abaixo.
2. Exercício: pegue um manual de pelo menos 2.000 tokens, rode o código acima 10 vezes seguidas e de novo depois de 6 minutos de pausa. Anote gravação e leitura de cada chamada e calcule o custo com os multiplicadores da tabela. Resultado esperado: gravação grande na 1a chamada, leitura grande da 2a à 10a, e nova gravação depois da pausa de 6 minutos. Depois coloque a data e a hora no início do `system` e veja `cache_read_input_tokens` ficar em zero.

## Vídeos para estudar

- **"Prompt Caching: O que é e como usar direito"**, canal Ronnald Hawk | Engenharia de IA, cerca de 12 minutos, em português. Introdução ao que é prompt caching e como usá-lo corretamente, para quem quer começar em português. https://www.youtube.com/watch?v=65oPW7pf0VE
- **"What is Prompt Caching? Optimize LLM Latency with AI Transformers"**, canal IBM Technology, cerca de 9 minutos, em inglês. Explica o prompt caching como forma de reduzir a latência de LLMs. Serve para entender a ideia geral, independente de provedor. https://www.youtube.com/watch?v=u57EnkQaUTY
- **"How and When to Use Anthropic's Prompt Caching Feature (with code examples)"**, canal Mark Kashef, cerca de 27 minutos, em inglês. Mostra quando e como usar o recurso da Anthropic, com exemplos de código. Serve para quem já entendeu a ideia e quer ver o código. https://www.youtube.com/watch?v=_0uiiJfsBPI

## Conecta com

- [Tokens](../01-fundamentos/01-tokens.md): a unidade em que tudo aqui é medido e cobrado.
- [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md): o limite de texto que o prefixo e a conversa dividem.
- [Batch](05-batch.md): o outro desconto, que se soma ao do cache.
- [Context engineering](03-context-engineering.md): decide o que entra no prompt e em que ordem.
- [Streaming](02-streaming.md): o TTFT que o cache reduz é o que o usuário vê chegar primeiro.
- [Escolha de modelo](01-escolha-de-modelo.md): o preço base sobre o qual os multiplicadores incidem.
- [Observabilidade](../07-producao/01-observabilidade.md): para acompanhar a taxa de leitura do cache.

## Fontes

1. Anthropic, "Pricing" (Claude Docs), em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
2. Anthropic, "Prompt caching with Claude" (anúncio e números de latência e custo). https://claude.com/blog/prompt-caching
3. Anthropic, "Prompt caching" (Claude Docs) (roadmap), em nov/2026. https://platform.claude.com/docs/en/build-with-claude/prompt-caching
4. Anthropic, "Batch processing" (Claude Docs), seção "Using prompt caching with Message Batches". https://platform.claude.com/docs/en/build-with-claude/batch-processing
5. Kwon et al., "Efficient Memory Management for Large Language Model Serving with PagedAttention" (2023), sobre o KV cache e seu compartilhamento. https://arxiv.org/abs/2309.06180
6. Simon Willison, citação de Thariq Shihipar sobre o Claude Code ser construído em torno do prompt caching (20/02/2026). https://simonwillison.net/2026/feb/20/thariq-shihipar/
7. Anthropic, "Rate limits" (Claude Docs), seção "Cache-aware ITPM", em nov/2026. https://platform.claude.com/docs/en/api/rate-limits
