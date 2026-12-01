---
titulo: "Sênior: arquitetura e trade-offs"
etapa: 03 · Sênior
ordem: 0
resumo: "A etapa em que system design deixa de ser montar peças e passa a ser decidir sob falha: consenso, consistência entre serviços, resiliência, multi-região, segurança e decisões que duram anos."
tempo_leitura: "8 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Até aqui, system design parecia montar peças de Lego: um cache aqui, uma fila ali, um balanceador na frente. A etapa sênior muda a pergunta. Em vez de "qual peça eu uso?", você passa a perguntar "o que acontece quando esta peça falha, quando duas peças discordam, quando o tráfego dobra no pior horário, e quanto vai custar mudar de ideia daqui a dois anos?". É a diferença entre quem sabe montar um prédio e quem projeta o prédio para resistir a um incêndio, a uma enchente e a uma reforma. <mark>O foco sai das ferramentas e vai para as garantias, os custos escondidos e a capacidade de explicar uma decisão</mark> a quem vai viver com ela.

## O que esta etapa cobre

Oito tópicos, em dois blocos.

**Corretude sob falha (tópicos 1 a 4).** Como vários computadores concordam em algo e como uma operação funciona quando atravessa serviços.

- [Consenso e eleição de líder](01-consenso.md): por que concordar é difícil, como o Raft elege líder com maioria, o que é split brain, leases e fencing tokens.
- [Transações distribuídas, sagas e idempotência](02-transacoes-distribuidas.md): por que o commit em duas fases trava, como sagas com compensação funcionam, outbox e o efeito exactly-once.
- [Event sourcing e CQRS](03-event-sourcing-e-cqrs.md): guardar fatos em vez de estado, projeções de leitura e o preço da consistência eventual.
- [Resiliência](04-resiliencia.md): timeouts, retries com backoff e jitter, circuit breaker, bulkheads, backpressure e load shedding.

**Operar em escala real (tópicos 5 a 8).** O que muda quando o sistema precisa sobreviver a desastres, ataques e mudanças de ideia.

- [Multi-região e recuperação de desastres](05-multi-regiao-e-dr.md): RPO e RTO, backups, active-passive e active-active, failover.
- [Processamento em batch e em stream](06-batch-e-stream.md): de MapReduce ao Spark, Flink, janelas de tempo, data lake e warehouse.
- [Segurança, autenticação e autorização](07-seguranca-e-autenticacao.md): sessões e JWT, OAuth 2.0, RBAC e ABAC, segredos, TLS e zero trust.
- [Trade-offs, ADRs e a entrevista de system design](08-trade-offs-e-entrevista.md): pensar em trade-offs, registrar decisões e conduzir uma entrevista.

## O que se espera de alguém neste nível

A régua dos três níveis, para você se localizar:

| Nível | Pergunta que responde | Exemplo de habilidade |
| --- | --- | --- |
| **Júnior** | "O que é isso?" | Sabe o que é um cache, uma API REST, um índice. Segue um desenho pronto. |
| **Pleno** | "Como isso funciona e quando uso?" | Escolhe entre replicação e particionamento, explica CAP, desenha um sistema de ponta a ponta com a ajuda de requisitos claros. |
| **Sênior** | "O que isso custa, onde quebra e quando não usar?" | Antecipa falhas, escolhe a opção mais simples que atende, e deixa o raciocínio registrado para os outros. |

Habilidades concretas de quem está no nível sênior:

1. **Pensa em modos de falha.** Para cada componente do desenho, responde: "e se ele ficar lento? E se ficar fora do ar? E se devolver dado velho?".
2. **Conhece as garantias e seus preços.** Sabe que consistência forte custa latência, que exactly-once é um efeito e não uma promessa da rede, que "alta disponibilidade" tem custo em complexidade.
3. <mark>**Escolhe a solução mais simples que funciona.**</mark> Sabe quando não usar event sourcing, microsserviços ou multi-região, e consegue defender o "não" com números.
4. **Faz contas de guardanapo.** Estima capacidade, custo e latência antes de desenhar, e desconfia de qualquer desenho sem números.
5. **Deixa decisões por escrito.** Escreve ADRs e documentos de design para que o time entenda o porquê, não só o quê.
6. **Pensa em operar, não só em construir.** Métricas, alertas, runbooks, plano de reversão e o custo de manter a coisa em pé às 3 da manhã.
7. **Comunica trade-offs.** Explica a um não técnico por que o sistema vai ficar "processando" por 3 segundos, e a um técnico por que esse é o preço certo.

