---
titulo: "Rate limiting"
etapa: 02 · Pleno
ordem: 5
resumo: "Rate limiting limita quantas requisições cada cliente pode fazer num período, protegendo o serviço contra abuso e sobrecarga; os algoritmos diferem em como tratam rajadas, e a versão distribuída exige cuidado com concorrência."
tempo_leitura: "14 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Rate limiting (limitação de taxa) é a catraca do seu serviço. Em um metrô, a catraca deixa passar uma pessoa por vez: não por maldade, mas porque a plataforma não aguenta mil pessoas de uma vez, e porque ninguém deve furar a fila inteira sozinho. Em uma API, o limitador conta quantas requisições cada cliente fez e, passando do limite, responde "espere um pouco" em vez de atender. Isso protege o sistema contra picos, contra clientes com bugs que entram em loop, contra abuso e contra custos descontrolados, e garante que um cliente barulhento não tire o serviço do ar para os demais.

## Por que isso importa

Imagine uma API pública que atende bem 1.000 requisições por segundo. Um cliente escreve um script com um erro e dispara 5.000 por segundo contra um único endpoint. Sem limite, esse cliente consome toda a capacidade, os outros 200 clientes recebem erros, e o banco de dados começa a derreter. Com um limite de, digamos, 100 requisições por segundo por cliente, o script com bug recebe respostas de "limite excedido" e o resto continua normal.

O rate limiting serve a quatro objetivos:

- **Proteção contra sobrecarga**: evitar que picos derrubem o serviço.
- **Justiça** (*fairness*): impedir que um cliente monopolize recursos compartilhados. A Amazon Builders' Library trata isso como um problema central de sistemas multi-inquilino [1].
- **Segurança**: dificultar força bruta em senhas, varredura de contas e raspagem de dados.
- **Custo**: limitar o gasto em chamadas pagas (por exemplo, a um modelo de IA, veja [Rate limits em apps de IA](../../07-producao/03-rate-limits.md)).

Um detalhe de vocabulário: o **rate limiter** olha **quem** pede e quanto pediu; o **load shedder** (descartador de carga) olha a **saúde do sistema** e descarta tráfego menos importante quando há sobrecarga. A Stripe usa ambos [2]. Este tópico foca o primeiro; o segundo aparece em [resiliência](../03-senior/04-resiliencia.md).

## Como funciona

### Onde colocar o limitador

Pode ficar em vários lugares, e é comum usar mais de um: na **borda** (CDN, firewall, como as regras de limitação do Cloudflare [3]), no **API gateway** (o API Gateway da AWS aplica limites por conta, por API e por cliente [4]), ou **dentro da aplicação**, com regras de negócio ("5 tentativas de login por e-mail por hora").

Escolha também **a chave** do limite: por IP (frágil: muitos usuários atrás de um mesmo IP, e um atacante troca de IP), por usuário ou chave de API (melhor), por endpoint (limite mais baixo em rotas caras) ou combinações.

### Os algoritmos

Todos respondem à mesma pergunta: "dado o histórico recente deste cliente, aceito esta requisição?". Eles diferem em memória, precisão e em como tratam **rajadas** (muitas requisições coladas). Vamos usar um limite de exemplo: **5 requisições por 10 segundos**.

#### 1. Janela fixa (fixed window)

Divide o tempo em janelas fixas (0 a 10 s, 10 a 20 s...) e mantém um contador por janela. Cada requisição soma 1; se o contador passa do limite, rejeita. Ao virar a janela, o contador zera.

É o mais simples e leve: um contador por cliente. O defeito é o **efeito de borda**: um cliente pode mandar 5 requisições aos 9 segundos (final da janela 1) e outras 5 aos 10 segundos (início da janela 2). Ambas as janelas respeitaram o limite, mas **10 requisições passaram em 1 segundo**, o dobro do que se pretendia.

#### 2. Janela deslizante com log (sliding window log)

Guarda o **horário de cada requisição** do cliente. A cada nova, descarta os horários mais antigos que a janela (10 s) e conta os que restam. Se já há 5, rejeita. Resolve o efeito de borda: a janela sempre se refere aos últimos 10 segundos reais. O custo é memória: um registro por requisição, o que pesa para limites altos (100 mil por hora, por cliente).

#### 3. Janela deslizante com contadores (sliding window counter)

