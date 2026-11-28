---
titulo: Retries e fallbacks
etapa: 07 · Produção
ordem: 2
resumo: "Como lidar com falhas do provedor de LLM: tentar de novo com paciência o que é passageiro, trocar de modelo quando insistir não adianta e nunca repetir o que não deve ser repetido."
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Retry é ligar de novo quando a linha cai; fallback é ligar para outro número quando o primeiro continua fora do ar. Os dois juntos mantêm seu produto respondendo, desde que cada um seja usado no momento certo.

## Por que isso importa

Todo provedor de IA fica lento, devolve erro ou sobrecarrega de vez em quando. Se o seu código trata isso como falha fatal, o usuário vê "erro inesperado" justamente nos horários de mais movimento.

Mas insistir demais também faz mal. Pense numa loja com fila enorme: se todo mundo que não foi atendido volta correndo para o balcão ao mesmo tempo, a fila só cresce. A Amazon chama retries de "egoístas": cada um gasta capacidade do servidor para aumentar a chance de uma única requisição. E eles se multiplicam em camadas: com cinco camadas repetindo três vezes cada, o serviço com problema pode receber cerca de 243 vezes a carga normal [4].

## Como funciona

### Primeiro: quais erros vale repetir

Quando uma chamada falha, a Claude API responde com um JSON que traz `type`, `message` e `request_id`. Em nov/2026, os principais códigos são [1]:

| Status | Tipo | O que fazer |
|---|---|---|
| 400 | `invalid_request_error` | Não repetir. Corrija a requisição. (Também aparece quando você atinge um limite de gasto que você mesmo definiu.) |
| 401 / 403 | `authentication_error` / `permission_error` | Não repetir. É problema de chave ou permissão. |
| 402 | `billing_error` | Não repetir. É problema de cobrança. |
| 413 | `request_too_large` | Não repetir. Reduza o tamanho da requisição. |
| 429 | `rate_limit_error` | Repetir, esperando o tempo do header `retry-after` (veja [Rate limits](03-rate-limits.md)). Exceção: o teto mensal de gasto não traz `retry-after` e falha até o acesso voltar [2]. |
| 500 | `api_error` | Repetir só se o header `x-should-retry` não for `false`. |
| 504 | `timeout_error` | Repetir. Para respostas longas, use streaming. |
| 529 | `overloaded_error` | Repetir com espera crescente; considerar fallback. |

A regra de bolso: repita o que pode dar certo mais tarde (queda de rede, timeout, limite por minuto, erro 5xx) e não repita erros seus (família 4xx), que vão falhar do mesmo jeito [4].

### O que o SDK já faz por você

Os SDKs oficiais da Anthropic repetem sozinhos até duas vezes (três tentativas no total). Se a resposta tiver o header `x-should-retry`, eles obedecem. Senão, repetem erros de conexão, timeouts e os status 408, 409, 429 e 5xx. A espera é o valor de `retry-after` ou, sem ele, um backoff exponencial de 0,5 a 8 segundos. O parâmetro é `max_retries` (`maxRetries` no TypeScript), e `0` desliga [1]. Antes de escrever seu próprio loop, saiba o que o SDK já cobre.

### Backoff e jitter

**Backoff exponencial** significa esperar cada vez mais entre as tentativas: 0,5 s, 1 s, 2 s, 4 s, até um teto. **Jitter** é um pouco de aleatoriedade nessa espera, para que mil clientes não tentem de novo exatamente no mesmo instante [4]. Sempre limite o número de tentativas e ponha um timeout (tempo máximo de espera) em toda chamada remota; um timeout curto demais também provoca tempestade de retries [4].

### Streaming muda as regras

Streaming é a resposta chegando aos poucos. Se um erro aparece depois que o stream começou, o HTTP já respondeu 200 e o SDK não repete a requisição. Um `overloaded_error` nesse ponto chega como erro com `type == "overloaded_error"`, e quem decide o que fazer é o seu código [3]. Se você já mostrou texto parcial na tela, recomeçar do zero pode duplicar conteúdo; a documentação de streaming tem uma seção de recuperação de erro, indicada em [3].

### Fallback

Fallback é uma lista ordenada de plano B. Há duas formas comuns:

1. **No seu código**: tenta o modelo principal e, se falhar, chama o secundário. É simples, mas você cuida dos formatos.
2. **Em um gateway** (um intermediário entre seu app e o provedor): o **Cloudflare AI Gateway** aceita, no endpoint Universal, uma lista de requisições; a primeira é a principal e as seguintes são tentadas em ordem se houver erro ou timeout. O header de resposta `cf-aig-step` diz qual passo atendeu (`0` é o principal, `1` o primeiro fallback) [6]. O gateway também configura retries por headers: `cf-aig-max-attempts` (máximo 5), `cf-aig-retry-delay` (máximo 60 s) e `cf-aig-backoff` (`constant`, `linear` ou `exponential`), além de `cf-aig-request-timeout` em milissegundos [7].

Atenção: trocar de modelo muda qualidade, formato e custo da resposta. Valide o fallback com seus evals.

## Na prática

O código abaixo tenta o modelo principal e, se ele falhar por motivo passageiro, tenta o menor. Ao rodar, você recebe o texto e o nome do modelo que realmente respondeu. O SDK cuida dos retries de baixo nível; o código só decide o fallback.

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

Repare na ordem dos `except`: o caso específico (`EnforcedSpendLimitReachedError`) vem antes do geral (`RateLimitError`), porque o teto de gasto também é um 429 e seria pego pelo ramo errado [2][3]. Registre no trace qual modelo respondeu (veja [Observabilidade](01-observabilidade.md)).

## Decisões e trade-offs

- **Quantas tentativas**: 2 a 3 costuma bastar. Mais que isso raramente ajuda e aumenta a carga.
- **Onde repetir**: em uma camada só [4]. Se o SDK já repete e você põe outro loop por cima, as tentativas se multiplicam (3 x 3 = 9).
- **Fallback na mesma família** (Sonnet para Haiku) é mais fácil de validar que entre provedores, onde mensagens, tools e saída estruturada podem divergir.
- **Gateway ou código próprio**: o gateway centraliza a política e as métricas e muda sem novo deploy; o código próprio dá controle fino sobre o que é "degradação aceitável".
- **Degradar em vez de trocar**: às vezes o melhor plano B é um aviso ao usuário, um resultado em cache ou uma resposta mais simples.
- **Idempotência** (repetir sem efeito duplicado): repetir uma chamada ao modelo é seguro, mas repetir uma tool com efeito colateral, como enviar e-mail ou cobrar, não é, a menos que exista uma chave de idempotência [4].

## Erros comuns

- Repetir erros 4xx que nunca vão passar.
- Retry sem jitter e sem limite, causando uma "tempestade" quando o provedor volta.
- Retries empilhados no SDK, no gateway e na aplicação.
- Ignorar `retry-after` e `x-should-retry` [1].
- Tratar o teto mensal de gasto como limite temporário e ficar repetindo [2].
- Fallback sem avaliação: o modelo reserva responde pior e ninguém percebe.
- Reiniciar um stream no meio e duplicar texto na tela.
- Não registrar qual tentativa ou fallback atendeu, o que esconde a degradação.

## Como estudar

1. Leia a página de erros da Claude API [1] e o guia "Handle errors" [3].
2. Leia o artigo da AWS sobre timeouts, retries e jitter [4].
3. Exercício: crie um servidor local de brincadeira que devolve erro 529 em metade das chamadas. Meça quantas chamadas dão certo com 0, 2 e 5 retries, e depois com fallback para um segundo modelo.

## Conecta com

- [Rate limits](03-rate-limits.md): o caso mais comum de retry é o 429.
- [Filas e picos](04-filas-e-picos.md): fila com retry e fila de mensagens mortas para trabalho em segundo plano.
- [Observabilidade](01-observabilidade.md): registrar tentativas e fallbacks.
- [Escolha de modelo](../05-custo-e-latencia/01-escolha-de-modelo.md): o modelo reserva deve ser escolhido com evals.

## Fontes

1. Claude API errors. Anthropic. https://platform.claude.com/docs/en/api/errors (roadmap)
2. Rate limits. Anthropic. https://platform.claude.com/docs/en/api/rate-limits
3. Handle errors. Anthropic. https://platform.claude.com/docs/en/api/handle-errors
4. Timeouts, retries and backoff with jitter. Amazon Builders' Library. https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter
5. Cloudflare AI Gateway. Cloudflare. https://developers.cloudflare.com/ai-gateway/ (roadmap)
6. AI Gateway: Fallbacks. Cloudflare. https://developers.cloudflare.com/ai-gateway/configuration/fallbacks/
7. AI Gateway: Request handling. Cloudflare. https://developers.cloudflare.com/ai-gateway/configuration/request-handling/