O fio condutor: <mark>o júnior sabe o que é, o pleno sabe como usar, o sênior sabe quando não usar</mark>.

## Ordem sugerida de estudo

Os tópicos formam duas trilhas que se cruzam. A ordem abaixo vai do mais fundamental ao mais aplicado:

1. [Consenso e eleição de líder](01-consenso.md): a base de tudo que precisa de "um só dono" ou "uma só verdade".
2. [Transações distribuídas, sagas e idempotência](02-transacoes-distribuidas.md): usa as ideias de consenso e de filas.
3. [Event sourcing e CQRS](03-event-sourcing-e-cqrs.md): um jeito de organizar dados e eventos que se apoia em idempotência.
4. [Resiliência](04-resiliencia.md): a defesa do dia a dia; pode ser lida cedo se você já opera sistemas.
5. [Multi-região e recuperação de desastres](05-multi-regiao-e-dr.md): leva a resiliência ao nível da região inteira.
6. [Processamento em batch e em stream](06-batch-e-stream.md): processar eventos em volume, ligado a event sourcing.
7. [Segurança, autenticação e autorização](07-seguranca-e-autenticacao.md): independente dos demais; pode ser feito em paralelo.
8. [Trade-offs, ADRs e a entrevista de system design](08-trade-offs-e-entrevista.md): fecha a etapa, juntando tudo na prática de decidir e comunicar.

Se você tem pouco tempo, faça 4, 2 e 8, nessa ordem.

Pré-requisitos: antes desta etapa, vale ter lido [replicação](../02-pleno/01-replicacao.md), [CAP e consistência](../02-pleno/03-cap-e-consistencia.md), [filas e eventos](../02-pleno/04-filas-e-eventos.md) e [transações e isolamento](../02-pleno/06-transacoes-e-isolamento.md). Eles são a base dos tópicos 1 a 3.

## Como as peças se encaixam

Pense em um pedido numa loja online com 10 mil pedidos por dia, espalhada por duas regiões. O pedido entra pela API e passa pelo serviço de Checkout, que chama Pagamento, Estoque e Frete. Cada chamada tem timeout, retry com jitter e disjuntor (resiliência). Como o pedido atravessa três bancos, ele roda como uma saga, e cada passo publica eventos por outbox, com chaves de idempotência para sobreviver a retries (transações distribuídas). Os eventos formam o histórico do pedido, e as telas leem projeções prontas (event sourcing e CQRS). Quem decide qual instância é o líder de cada partição, e onde ficam as configurações, é um cluster de consenso. Se a região principal cair, o tráfego passa para a segunda, dentro do RPO e do RTO combinados (multi-região). Os eventos também alimentam relatórios, por batch e por stream. Tudo isso atrás de autenticação e autorização, e cada decisão registrada num ADR.

![Mapa das peças: Cliente entra em API com autenticação e Checkout, que chama Pagamento, Estoque e Frete com timeout, retry e disjuntor. Abaixo, saga, outbox e idempotência; os eventos vão ao Event store, que alimenta projeções de leitura e batch e stream. No fundo, o cluster de consenso e as regiões A e B ligadas por failover, RPO e RTO.](./img/senior-mapa-das-pecas.png)

<mark>Repare em como cada peça resolve um problema que a anterior cria.</mark> A saga existe porque o banco foi dividido. O outbox existe porque a saga publica eventos. A idempotência existe porque o outbox pode duplicar. E o consenso existe porque, em algum lugar, alguém precisa ser o dono único.

## Quiz: System Design Sênior

Pense na resposta antes de abrir. Cada pergunta aplica um tópico da etapa a um caso novo; se errar, o link leva ao tópico.

<details class="quiz">
<summary><span class="quiz-n">1</span> Por que grupos de consenso, como os do etcd, têm 3 ou 5 nós, e não 4?</summary>

A decisão exige maioria. Com 3 nós, a maioria é 2 e o grupo tolera 1 falha. Com 4, a maioria é 3, e ainda tolera só 1. O quarto nó aumenta o custo sem aumentar a tolerância.