Um meio-termo aproximado: mantém o contador da janela atual e o da anterior, e estima o total dos últimos 10 segundos ponderando a janela anterior pela fração que ainda "cabe". Exemplo: limite de 5 por 10 s; a janela anterior teve 4 requisições; estamos a 3 s dentro da janela atual (30%), que teve 2. Estimativa: `4 × (1 − 0,3) + 2 = 4 × 0,7 + 2 = 4,8`, abaixo de 5, então aceita. Usa só dois números por cliente e, segundo a análise da Cloudflare, é bem próximo do real na prática [5].

#### 4. Balde de fichas (token bucket)

Imagine um balde que comporta no máximo **B fichas**. Cada requisição gasta **uma ficha**. Fichas são repostas a uma taxa constante de **r por segundo**, até o balde encher. Sem ficha, a requisição é rejeitada.

Dois parâmetros, duas funções: **r** é a taxa média sustentada; **B** é a rajada permitida. Com B = 5 e r = 0,5 ficha/s, o cliente pode disparar 5 requisições de uma vez (esvaziando o balde), mas depois só uma a cada 2 segundos. Quem ficou quieto por um tempo "acumula" crédito até o limite B. É o algoritmo mais usado na indústria: a Stripe o usa [2], e o API Gateway da AWS, também, com a taxa (*rate*) e a rajada (*burst*) como configurações [4]. Implementação eficiente: não é preciso um temporizador repondo fichas; basta guardar o número de fichas e o horário da última consulta, e calcular a reposição **na hora do pedido**.

<!-- diagrama: token-bucket — Um balde desenhado no centro com capacidade B=5 (cinco círculos de fichas, quatro cheios e um destacado em dourado sendo retirado). Uma torneira no topo goteja fichas na taxa "r = 0,5 ficha/s". À esquerda, três requisições (setas) chegam; cada uma retira uma ficha e segue com o rótulo "200". Uma quarta requisição encontra o balde vazio e recebe "429 Too Many Requests". Abaixo, uma linha do tempo mostrando t=0 a 0,4 s: 5 aceitas; t=0,5 s: 429; t=4 s: aceita de novo. -->

#### 5. Balde furado (leaky bucket)

Variante em que as requisições entram em um balde (uma fila) com um **furo** no fundo: elas saem a ritmo **constante**, não importa quão rápido entraram. Se o balde enche, as novas são descartadas. O resultado é uma saída perfeitamente suave, o que é útil quando o serviço atrás só aguenta um ritmo fixo (por exemplo, uma API de terceiros). A diferença: o token bucket **permite rajadas** até B; o leaky bucket **alisa** tudo para um fluxo constante e atrasa requisições na fila.

| Algoritmo | Memória por cliente | Rajadas | Ponto fraco |
| --- | --- | --- | --- |
| Janela fixa | 1 contador | permite o dobro na borda | efeito de borda |
| Janela deslizante (log) | 1 registro por requisição | não | memória alta |
| Janela deslizante (contador) | 2 contadores | quase não | aproximado |
| Token bucket | 2 números | sim, até B | rajada de B pode ser grande |
| Leaky bucket | fila de tamanho B | não, suaviza | adiciona latência na fila |

### Rate limiting distribuído

Um único servidor guarda os contadores na memória. Mas seu serviço tem 10 servidores atrás de um [load balancer](../01-junior/07-load-balancer.md); se cada um conta sozinho, um cliente com limite de 100/s pode fazer 100/s em **cada** servidor, 1.000 no total. O estado do limitador precisa ser **compartilhado**.

A solução comum é guardar os contadores em um armazenamento rápido compartilhado, tipicamente o **Redis** [6]. O padrão mais simples da janela fixa usa dois comandos: `INCR chave` (soma 1 e devolve o novo valor) e `EXPIRE chave 10` (apaga a chave em 10 segundos). Pontos de cuidado:

1. **Atomicidade.** Se o código lê o contador, soma em memória e grava de volta, duas requisições simultâneas podem ler o mesmo valor e uma "some" (condição de corrida). `INCR` é atômico, mas para algoritmos mais ricos (como o token bucket, que lê e altera vários campos) é preciso um **script Lua** executado dentro do Redis, que roda de forma indivisível [7].
2. **Latência extra.** Cada requisição passa a fazer uma ida ao Redis. Uma otimização é usar contadores **locais** em cada servidor e sincronizá-los de vez em quando, aceitando uma pequena imprecisão em troca de velocidade.
3. **Se o Redis cair?** Duas escolhas: ***fail open*** (deixa passar tudo, preservando disponibilidade, mas sem proteção) ou ***fail closed*** (bloqueia tudo, protegendo o backend, mas derrubando a API). Para a maioria das APIs públicas, o padrão é *fail open* com alerta; para limites de segurança (tentativas de login), *fail closed* pode ser mais apropriado.
4. **Fragmentação.** Com milhões de clientes, os contadores se espalham por vários nós Redis, com [particionamento](02-particionamento.md) pela chave do cliente.

