---
titulo: Retries e fallbacks
etapa: 07 · Produção
ordem: 2
resumo: "Como lidar com falhas do provedor de LLM: tentar de novo com paciência o que é passageiro, trocar de modelo quando insistir não adianta e nunca repetir o que não deve ser repetido."
tempo_leitura: 15 min
atualizado_em: 2026-11-29
video: videos/07-producao/retries-e-fallbacks.mp4
---

## Em um parágrafo

Retry é ligar de novo quando a linha cai; fallback é ligar para outro número quando o primeiro continua fora do ar. <mark>Os dois juntos mantêm seu produto respondendo, desde que cada um seja usado no momento certo</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa de retries e fallbacks: a chamada falha; você classifica o erro; o passageiro é repetido com backoff e jitter; o que é culpa sua não se repete; se o provedor caiu, entra o modelo reserva."><defs><marker id="seta-retries-e-fallbacks" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Chamada</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">falhou</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-retries-e-fallbacks)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Classificar</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">o erro</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-retries-e-fallbacks)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">4xx seu:</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">não repita</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Retry</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">backoff + jitter</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-retries-e-fallbacks)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Fallback</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">outro modelo</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-retries-e-fallbacks)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">provedor fora</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">do ar</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Trace</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">quem respondeu</text></svg></figure>

## Por que isso importa

Todo provedor de IA fica lento, devolve erro ou sobrecarrega de vez em quando. Se o seu código trata isso como falha fatal, o usuário vê "erro inesperado" justamente nos horários de mais movimento.

Mas insistir demais também faz mal. Pense numa loja com fila enorme: se todo mundo que não foi atendido volta correndo para o balcão ao mesmo tempo, a fila só cresce. A Amazon chama retries de "egoístas": cada um gasta capacidade do servidor para aumentar a chance de uma única requisição. E eles se multiplicam em camadas: num sistema com cinco camadas em que cada uma tenta três vezes, o banco de dados com problema pode receber 3^5 = 243 vezes a carga normal [4].

Então a pergunta certa nunca é "devo repetir?", e sim: <mark>**este erro pode passar sozinho? Quem repete? Quantas vezes? Esperando quanto? E se não passar, qual é o plano B?**</mark> Este tópico responde cada uma dessas perguntas.

## Como funciona

### Passo 1: classificar o erro

Quando uma chamada falha, a Claude API responde com um JSON que traz `type`, `message` e `request_id`. Em nov/2026, os principais códigos são [1]:

| Status | Tipo | O que fazer |
|---|---|---|
| 400 | `invalid_request_error` | Não repetir. Corrija a requisição. (Também aparece quando você atinge um limite de gasto que você mesmo definiu.) |
| 401 / 403 | `authentication_error` / `permission_error` | Não repetir. É problema de chave ou permissão. |
| 402 | `billing_error` | Não repetir. É problema de cobrança. |
| 413 | `request_too_large` | Não repetir. Reduza o tamanho da requisição. |
| 429 | `rate_limit_error` | Repetir, esperando o tempo do header `retry-after` (veja [Rate limits](03-rate-limits.md)). Exceção: o teto mensal de gasto não traz `retry-after` e falha até o acesso voltar [1][2]. |
| 500 | `api_error` | Repetir só se o header `x-should-retry` não for `false`. |
| 504 | `timeout_error` | Repetir. Para respostas longas, use streaming. |
| 529 | `overloaded_error` | Repetir com espera crescente; considerar fallback. |

A regra de bolso: <mark>repita o que pode dar certo mais tarde (queda de rede, timeout, limite por minuto, erro 5xx) e não repita erros seus (família 4xx)</mark>, que vão falhar do mesmo jeito [4].

![Fluxograma de decisão para uma chamada que falhou. Erros 400, 401, 402, 403 e 413: não repetir, corrigir o pedido. Erro 429 com retry-after: esperar o tempo do header e repetir. Erro 429 de teto mensal: parar. Erro 500 com x-should-retry: false: parar. Erro 529: esperar com backoff e repetir até 2 vezes; se continuar, fallback para claude-haiku-5-5.](./img/retry-decisao.png)

### Passo 2: saber o que o SDK já faz por você