Reveja: [Consenso](01-consenso.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">2</span> Um processo perdeu o lease durante uma pausa longa, voltou achando que ainda era o dono e tentou gravar num arquivo. O que impede o estrago?</summary>

Um fencing token: cada novo dono recebe um número maior, e o recurso recusa pedidos com número menor que o maior já visto. O lease expira sozinho, mas sozinho não protege contra o dono antigo.

Reveja: [Consenso](01-consenso.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">3</span> Reservar passagem, hotel e carro em três serviços diferentes: o carro falhou. Como desfazer sem uma transação que cubra os três?</summary>

Com uma saga: cada passo é uma transação local com uma compensação. Sem carro, cancela o hotel e cancela a passagem. E as compensações precisam ser seguras para repetir.

Reveja: [Transações distribuídas](02-transacoes-distribuidas.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">4</span> O serviço grava o pedido no banco e depois publica "pedido criado" na fila. Às vezes cai entre os dois, e ninguém fica sabendo do pedido. Como resolver?</summary>

Com o outbox: grave o evento numa tabela de saída, na mesma transação do pedido. Um processo separado lê a tabela e publica. Como ele pode publicar duas vezes, o consumidor precisa ser idempotente.

Reveja: [Transações distribuídas](02-transacoes-distribuidas.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">5</span> A auditoria pede o saldo de uma conta em 15 de março de dois anos atrás. Que arquitetura responde isso naturalmente?</summary>

Event sourcing: você guarda os fatos (depositado, sacado), e o estado é derivado deles. Basta reprocessar os eventos até aquela data. Com snapshots, nem é preciso reler desde o começo.

Reveja: [Event sourcing e CQRS](03-event-sourcing-e-cqrs.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">6</span> Uma dependência ficou lenta, e em minutos todos os serviços que a chamam pararam também. Que duas defesas faltaram primeiro?</summary>

Timeouts, para nenhuma chamada prender as threads indefinidamente, e um circuit breaker, para parar de chamar o que está doente e falhar na hora. Bulkheads ajudam a isolar o estrago.

Reveja: [Resiliência](04-resiliencia.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">7</span> Alguém apagou uma tabela por engano. A réplica na outra região salva os dados?</summary>

Não: a replicação copia o erro também. Quem protege contra erro humano é o backup com recuperação a um ponto no tempo. A replicação protege contra a perda de uma região. Um não substitui o outro.

Reveja: [Multi-região e DR](05-multi-regiao-e-dr.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">8</span> Numa entrevista, pedem "projete um encurtador de URL". Qual deve ser o seu primeiro passo?</summary>

Esclarecer os requisitos: o que o sistema faz, o que fica de fora, quantos usuários, que latência. Depois, estime a escala, defina a API e os dados, desenhe o alto nível, aprofunde nos gargalos e discuta trade-offs.

Reveja: [Trade-offs e entrevista](08-trade-offs-e-entrevista.md)

</details>

## Vídeos para estudar

- **"The hardest problem in databases: consensus"**, canal Ben Dicken, cerca de 10 minutos, em inglês. Boa porta de entrada para o tópico 1. https://www.youtube.com/watch?v=Ry2fIFIThP8
- **"Distributed Transactions Explained: 2 Phase Commit vs Saga Pattern"**, canal Hello Interview, cerca de 15 minutos, em inglês. Compara o commit em duas fases e a saga, no estilo de entrevista; combina com o tópico 2. https://www.youtube.com/watch?v=DOFflggE_0Q
- **"Top 5 Microservices Resilience Patterns"**, canal ByteMonk, cerca de 7 minutos, em inglês. Visão geral dos padrões do tópico 4. https://www.youtube.com/watch?v=RfPNuaj5Ax0

## Fontes

1. Martin Kleppmann, "Designing Data-Intensive Applications" (O'Reilly). https://dataintensive.net/
2. Ongaro e Ousterhout, "In Search of an Understandable Consensus Algorithm (Raft)". https://raft.github.io/raft.pdf
3. "Cloud design patterns", Azure Architecture Center (saga, CQRS, event sourcing, circuit breaker, bulkhead). https://learn.microsoft.com/en-us/azure/architecture/patterns/saga
4. Amazon Builders' Library. https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
5. Google SRE Book, "Addressing Cascading Failures". https://sre.google/sre-book/addressing-cascading-failures/
6. Chris Richardson, "Pattern: Saga", microservices.io. https://microservices.io/patterns/data/saga.html
7. Martin Fowler, "CQRS". https://martinfowler.com/bliki/CQRS.html
