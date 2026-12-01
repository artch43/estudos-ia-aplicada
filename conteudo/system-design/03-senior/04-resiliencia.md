---
titulo: "Resiliência: timeouts, retries, circuit breaker e backpressure"
etapa: 03 · Sênior
ordem: 4
resumo: "Resiliência é o conjunto de defesas que impede uma falha pequena de virar uma queda geral: timeouts, retries com backoff e jitter, circuit breaker, bulkheads, backpressure e load shedding."
tempo_leitura: "14 min"
atualizado_em: 2026-11-29
video: videos/system-design/03-senior/resiliencia.mp4
---

## Em um parágrafo

Num prédio, o quadro elétrico tem disjuntores: se um chuveiro entra em curto, só o circuito dele desliga, e o resto da casa continua com luz. Sem disjuntor, o curto pode queimar a fiação toda. Sistemas distribuídos precisam do mesmo cuidado. Com dezenas de serviços chamando uns aos outros, <mark>uma dependência lenta ou fora do ar pode puxar todos os que dependem dela</mark>. **Resiliência** é o conjunto de técnicas que isola a falha, limita o dano e permite recuperar sozinho: tempo-limite nas chamadas, novas tentativas com critério, "disjuntores" nos clientes, compartimentos separados e a coragem de recusar trabalho quando o sistema não aguenta.

## Por que isso importa

Num sistema com um serviço de Checkout que chama Pagamento, Estoque e Frete, cada chamada é uma chance de falhar. Se cada dependência tem 99,9% de disponibilidade, três em série dão cerca de 99,7% (0,999 ao cubo), ou seja, cerca de 30 minutos de falha por semana somados. <mark>Falhas não são exceção: são a rotina em escala.</mark>

O que realmente derruba empresas não é a falha inicial, e sim a **falha em cascata** (cascading failure): um problema pequeno que cresce por realimentação positiva. O livro de SRE do Google a define como uma falha que cresce com o tempo como resultado de realimentação positiva, em que a falha de uma parte aumenta a carga das partes restantes [1]. Exemplo: Pagamento fica lento, as threads do Checkout ficam presas esperando, o Checkout para de responder, o app mobile faz retries, a carga sobe, e agora tudo está fora do ar por causa de uma lentidão que durou 30 segundos.

Resiliência não evita falhas. <mark>Ela faz com que a falha de um componente seja um problema **daquele** componente.</mark>

## Como funciona

### 1. Timeouts: a defesa mais básica

Sem **timeout** (tempo-limite), uma chamada a um serviço travado espera para sempre, e cada espera prende uma thread, uma conexão e memória. Com 200 threads e uma dependência que parou de responder, em segundos todas estão presas e o seu serviço também está "fora do ar", embora saudável.

Regras práticas:

- **Toda chamada de rede tem timeout.** Bibliotecas que vêm sem limite por padrão são armadilhas.
- **Escolha pelo percentil.** Medindo a dependência, um timeout um pouco acima do p99 (veja [números de latência](../01-junior/08-numeros-de-latencia.md)) deixa passar quase tudo que daria certo e corta o que está travado. Sem dados, é chute.
- **Propague o prazo (deadline).** Se o usuário espera 2 segundos no total, o Checkout não deve gastar 2 segundos em Pagamento e depois chamar Estoque. Cada chamada leva o tempo restante. Assim o servidor não gasta trabalho numa resposta que o cliente já abandonou [1].
- **Timeouts menores a cada camada.** A camada de baixo tem de desistir antes da de cima.

### 2. Retries: úteis e perigosos

Muitas falhas são transitórias (um pacote perdido, um servidor reiniciando), e tentar de novo resolve. Mas um retry sem cuidado é combustível na fogueira. A Amazon avisa que retries podem amplificar a carga sobre uma dependência: se as chamadas dão timeout porque o sistema está sobrecarregado, tentar de novo piora a sobrecarga [2].

Regras:

1. **Só retente o que é seguro.** Operações idempotentes (veja [transações distribuídas](02-transacoes-distribuidas.md)) ou com chave de idempotência. Retentar um "cobrar" sem chave pode cobrar duas vezes.
2. **Só retente erros transitórios.** Timeout, 503, 429 (com o tempo indicado). Não retente 400, 404, 401: vão falhar sempre.
3. **Limite o número** de tentativas, em geral 2 ou 3.
4. **Retente em uma camada só.** Considere 3 camadas, cada uma com 3 tentativas: uma falha lá embaixo gera 3 x 3 x 3 = 27 chamadas ao serviço que já está mal. A recomendação da Amazon para operações baratas é retentar em um único ponto da pilha [2].
5. **Use backoff exponencial com jitter.**