Os SDKs oficiais da Anthropic repetem sozinhos até duas vezes (três tentativas no total), só nos erros passageiros, e obedecem ao tempo de espera que o servidor indica. O parâmetro é `max_retries`, e `0` desliga [1]. Os detalhes estão em "Para ir além". Antes de escrever seu próprio loop, saiba o que o SDK já cobre.

Para ver isso funcionando sem gastar um centavo, use um servidor falso (um transporte HTTP simulado) que devolve erros no formato da Claude API, com o SDK Python (`anthropic` 2.14.0) apontado para ele. Saída real:

```
400 invalid_request_error                  -> 1 chamada(s),  0.0s, BadRequestError(status=400)
401 authentication_error                   -> 1 chamada(s),  0.0s, AuthenticationError(status=401)
529 overloaded (sempre)                    -> 3 chamada(s),  1.2s, OverloadedError(status=529)
529 overloaded, volta na 3a chamada        -> 3 chamada(s),  1.4s, sucesso
529 com x-should-retry: false              -> 1 chamada(s),  0.0s, OverloadedError(status=529)
429 com retry-after: 1                     -> 3 chamada(s),  2.0s, RateLimitError(status=429)
529 com max_retries=0                      -> 1 chamada(s),  0.0s, OverloadedError(status=529)
```

Leia assim: erros 4xx do tipo "culpa sua" (400, 401) não foram repetidos; o 529 foi tentado 3 vezes (a original mais duas), com espera crescente (cerca de 1,2 s no total); `x-should-retry: false` e `max_retries=0` desligaram a repetição; e o `retry-after: 1` foi obedecido (duas esperas de 1 s somam os 2,0 s). Isso é exatamente o que a documentação descreve.

### Passo 3: backoff e jitter

**Backoff exponencial** significa esperar cada vez mais entre as tentativas: 0,5 s, 1 s, 2 s, 4 s, até um teto. A ideia é dar tempo para o serviço se recuperar em vez de martelá-lo.

**Jitter** é um pouco de aleatoriedade nessa espera. Sem ele, mil clientes que falharam juntos esperariam exatamente o mesmo tempo e tentariam de novo juntos, causando um novo pico. Com jitter, as tentativas se espalham no tempo [4]. A versão mais simples, chamada "full jitter", sorteia a espera entre 0 e o valor exponencial:

```python
import random

def espera(tentativa: int, base: float = 0.5, teto: float = 8.0) -> float:
    # tentativa 0 -> sorteia entre 0 e 0,5 s; 1 -> 0 a 1 s; 2 -> 0 a 2 s; ... até 8 s
    return random.uniform(0, min(teto, base * 2 ** tentativa))
```

Sempre limite o número de tentativas e ponha um **timeout** (tempo máximo de espera) em toda chamada remota, inclusive de conexão. Um timeout alto demais desperdiça recursos, e um baixo demais provoca retries em excesso.

### Passo 4: retry ajuda quanto? Uma simulação

Retry não é mágica: <mark>ele só ajuda quando a falha é **passageira**</mark>. Veja uma simulação (com `random`, sem API) de 100.000 requisições em que cada tentativa falha com 50% de chance, de forma independente, usando o backoff com jitter acima:

```
falha por tentativa = 50% (erros independentes)
max_retries=0: sucesso=0.500 | tentativas médias por requisição=1.00
max_retries=2: sucesso=0.874 | tentativas médias por requisição=1.75
max_retries=5: sucesso=0.984 | tentativas médias por requisição=1.97

provedor fora do ar (100% de falha):
max_retries=0: sucesso=0.00 | carga no provedor = 1x
max_retries=2: sucesso=0.00 | carga no provedor = 3x
max_retries=5: sucesso=0.00 | carga no provedor = 6x

camadas empilhadas (cada uma com 3 tentativas): carga = [3, 9, 27, 243]
```

Três lições nos números. Primeiro, 2 retries levam o sucesso de 50% para cerca de 87%: o ganho é enorme. Segundo, de 2 para 5 retries o ganho é pequeno (87% para 98%) e a carga extra no provedor cresce. Terceiro, quando o provedor está realmente fora do ar, nenhum retry ajuda, e cada um só soma carga (3x com 2 retries, 6x com 5). É aqui que entra o fallback. E a última linha mostra a multiplicação por camadas: se SDK, gateway e aplicação repetem 3 vezes cada, são 27 tentativas por requisição original.