### O que responder ao cliente

Quando o limite é excedido, o protocolo HTTP tem um código próprio: **429 Too Many Requests**, definido na RFC 6585 [8]. A resposta deve explicar o que aconteceu e, idealmente, quando tentar de novo, por meio do cabeçalho **`Retry-After`** (RFC 9110), que indica quantos segundos esperar ou uma data [9].

Muitas APIs também informam o limite **em todas as respostas**, para o cliente se autorregular. Não há um padrão fechado universalmente adotado: a GitHub, por exemplo, usa `x-ratelimit-limit` (o teto), `x-ratelimit-remaining` (quanto resta) e `x-ratelimit-reset` (quando a janela renova), e devolve 403 ou 429 ao exceder [10]. O IETF mantém um rascunho para padronizar cabeçalhos `RateLimit`, ainda em desenvolvimento [11].

Um exemplo de resposta bem feita:

```
HTTP/1.1 429 Too Many Requests
Retry-After: 30
Content-Type: application/json

{"erro": "limite_excedido", "mensagem": "Máximo de 100 requisições por minuto. Tente novamente em 30 segundos."}
```

Do lado do **cliente**, o comportamento correto é respeitar o `Retry-After` e, sem ele, esperar com *backoff* exponencial e *jitter* (variação aleatória), para que os clientes não voltem todos no mesmo instante e façam novo pico, assunto detalhado em [resiliência](../03-senior/04-resiliencia.md) e em [Retries e fallbacks em apps de IA](../../07-producao/02-retries-e-fallbacks.md).

## Na prática

### Sem código

Você pode **provocar** um limite de taxa em uma API real e ver a resposta. Abra a documentação de limites da API pública do GitHub [10] e, em um terminal, rode `curl -i https://api.github.com/zen` algumas vezes (sem autenticação, o limite é baixo para requisições de um mesmo IP). Observe nos cabeçalhos `x-ratelimit-limit`, `x-ratelimit-remaining` e `x-ratelimit-reset`: o `remaining` cai a cada chamada. Sem terminal, abra a aba Network do DevTools do navegador em qualquer site que use uma API, clique em uma requisição e leia os cabeçalhos de resposta em busca de qualquer um que comece com `ratelimit` ou `retry-after`.

### Com código

O código abaixo implementa três limitadores em Python puro (sem Redis): janela fixa, janela deslizante com log e token bucket. O primeiro teste reproduz o efeito de borda; o segundo mostra o token bucket com B = 5 e taxa de 0,5 ficha/s.

```python
class TokenBucket:
    def __init__(self, capacidade, taxa):
        self.cap, self.taxa = capacidade, taxa   # taxa = fichas por segundo
        self.fichas, self.ultimo = capacidade, 0.0
    def permite(self, agora):
        # reabastece de acordo com o tempo passado, sem passar da capacidade
        self.fichas = min(self.cap, self.fichas + (agora - self.ultimo) * self.taxa)
        self.ultimo = agora
        if self.fichas >= 1:
            self.fichas -= 1
            return True
        return False

class JanelaFixa:
    def __init__(self, limite, janela):
        self.limite, self.janela, self.cont = limite, janela, {}
    def permite(self, agora):
        j = int(agora // self.janela)            # número da janela atual
        self.cont[j] = self.cont.get(j, 0) + 1
        return self.cont[j] <= self.limite

class JanelaDeslizante:  # log de horários
    def __init__(self, limite, janela):
        self.limite, self.janela, self.log = limite, janela, []
    def permite(self, agora):
        self.log = [t for t in self.log if t > agora - self.janela]  # descarta antigos
        if len(self.log) < self.limite:
            self.log.append(agora); return True
        return False

# Limite: 5 pedidos por 10 s. Rajada de 5 em t=9..9.8 e outra de 5 em t=10..10.8
rajada = [9.0,9.2,9.4,9.6,9.8, 10.0,10.2,10.4,10.6,10.8]
for nome, lim in [("janela fixa      ", JanelaFixa(5,10)),
                  ("janela deslizante", JanelaDeslizante(5,10))]:
    ok = sum(lim.permite(t) for t in rajada)
    print(f"{nome}: {ok} de {len(rajada)} aceitos em 1,8 s")

tb = TokenBucket(capacidade=5, taxa=0.5)  # 5 de rajada, 1 ficha a cada 2 s
print("token bucket (cap 5, 0,5/s):")
for t in [0,0.1,0.2,0.3,0.4,0.5,1,2,4]:
    print(f"  t={t:<4} -> {'200' if tb.permite(t) else '429'}")
```