**Backoff exponencial:** a espera entre tentativas dobra: 0,1 s, 0,2 s, 0,4 s, 0,8 s, até um teto. Dá tempo para o servidor se recuperar.

**Jitter:** é um fator aleatório na espera. Sem ele, mil clientes que falharam ao mesmo tempo esperam exatamente 0,1 s e voltam juntos, depois 0,2 s e voltam juntos: ondas sincronizadas que derrubam o servidor de novo (o chamado thundering herd, "manada estourando"). <mark>O jitter espalha as tentativas no tempo.</mark> O livro de SRE é direto: use sempre backoff exponencial randomizado [1].

A variante mais simples, medida pela AWS, é o **full jitter**: a espera é um número aleatório entre 0 e o valor exponencial (base x 2 elevado à tentativa, limitado ao teto). Nas simulações da AWS, o backoff sem jitter foi o pior em trabalho total e em tempo [3]. Veja:

```python
import random
random.seed(1)

def espera(tentativa, base=0.1, teto=5.0, jitter=True):
    cap = min(teto, base * 2 ** tentativa)
    return random.uniform(0, cap) if jitter else cap   # "full jitter"

print("Backoff exponencial (base 0.1s, teto 5s):")
for t in range(8):
    print(f" tentativa {t+1}: sem jitter {espera(t, jitter=False):.2f}s | com jitter {espera(t):.2f}s")
```

```
Backoff exponencial (base 0.1s, teto 5s):
 tentativa 1: sem jitter 0.10s | com jitter 0.01s
 tentativa 2: sem jitter 0.20s | com jitter 0.17s
 tentativa 3: sem jitter 0.40s | com jitter 0.31s
 tentativa 4: sem jitter 0.80s | com jitter 0.20s
 tentativa 5: sem jitter 1.60s | com jitter 0.79s
 tentativa 6: sem jitter 3.20s | com jitter 1.44s
 tentativa 7: sem jitter 5.00s | com jitter 3.26s
 tentativa 8: sem jitter 5.00s | com jitter 3.94s
```

A coluna sem jitter é idêntica para todos os clientes; a coluna com jitter é diferente para cada um. A tentativa 8 já bate no teto de 5 s.

**Orçamento de retries.** Para impedir que retries virem tempestade, limite-os globalmente com um token bucket: cada retry gasta um token, e os tokens se repõem devagar. Quando acabam, o cliente para de retentar. A AWS adicionou esse comportamento ao seu SDK em 2016 [2].

### 3. Circuit breaker (disjuntor)

Backoff protege contra uma falha curta. Se a dependência está fora do ar há minutos, continuar tentando só gasta recursos e atrasa os usuários. O **circuit breaker** (disjuntor) fica no cliente, observa as chamadas e, ao ver muitas falhas, **para de chamar** e responde na hora com erro, dando tempo ao serviço de se recuperar [4][5]. Tem três estados:

1. **Fechado (closed):** tudo normal; as chamadas passam e as falhas são contadas.
2. **Aberto (open):** depois de falhas demais (por exemplo, 3 seguidas, ou 50% de erro numa janela de tempo), o disjuntor abre e **recusa as chamadas na hora**, sem tocar na dependência.
3. **Meio-aberto (half-open):** passado um tempo de pausa, deixa passar uma chamada de teste. Se ela der certo, fecha; se falhar, abre de novo.

![Três estados: Fechado (chamadas passam), Aberto (recusa na hora, em dourado) e Meio-aberto (uma chamada de teste). Fechado vai para Aberto após 3 falhas seguidas; Aberto vai para Meio-aberto após 5 s de pausa; Meio-aberto volta a Fechado se o teste for ok e a Aberto se falhar.](./img/circuit-breaker-estados.png)

Simulação com limite de 3 falhas e pausa de 5 segundos: o serviço está fora do ar até t=6 s.