![Duas linhas do tempo de 0 a 4 segundos com cinco clientes que falharam no mesmo instante. Sem jitter, os cinco tentam de novo juntos em 1 s, 2 s e 4 s, formando picos de 5 chamadas de uma vez. Com jitter, as tentativas são sorteadas entre 0 e 1 s, 0 e 2 s e 0 e 4 s, ficam espalhadas e o tráfego fica achatado.](./img/retry-backoff-jitter.png)

### Streaming muda as regras

Streaming é a resposta chegando aos poucos. Se um erro aparece depois que o stream começou, o HTTP já respondeu 200 e o SDK não repete a requisição: quem decide o que fazer é o seu código. Se a conexão cai no meio do stream, nem sequer chega um evento de erro. E se você já mostrou texto parcial na tela, recomeçar do zero pode duplicar conteúdo [3].

### Fallback: o plano B

Fallback é uma lista ordenada de alternativas. Há duas formas comuns:

1. **No seu código**: tenta o modelo principal e, se falhar, chama o secundário. É simples, mas você cuida dos formatos.
2. **Em um gateway** (um intermediário entre seu app e o provedor).

Exemplos de gateways, as ferramentas citadas no roadmap:

- **Cloudflare AI Gateway**: você envia uma lista de requisições; a primeira é a principal e as seguintes são tentadas em ordem se houver erro ou timeout. A resposta indica qual passo atendeu, e o gateway também configura retries por headers [6][7].
- **OpenRouter**: você passa uma lista de modelos em ordem de prioridade; se o primeiro retorna erro, tenta o próximo. A resposta diz qual modelo realmente respondeu, e você paga a tarifa dele [8].

Atenção: trocar de modelo muda qualidade, formato e custo da resposta. Valide o fallback com seus evals.

![A requisição "Como cancelo minha assinatura?" entra num gateway. Ele tenta primeiro o claude-sonnet-5-5, que retorna 529 duas vezes, e segue para o claude-haiku-5-5 (cf-aig-step: 1), que responde. O trace registra: tentativa 1, sonnet 529; tentativa 2, sonnet 529; tentativa 3, haiku OK.](./img/fallback-cascata.png)

## Na prática

### Sem código

Teste a ideia de retry com uma moeda. Cada "chamada" falha se der cara (50% de chance). Faça 20 chamadas sem repetir nada e conte quantas deram certo (coroa): deve dar perto de 10. Agora refaça permitindo até 2 tentativas extras quando falhar: o esperado sobe para cerca de 87% de sucesso. Por fim, imagine que o "provedor" está fora do ar (só dá cara): nenhuma tentativa ajuda e você só gastou mais jogadas. É esse o ponto onde entra o fallback.

### Com código

O código abaixo tenta o modelo principal e, se ele falhar por motivo passageiro, tenta o menor. Ao rodar, você recebe o texto e o nome do modelo que realmente respondeu. O SDK cuida dos retries de baixo nível; o código só decide o fallback.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
import anthropic

# O SDK repete até 2 vezes por padrão; aqui explicitamos isso e damos 30 s de timeout
client = anthropic.Anthropic(max_retries=2, timeout=30.0)

MODELOS = ["claude-sonnet-5-5", "claude-haiku-5-5"]  # principal, depois reserva

def perguntar(texto: str) -> tuple[str, str]:
    ultimo_erro = None
    for modelo in MODELOS:                       # tenta cada modelo, na ordem
        try:
            msg = client.messages.create(
                model=modelo,
                max_tokens=512,
                messages=[{"role": "user", "content": texto}],
            )
            return msg.content[0].text, modelo   # sucesso: devolve texto e modelo usado
        except anthropic.EnforcedSpendLimitReachedError:
            raise                                # teto de gasto: trocar de modelo não ajuda
        except anthropic.RateLimitError as e:
            ultimo_erro = e                      # 429 que sobrou após os retries do SDK
        except anthropic.APIConnectionError as e:
            ultimo_erro = e                      # rede caiu ou deu timeout
        except anthropic.APIStatusError as e:
            if e.status_code < 500 and e.status_code != 429:
                raise                            # erro 4xx seu: não é caso de fallback
            ultimo_erro = e                      # 5xx ou 529: tenta o próximo modelo
    raise RuntimeError("Todos os modelos falharam") from ultimo_erro