Saída real:

```
janela fixa      : 10 de 10 aceitos em 1,8 s
janela deslizante: 5 de 10 aceitos em 1,8 s
token bucket (cap 5, 0,5/s):
  t=0    -> 200
  t=0.1  -> 200
  t=0.2  -> 200
  t=0.3  -> 200
  t=0.4  -> 200
  t=0.5  -> 429
  t=1    -> 429
  t=2    -> 429
  t=4    -> 200
```

A janela fixa aceitou as 10 requisições em 1,8 segundo, o dobro do limite, porque 5 caíram na janela 0 e 5 na janela 1. A janela deslizante aceitou só 5. O token bucket deixou passar a rajada de 5, depois rejeitou até o balde se reabastecer. Aos 2 s ainda não havia uma ficha inteira, e aos 4 s já havia.

Agora a versão distribuída. O script Lua abaixo implementa o token bucket dentro do Redis, de forma atômica. Ele guarda as fichas e o horário em um *hash*, e o cliente Python só o chama.

> ⚠ Precisa de um servidor Redis e da biblioteca `redis` para Python. Código conferido com a documentação oficial, mas não executado.

```python
import time, redis

r = redis.Redis()   # Redis em localhost:6379

# Roda de forma atômica dentro do Redis: ninguém interrompe no meio
LUA = """
local chave, cap, taxa, agora = KEYS[1], tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
local d = redis.call('HMGET', chave, 'fichas', 'ts')
local fichas = tonumber(d[1]) or cap
local ts = tonumber(d[2]) or agora
fichas = math.min(cap, fichas + (agora - ts) * taxa)   -- repõe fichas
local ok = 0
if fichas >= 1 then fichas = fichas - 1; ok = 1 end    -- gasta uma
redis.call('HSET', chave, 'fichas', fichas, 'ts', agora)
redis.call('EXPIRE', chave, 3600)                      -- limpa clientes inativos
return ok
"""
permite = r.register_script(LUA)

def aceita(cliente):
    # capacidade 5, taxa 0,5 ficha/s, horário atual em segundos
    return permite(keys=[f"rl:{cliente}"], args=[5, 0.5, time.time()]) == 1

print(aceita("ana"))   # True nas primeiras 5 chamadas seguidas
```

## Decisões e trade-offs

- **Qual algoritmo.** Token bucket para a maioria das APIs: simples, barato e permite rajadas curtas legítimas. Janela deslizante quando o limite é uma regra de negócio ("no máximo 5 por 10 s") e a precisão importa. Leaky bucket para proteger um destino que exige ritmo constante. Janela fixa só quando um erro de até 2x na borda é aceitável.
- **Valor do limite.** Meça o uso real dos clientes bem-comportados (por exemplo, o percentil 99) e fixe o limite com folga acima disso. Limite baixo demais incomoda quem usa certo; alto demais não protege nada.
- **Informe o cliente.** Cabeçalhos claros e 429 com `Retry-After` reduzem o suporte e as tempestades de retentativas.
- **Limite junto com fila.** Em vez de rejeitar, pode-se enfileirar a requisição ([filas e eventos](04-filas-e-eventos.md)), trocando erro por atraso, desde que o cliente aceite assíncrono.
- **O que se espera de cada nível.** Júnior: saber o que é o 429 e por que existe. Pleno: explicar e implementar token bucket e janela deslizante e discutir fail open versus fail closed. Sênior: desenhar limites multi-inquilino justos, combinar rate limiting com load shedding e backpressure, e tratar a precisão do limite distribuído como trade-off.

## Erros comuns

- Limitar só por IP e bloquear escritórios inteiros, ou deixar atacantes com vários IPs passarem.
- Ler e gravar o contador em dois passos no Redis, criando condição de corrida.
- Esquecer `EXPIRE` e deixar os contadores de clientes inativos acumularem para sempre.
- Responder 429 sem `Retry-After` e sem mensagem, e ver os clientes reenviando em loop.

## Resumo para fixar

- Rate limiting controla quantas requisições cada cliente faz por período, protegendo contra abuso, sobrecarga e custo.
- Janela fixa é simples mas tem efeito de borda; janela deslizante é precisa mas gasta memória; token bucket permite rajadas controladas e é o padrão da indústria.
- A versão distribuída precisa de estado compartilhado (Redis), operações atômicas (scripts Lua) e uma decisão sobre o que fazer se o armazenamento cair.
- A resposta correta é 429 com `Retry-After` e, de preferência, cabeçalhos de limite restante.
- O cliente deve respeitar o `Retry-After` ou esperar com backoff e jitter.