```python
class Disjuntor:
    def __init__(self, limite=3, pausa=5):
        self.limite, self.pausa = limite, pausa
        self.falhas, self.estado, self.abriu_em = 0, "FECHADO", 0
    def chamar(self, agora, fn):
        if self.estado == "ABERTO":
            if agora - self.abriu_em >= self.pausa: self.estado = "MEIO-ABERTO"
            else: return "recusado (disjuntor aberto)"
        try:
            r = fn(); self.falhas = 0; self.estado = "FECHADO"; return r
        except Exception:
            self.falhas += 1
            if self.estado == "MEIO-ABERTO" or self.falhas >= self.limite:
                self.estado, self.abriu_em = "ABERTO", agora
            return "falhou"
```

```
 t=0s -> falhou                       estado=FECHADO
 t=1s -> falhou                       estado=FECHADO
 t=2s -> falhou                       estado=ABERTO
 t=3s -> recusado (disjuntor aberto)  estado=ABERTO
 t=4s -> recusado (disjuntor aberto)  estado=ABERTO
 t=5s -> recusado (disjuntor aberto)  estado=ABERTO
 t=6s -> recusado (disjuntor aberto)  estado=ABERTO
 t=7s -> ok                           estado=FECHADO
 t=8s -> ok                           estado=FECHADO
 t=9s -> ok                           estado=FECHADO
```

Do t=3 ao t=6, nenhuma chamada tocou o serviço doente. Em t=7, passada a pausa, a chamada de teste deu certo e o disjuntor fechou. O que o cliente faz com a recusa imediata é o **fallback** (alternativa): devolver um valor em cache, uma resposta padrão ou uma mensagem amigável. A Amazon, porém, alerta que fallbacks raramente testados viram um risco próprio, e prefere evitá-los quando possível [6].

### 4. Bulkheads (compartimentos)

O nome vem das divisórias estanques de um navio: se um compartimento alaga, os outros ficam secos. No software, um **bulkhead** isola recursos para que um consumidor ruim não esgote tudo [7]. Exemplo: o serviço usa um único pool de 100 conexões para três dependências. Quando Frete trava, ocupa as 100, e Pagamento, saudável, não consegue conexão. Com pools separados (50 para Pagamento, 30 para Estoque, 20 para Frete), o problema do Frete só consome os seus 20.

Variações: pools de threads por dependência, filas separadas por tipo de cliente, e instâncias dedicadas aos clientes mais importantes.

### 5. Backpressure: dizer "devagar" a quem manda

Quando um consumidor recebe mais do que processa, as filas crescem sem limite, a memória estoura e a latência vai a minutos. **Backpressure** (contrapressão) é o consumidor sinalizar ao produtor que desacelere. Formas:

- **Fila limitada:** quando enche, quem tenta colocar recebe erro ou espera, em vez de a fila crescer sem fim.
- **Pull em vez de push:** o consumidor puxa mensagens no ritmo dele (é o modelo do Kafka).
- **Janelas de crédito:** o consumidor informa quantas mensagens aceita.
- **Respostas de rejeição:** HTTP 429 ou 503 com `Retry-After`.

Veja também [filas e eventos](../02-pleno/04-filas-e-eventos.md) e [rate limiting](../02-pleno/05-rate-limiting.md), que trata do mesmo problema pela borda.

### 6. Load shedding: recusar para sobreviver

**Load shedding** (descarte de carga) é o servidor deliberadamente recusar parte das requisições quando está perto do limite, para atender bem as outras. A Amazon distingue **throughput** (total de requisições por segundo enviadas) de **goodput** (as que são tratadas sem erro e rápido o bastante para serem úteis). Sem descarte, <mark>quando o throughput passa da capacidade, o goodput pode cair para perto de zero</mark>: o servidor tenta atender todos e não atende ninguém dentro do prazo. Com descarte, o goodput se mantém plano no máximo [8].

Exemplo numérico: um servidor aguenta 1.000 req/s. Recebe 1.500. Sem descarte, as filas crescem, todas as respostas passam do timeout e os clientes retentam: goodput perto de 0. Com descarte, ele recusa 500 e atende 1.000 bem. Os 500 descartados teriam sido inúteis de qualquer jeito.

Boas práticas: descarte primeiro o trabalho de menor valor (prioridades: requisições de usuário pagante antes de relatórios, escritas antes de pré-carregamentos); recuse rápido, pois recusar também custa CPU; e devolva um erro claro (503) para o cliente saber que é carga, não bug [1][8].

### Juntando tudo: o caminho de uma chamada