```

Repare na ordem dos `except`: o caso específico (`EnforcedSpendLimitReachedError`) vem antes do geral (`RateLimitError`), porque o teto de gasto também é um 429 e seria pego pelo ramo errado, já que `EnforcedSpendLimitReachedError` é subclasse de `RateLimitError` [2][3]. Registre no trace qual modelo respondeu e quantas tentativas houve (veja [Observabilidade](01-observabilidade.md)): <mark>sem isso, uma degradação silenciosa passa despercebida</mark>.

#### Como testar sem esperar o provedor cair

<mark>O exercício mais útil é provocar a falha você mesmo.</mark> O truque usado na seção "O que o SDK já faz" funciona para qualquer teste: injetar um transporte HTTP falso no cliente, que devolve 529 nas N primeiras chamadas e 200 depois. Assim você confirma, em milissegundos e sem custo, que seu fallback é acionado, que erros 4xx não são repetidos e que o código não entra em loop.

## Decisões e trade-offs

- **Quantas tentativas**: 2 a 3 costuma bastar (a simulação acima mostra o ganho decrescente). Mais que isso raramente ajuda e aumenta a carga.
- **Onde repetir**: <mark>em uma camada só. Se o SDK já repete e você põe outro loop por cima, as tentativas se multiplicam (3 x 3 = 9)</mark>.
- **Fallback na mesma família** (Sonnet para Haiku) é mais fácil de validar que entre provedores, onde mensagens, tools e saída estruturada podem divergir.
- **Gateway ou código próprio**: o gateway centraliza a política e as métricas e muda sem novo deploy; o código próprio dá controle fino sobre o que é "degradação aceitável".
- **Degradar em vez de trocar**: às vezes o melhor plano B é um aviso ao usuário, um resultado em cache ou uma resposta mais simples.
- **Idempotência** (repetir sem efeito duplicado): repetir uma chamada ao modelo é seguro, mas <mark>repetir uma tool com efeito colateral, como enviar e-mail ou cobrar, não é, a menos que exista uma chave de idempotência</mark> [4].

## Erros comuns

- Retry sem jitter e sem limite, causando uma "tempestade" quando o provedor volta.
- Ignorar `retry-after` e `x-should-retry`.
- Tratar o teto mensal de gasto como limite temporário e ficar repetindo.
- Fallback sem avaliação: o modelo reserva responde pior e ninguém percebe.
- Reiniciar um stream no meio e duplicar texto na tela.
- Timeout curto demais: a chamada que ia dar certo é cortada e repetida, aumentando a carga.

## Resumo para fixar

- Primeiro classifique o erro: repita o que é passageiro (rede, timeout, 429 por minuto, 5xx, 529) e nunca os 4xx que são culpa sua.
- O SDK da Anthropic já repete 2 vezes com backoff e obedece a `retry-after` e `x-should-retry`: não empilhe outro loop por cima.
- Backoff exponencial com jitter espalha as tentativas e evita tempestades; sempre limite as tentativas e use timeout.
- Retry cura falha passageira; quando o provedor está fora do ar, só o fallback (outro modelo ou provedor) mantém o produto vivo.
- Valide o modelo reserva com evals e registre no trace qual tentativa respondeu.
- Repetir uma tool com efeito colateral exige idempotência.

## Para ir além

- **O que o SDK repete.** Se a resposta tiver o header `x-should-retry` (`true` ou `false`), o SDK obedece. Senão, repete erros de conexão, timeouts e os status 408, 409, 429 e 5xx, esperando o `retry-after` ou, sem ele, um backoff exponencial de 0,5 a 8 segundos. No TypeScript o parâmetro é `maxRetries` [1].
- **Como escolher o timeout.** O artigo da Amazon sugere fixar uma taxa aceitável de falsos timeouts (exemplo: 0,1%) e usar a latência do percentil correspondente (p99,9) como base [4].
- **Erro no meio do stream.** Um `overloaded_error` chega como `APIStatusError` com `type == "overloaded_error"`, com status HTTP 200 do stream ou vazio, então um `except` por status específico não o pega. A documentação tem uma seção "Error recovery" [3].
- **Retries por header no Cloudflare.** `cf-aig-max-attempts` (máximo 5), `cf-aig-retry-delay` (máximo 60 s), `cf-aig-backoff` (`constant`, `linear` ou `exponential`) e `cf-aig-request-timeout` (milissegundos). O header de resposta `cf-aig-step` diz qual passo atendeu (`0` é o principal) [6][7].
- **Fallback no OpenRouter.** Por padrão, qualquer erro pode disparar o fallback (a documentação cita contexto, moderação, rate limit e indisponibilidade); o campo `model` da resposta mostra quem respondeu [8].
- **Token bucket de retries.** Em vez de contar tentativas por requisição, o artigo da Amazon descreve um balde local: as chamadas repetem livremente enquanto há fichas e, quando acabam, só repetem a uma taxa fixa. A mesma fonte cita a API RunInstances do EC2, que usa um token de idempotência para não criar duas vezes [4].

## Como estudar

1. Leia a página de erros da Claude API e o guia "Handle errors".
2. Leia o artigo da AWS sobre timeouts, retries e jitter.
3. Assista a um dos vídeos abaixo sobre retry com backoff.
4. Exercício: crie um servidor local de brincadeira que devolve erro 529 em metade das chamadas (ou rode o transporte falso do exemplo acima). Meça quantas chamadas dão certo com 0, 2 e 5 retries, e depois com fallback para um segundo modelo. Resultado esperado: sucesso perto de 50%, 87% e 98%, e perto de 100% com fallback se o segundo modelo estiver saudável.

## Vídeos para estudar

- **"Retry Pattern, o jeito certo para tratar com indisponibilidades"**, canal Elemar Junior - ACERVO, em português. Pelo título, apresenta o padrão Retry para lidar com indisponibilidades. Boa base conceitual em português. https://www.youtube.com/watch?v=KJ8UwpQUgTo
- **"Retry com backoff: por que insistir mais devagar resolve"**, canal Fase Oculta, em português. Pelo título, explica por que esperar mais entre as tentativas ajuda. Para fixar a intuição do backoff. https://www.youtube.com/watch?v=mte5l1MNxtc
- **"Exponential Backoff and Jitter, Explained (AWS Retries)"**, canal Manoj Fernando, em inglês. Pelo título, explica backoff exponencial e jitter no contexto de retries da AWS. Complementa a leitura do artigo da Amazon. https://www.youtube.com/watch?v=igUE4q93DtY
- **"Retry não é resiliência: fallback de LLM com limite (Laravel)"**, canal Tiago Kochem, em português. Pelo título, trata de fallback de LLM com limite, usando Laravel. Para quem quer ver o fallback aplicado a LLM (o exemplo é em outra linguagem). https://www.youtube.com/watch?v=2lccr73JzGA

## Conecta com

- [Rate limits](03-rate-limits.md): o caso mais comum de retry é o 429.
- [Filas e picos](04-filas-e-picos.md): fila com retry e fila de mensagens mortas para trabalho em segundo plano.
- [Observabilidade](01-observabilidade.md): registrar tentativas e fallbacks.
- [Escolha de modelo](../05-custo-e-latencia/01-escolha-de-modelo.md): o modelo reserva deve ser escolhido com evals.
- [Streaming](../05-custo-e-latencia/02-streaming.md): o que fazer quando o erro vem no meio da resposta.
- [Tool use](../03-agentes/01-tool-use.md): tools com efeito colateral exigem cuidado ao repetir.

## Fontes

1. Claude API errors. Anthropic. https://platform.claude.com/docs/en/api/errors (roadmap)
2. Rate limits. Anthropic. https://platform.claude.com/docs/en/api/rate-limits
3. Handle errors. Anthropic. https://platform.claude.com/docs/en/api/handle-errors
4. Timeouts, retries and backoff with jitter. Amazon Builders' Library. https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter
5. Cloudflare AI Gateway. Cloudflare. https://developers.cloudflare.com/ai-gateway/ (roadmap)
6. AI Gateway: Fallbacks. Cloudflare. https://developers.cloudflare.com/ai-gateway/configuration/fallbacks/
7. AI Gateway: Request handling. Cloudflare. https://developers.cloudflare.com/ai-gateway/configuration/request-handling/
8. Model Fallbacks. OpenRouter (roadmap cita a ferramenta). https://openrouter.ai/docs/guides/routing/model-fallbacks