## Para ir além

- **Os quatro limitadores da Stripe.** O texto de engenharia da Stripe descreve um limitador de taxa por requisição (token bucket), um limitador de requisições **concorrentes**, e dois descartadores de carga: um que reserva parte da frota para tráfego crítico e outro que descarta tráfego não crítico quando os trabalhadores estão saturados [2].
- **Algoritmo GCRA.** Equivale a um token bucket, mas guarda um único horário por cliente; aparece em bibliotecas de rate limiting para Redis.
- **Padrão no Azure Architecture Center.** A página "Rate Limiting pattern" trata de limites impostos por serviços de terceiros [12].

## Como estudar

1. Leia o texto da Stripe sobre limitadores de taxa e descartadores de carga [2].
2. Leia a análise da Cloudflare sobre a janela deslizante com contadores [5] e a documentação do Redis sobre rate limiters [6].
3. Exercício: rode o código desta página e mude o token bucket para capacidade 10 e taxa 2 por segundo. Dispare 30 requisições, uma a cada 0,1 s. Resultado esperado: as primeiras 10 passam (a rajada), depois passa só cerca de 1 em cada 5 (2 fichas por segundo contra 10 requisições por segundo). Ao todo são aceitas 15 de 30: os 10 da rajada mais as fichas repostas ao longo dos 2,9 s (cerca de 2 por segundo).

## Vídeos para estudar

- **"Rate Limiting system design | TOKEN BUCKET, Leaky Bucket, Sliding Logs"**, canal Tech Dummies - Narendra Lakshmana Gowda, em inglês. Cobre os principais algoritmos de rate limiting no contexto de system design. https://www.youtube.com/watch?v=mhUQe4BKZXs
- **"Five Rate Limiting Algorithms ~ Key Concepts in System Design"**, canal Hello Byte, em inglês. Compara cinco algoritmos, bom para quem quer revisar as diferenças. https://www.youtube.com/watch?v=mQCJJqUfn9Y

## Conecta com

- [Load balancer](../01-junior/07-load-balancer.md): vários servidores por trás dele são o motivo do limite precisar ser compartilhado.
- [APIs](../01-junior/03-apis.md): onde os limites e os códigos de status são expostos ao cliente.
- [Cache](../01-junior/05-cache.md): outra forma de reduzir carga; o Redis aparece nos dois.
- [Filas e eventos](04-filas-e-eventos.md): enfileirar em vez de rejeitar.
- [Resiliência](../03-senior/04-resiliencia.md): backoff, jitter, load shedding e backpressure.
- [Rate limits em apps de IA](../../07-producao/03-rate-limits.md): o mesmo conceito do lado de quem consome uma API de modelo.
- [Retries e fallbacks em apps de IA](../../07-producao/02-retries-e-fallbacks.md): como reagir a 429.

## Fontes

1. "Fairness in multi-tenant systems", Amazon Builders' Library. https://aws.amazon.com/builders-library/fairness-in-multi-tenant-systems/
2. Paul Tarjan, "Scaling your API with rate limiters", Stripe. https://stripe.com/blog/rate-limiters
3. "Rate limiting rules", documentação do Cloudflare. https://developers.cloudflare.com/waf/rate-limiting-rules/
4. "Throttle requests to your REST APIs for better throughput in API Gateway", AWS. https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-request-throttling.html
5. "Counting things, a lot of different things", Cloudflare Blog. https://blog.cloudflare.com/counting-things-a-lot-of-different-things/
6. "Build a rate limiter", documentação do Redis. https://redis.io/docs/latest/develop/use-cases/rate-limiter/
7. "EVAL", documentação do Redis (scripts Lua). https://redis.io/docs/latest/commands/eval/
8. RFC 6585, "Additional HTTP Status Codes" (429 Too Many Requests), IETF. https://www.rfc-editor.org/rfc/rfc6585
9. RFC 9110, "HTTP Semantics" (cabeçalho Retry-After), IETF. https://www.rfc-editor.org/rfc/rfc9110
10. "Rate limits for the REST API", documentação do GitHub. https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
11. "RateLimit header fields for HTTP", rascunho do IETF (httpapi). https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/
12. "Rate Limiting pattern", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/rate-limiting-pattern
13. "429 Too Many Requests", MDN Web Docs. https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429