Uma chamada do Checkout a Pagamento passa, em ordem, por: (1) o bulkhead (há vaga no pool de Pagamento?), (2) o circuit breaker (está aberto? então recusa), (3) a chamada com timeout, (4) em caso de erro transitório, um retry com backoff e jitter, dentro de um orçamento, (5) se tudo falhar, o fallback. Do outro lado, Pagamento tem backpressure e load shedding para se proteger de quem chama demais.

## Na prática

### Sem código

Provoque uma cascata de brinquedo com amigos: um grupo de 10 pessoas de "clientes", e uma pessoa de "servidor" que só atende um pedido por vez (conta 3 segundos por pedido). Primeira rodada: todos pedem juntos, e quando não recebem resposta em 5 segundos pedem de novo. Veja a fila explodir. Segunda rodada: cada cliente espera um tempo aleatório entre 0 e 10 segundos antes de tentar de novo (jitter), e o servidor diz "ocupado" quando já tem 2 pedidos na fila (load shedding). Compare quantos pedidos foram atendidos.

No dia a dia, observe o botão "tentar novamente" de apps que, depois de falhar, mostram um tempo de espera crescente. É backoff.

### Com código

Os dois códigos acima (backoff com jitter e circuit breaker) são autocontidos: copie, rode e mude os parâmetros. <mark>Em produção, não escreva isso à mão: use bibliotecas maduras</mark> (por exemplo, `tenacity` e `pybreaker` em Python, Resilience4j em Java, Polly em .NET, ou o retry embutido nos SDKs de nuvem, que já trazem backoff com jitter e orçamento).

Teste de fogo para o aprendizado: altere o `Disjuntor` para limite=5 e a pausa para 2 e preveja a tabela antes de rodar. O disjuntor só abre na quinta falha, e a partir daí a pausa curta o leva a testar (meio-aberto) com mais frequência.

## Decisões e trade-offs

- **Júnior:** saber que chamadas falham e colocar timeout. **Pleno:** saber o que é retry com backoff. **Sênior:** saber quando um retry é perigoso e dimensionar a defesa inteira.
- **Timeout curto demais** gera falsos erros e retries desnecessários; longo demais, prende recursos. Meça e ajuste.
- **Retry em camada única.** Escolha em qual camada retentar (geralmente a mais próxima da chamada com falha) e proíba nas outras.
- **Disjuntor: sensibilidade.** Muito sensível, abre por ruído; pouco sensível, abre tarde demais. <mark>Use taxa de erro numa janela com volume mínimo, não só "uma falha"</mark>.
- <mark>**Degradar em vez de falhar.**</mark> Responda com dados em cache, versão simplificada ou sem a parte opcional (recomendações). Decida no desenho o que é essencial e o que é enfeite.
- **Teste as defesas.** Injete falhas em ambiente de teste (chaos engineering, ferramentas como o Chaos Monkey) e faça testes de carga para ver se o goodput se mantém plano [8].
- **Observabilidade.** Exponha o estado dos disjuntores, a taxa de retries e os descartes como métricas, nos [SLOs e alertas](../02-pleno/10-observabilidade-e-slos.md).

## Erros comuns

- Retentar sem limite, sem backoff ou sem jitter.
- Retentar em todas as camadas, multiplicando a carga.
- Retentar operações não idempotentes.
- Timeout padrão da biblioteca (às vezes infinito) em chamadas de rede.
- Pool de conexões compartilhado entre dependências com perfis diferentes.
- Fallback nunca exercitado, que falha no dia em que é necessário.
- Filas sem limite "porque disco é barato".
- Health check que só diz "estou de pé", mesmo com a dependência vital fora do ar, e que o [load balancer](../01-junior/07-load-balancer.md) interpreta como saudável.

## Resumo para fixar

- Falhas são rotina; resiliência impede que uma falha local vire queda geral.
- Todo timeout deve existir, ser menor a cada camada e propagar o prazo.
- Retry só em erro transitório e operação idempotente, em uma camada, com backoff exponencial e jitter.
- Circuit breaker para de chamar o que está doente; fecha de volta com uma chamada de teste.
- Bulkheads isolam recursos; backpressure e load shedding protegem o servidor de quem chama demais.
- Teste as defesas: elas só valem se funcionarem no dia ruim.

## Para ir além

- **Variantes de jitter.** O artigo da AWS compara full jitter, equal jitter (mantém parte do tempo fixo) e decorrelated jitter; full e decorrelated empataram em desempenho, e equal foi pior [3].
- **Retry hedging.** Em vez de esperar o timeout, enviar uma segunda chamada a outra réplica depois de um tempo e usar a primeira resposta. Reduz a cauda de latência (p99), com mais carga.
- **Adaptive concurrency.** O cliente ajusta sozinho o número de chamadas simultâneas conforme a latência observada (ideia parecida com o controle de congestão do TCP).
- **Falhas de região inteira.** Quando cai uma zona ou região, as defesas locais não bastam: veja [multi-região e DR](05-multi-regiao-e-dr.md).
- **Metastable failures.** Estados em que o sistema não volta ao normal mesmo depois do gatilho sumir, porque os retries sustentam a sobrecarga. É o motivo de orçamentos de retry e load shedding.

## Como estudar

1. Leia "Timeouts, retries, and backoff with jitter" da Amazon [2] e o capítulo "Addressing Cascading Failures" do livro de SRE [1].
2. Rode o código do disjuntor e altere o limite e a pausa.
3. Exercício: faça a conta de uma cascata com seu próprio serviço: quantas chamadas chegam ao banco se o app, a API e o serviço interno retentam 3 vezes cada? Esperado: 27.
4. Leia a página do Fowler sobre circuit breaker e a do Azure, e anote o que cada uma acrescenta.

## Vídeos para estudar

- **"Top 5 Microservices Resilience Patterns"**, canal ByteMonk, cerca de 7 minutos, em inglês. Resumo visual dos padrões mais comuns (retry, circuit breaker, bulkhead e outros); serve como visão geral. https://www.youtube.com/watch?v=RfPNuaj5Ax0
- **"Retries, Backoff, and Jitter: Handling AWS Throttling & Failures"**, canal Cloud Explainers, cerca de 7 minutos, em inglês. Explica retries com backoff e jitter no contexto da AWS; serve para fixar essa parte. https://www.youtube.com/watch?v=PAfcUzkugHM
- **"Exponential Backoff and Jitter, Explained (AWS Retries)"**, canal Manoj Fernando, cerca de 7 minutos, em inglês. Outra explicação do mesmo tema, útil como segunda leitura. https://www.youtube.com/watch?v=igUE4q93DtY

## Conecta com

- [Observabilidade e SLOs](../02-pleno/10-observabilidade-e-slos.md): métricas e alertas que mostram as defesas em ação.
- [Rate limiting](../02-pleno/05-rate-limiting.md): proteger o servidor na borda.
- [Filas e eventos](../02-pleno/04-filas-e-eventos.md): filas como amortecedor e o risco das filas sem limite.
- [Load balancer](../01-junior/07-load-balancer.md): health checks e remoção de instâncias doentes.
- [Transações distribuídas](02-transacoes-distribuidas.md): idempotência, o que torna o retry seguro.
- [Consenso](01-consenso.md): timeouts e eleição de líder sob falha.
- [Retries e fallbacks em apps de IA](../../07-producao/02-retries-e-fallbacks.md): as mesmas técnicas em chamadas de modelo.
- [Rate limits em apps de IA](../../07-producao/03-rate-limits.md): lidar com o 429 do outro lado.
- [Filas e picos em apps de IA](../../07-producao/04-filas-e-picos.md): absorver picos de carga.

## Fontes

1. "Addressing Cascading Failures", Google SRE Book. https://sre.google/sre-book/addressing-cascading-failures/
2. Marc Brooker, "Timeouts, retries, and backoff with jitter", Amazon Builders' Library. https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
3. Marc Brooker, "Exponential Backoff And Jitter", AWS Architecture Blog. https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
4. Martin Fowler, "Circuit Breaker". https://martinfowler.com/bliki/CircuitBreaker.html
5. "Circuit Breaker pattern", Azure Architecture Center. https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker
6. "Avoiding fallback in distributed systems", Amazon Builders' Library. https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/
7. "Bulkhead pattern", Azure Architecture Center. https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead
8. David Yanacek, "Using load shedding to avoid overload", Amazon Builders' Library. https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/
9. "Handling Overload", Google SRE Book. https://sre.google/sre-book/handling-overload/
10. "Retry pattern", Azure Architecture Center. https://learn.microsoft.com/en-us/azure/architecture/patterns/retry
