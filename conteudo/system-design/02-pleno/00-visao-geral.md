---
titulo: "Pleno: sistemas distribuídos"
etapa: 02 · Pleno
ordem: 0
resumo: "Quando os dados e o tráfego passam do que uma máquina aguenta, entram cópias, partições, filas e limites, e com elas as perguntas sobre consistência, falhas e operação."
tempo_leitura: "7 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Na etapa Júnior, o sistema era uma lanchonete com um balcão: um servidor, um banco, talvez um cache. <mark>Na etapa Pleno, a lanchonete virou uma rede de filiais</mark>. Há várias cozinhas (servidores), vários estoques com cópias do mesmo produto (réplicas), cada filial cuida de uma parte do cardápio (partições), um varal de pedidos liga o caixa à cozinha (filas) e uma catraca na porta evita que um cliente ocupe todas as mesas (rate limiting). O ganho é aguentar mais gente e sobreviver à falha de uma filial. O preço é que as filiais podem discordar entre si, o telefone entre elas pode cair, e ninguém tem uma visão completa e instantânea do todo. Esta etapa ensina a trabalhar nesse mundo.

## O que esta etapa cobre

A etapa tem dez tópicos, agrupados em quatro ideias:

- **Dados em muitas máquinas.** [Replicação](01-replicacao.md) (copiar), [particionamento](02-particionamento.md) (dividir) e [CAP e consistência](03-cap-e-consistencia.md) (o que cada cópia pode prometer). Também [transações e isolamento](06-transacoes-e-isolamento.md), que explica o que o banco garante quando várias operações acontecem ao mesmo tempo.
- **Comunicação e proteção.** [Filas e eventos](04-filas-e-eventos.md) (desacoplar no tempo) e [rate limiting](05-rate-limiting.md) (proteger contra excesso).
- **Estrutura do sistema.** [Monólito e microsserviços](07-monolito-e-microsservicos.md) (como dividir o código e os times), [armazenamento de objetos e CDN](08-armazenamento-de-objetos-e-cdn.md) (arquivos grandes e conteúdo perto do usuário) e [busca](09-busca.md) (achar texto em volumes grandes).
- **Operação.** [Observabilidade e SLOs](10-observabilidade-e-slos.md): como saber se tudo isso está funcionando e quanto de falha é aceitável.

O fio condutor é um só: <mark>**tudo o que era simples em uma máquina vira um problema de coordenação quando há várias**</mark>. Ordem de eventos, "qual é o valor certo?", "quem está vivo?", "o que fazer se a mensagem chegou duas vezes?". Cada tópico trata uma faceta disso.

## O que se espera de alguém neste nível

Uma pessoa **júnior** sabe o que cada peça é (cache, balanceador, banco) e consegue desenhar um sistema com um servidor e um banco. <mark>Uma pessoa **pleno** projeta o sistema que cresce e discute o que pode dar errado</mark>. Uma pessoa **sênior** lida com as falhas difíceis e com a decisão entre alternativas em equipe e em escala (a etapa seguinte). Em termos concretos, para este nível se espera:

- **Escolher entre cópia e divisão.** Saber quando replicar (disponibilidade e leitura) e quando particionar (volume e escrita), e explicar o que cada escolha custa.
- **Explicar o atraso entre cópias.** Descrever lag de replicação, citar as anomalias (ler a própria escrita, leituras que voltam no tempo) e corrigi-las com roteamento de leituras.
- **Escolher a chave de partição.** Comparar range e hash, explicar consistent hashing e reconhecer chaves quentes.
- **Raciocinar com CAP e PACELC.** Dizer, para uma funcionalidade, se ela exige consistência forte ou tolera consistência eventual, e justificar pelo custo para o negócio.
- **Usar quóruns.** Calcular R + W > N e escolher valores para um cenário.
- **Desenhar com filas.** Escolher entre fila, pub/sub e log; explicar entrega pelo menos uma vez, idempotência e dead-letter queue.
- **Proteger a entrada.** Implementar token bucket e janela deslizante e responder 429 com `Retry-After`.
- **Entender transações.** Nomear as anomalias de cada nível de isolamento e escolher o nível para um caso.
- **Dividir um sistema.** Defender um monólito modular ou apontar o ponto certo para extrair um serviço.
- **Operar o que construiu.** Definir SLIs e SLOs, e escolher o que alertar.
- **Estimar e justificar.** Fazer a conta de capacidade do [primeiro tópico](../01-junior/01-o-que-e-system-design.md) e defender o desenho com números.

Um bom teste: dado um problema como "um sistema de reservas de hotel com picos de tráfego", você consegue dizer o que replica, como particiona, onde aceita consistência eventual, onde usa fila e como limita abuso? Se consegue falar sobre cada decisão **e o que perdeu ao tomá-la**, está no nível.

## Ordem sugerida de estudo

A ordem abaixo vai do dado para a rede, depois para a estrutura e por fim para a operação. Os tópicos 1 a 3 formam um bloco: leia-os na sequência.

1. [Replicação](01-replicacao.md): como copiar dados e o que o atraso causa.
2. [Particionamento e consistent hashing](02-particionamento.md): como dividir dados entre máquinas.
3. [CAP, PACELC e modelos de consistência](03-cap-e-consistencia.md): o vocabulário para dizer o que as cópias garantem.
4. [Transações e níveis de isolamento](06-transacoes-e-isolamento.md): o outro lado da consistência, dentro de um banco.
5. [Filas, pub/sub e eventos](04-filas-e-eventos.md): comunicação assíncrona e garantias de entrega.
6. [Rate limiting](05-rate-limiting.md): proteger a entrada do sistema.
7. [Monólito e microsserviços](07-monolito-e-microsservicos.md): como organizar tudo isso em serviços.
8. [Armazenamento de objetos e CDN](08-armazenamento-de-objetos-e-cdn.md): arquivos e conteúdo na borda.
9. [Busca e índice invertido](09-busca.md): consultas de texto em escala.
10. [Observabilidade, SLIs e SLOs](10-observabilidade-e-slos.md): medir, alertar e decidir quanta falha é aceitável.

Quem já trabalha com bancos pode ir direto ao tópico 4 e voltar. Quem vem de aplicações web pode precisar de mais tempo nos três primeiros, que mudam a forma de pensar sobre dados. Dica geral: a cada tópico, escolha um sistema que você conhece (um app de entrega, um banco) e responda "onde isso aparece nele?".

## Como as peças se encaixam

Veja uma loja online que cresceu. O cliente chega por um [load balancer](../01-junior/07-load-balancer.md) que o encaminha a um de vários servidores. Antes de qualquer coisa, o **rate limiting** descarta o tráfego abusivo. O servidor consulta um **cache** e, se não achar, o banco. O banco é **particionado** por cliente em 8 partições, e cada partição tem um líder e duas **réplicas**: a escrita do pedido vai ao líder, e a listagem de produtos lê de réplicas, aceitando **consistência eventual**. Ao finalizar a compra, o sistema grava o pedido (com uma **transação**) e publica um evento em uma **fila**; serviços de e-mail, estoque e nota fiscal o consomem, cada um com **idempotência** e **dead-letter queue**. Fotos dos produtos moram em **armazenamento de objetos** servidas por uma **CDN**, e a barra de busca usa um índice de **busca** alimentado a partir do banco. Tudo isso é medido por **métricas, logs e traces**, com SLOs que dizem o que "funcionando" significa.

![Arquitetura de uma loja online: Cliente, CDN, rate limiter e load balancer levam a 3 servidores de aplicação, que usam cache Redis, banco particionado (8 partições, cada uma com 1 líder e 2 réplicas, índice de busca derivado) e fila de eventos com consumidores de e-mail, estoque e nota fiscal, cada um com DLQ. Uma faixa de observabilidade cobre tudo; cada bloco traz o número do tópico que o explica.](./img/visao-geral-pleno.png)

Repare em como as decisões se influenciam. <mark>Particionar cria a pergunta das transações entre partições. Replicar cria o lag que o CAP descreve.</mark> Filas introduzem duplicatas, e a resposta é a idempotência. Nenhuma escolha é isolada, e é isso que se treina nesta etapa.

## Quiz: System Design Pleno

Pense na resposta antes de abrir. Cada pergunta aplica um tópico da etapa a um caso novo; se errar, o link leva ao tópico.

<details class="quiz">
<summary><span class="quiz-n">1</span> A Ana muda a foto do perfil, recarrega a página e vê a foto antiga. O banco tem um líder e réplicas de leitura. O que aconteceu, e como resolver?</summary>

A leitura caiu numa réplica atrasada (lag de replicação). A garantia que resolve é ler as próprias escritas: por um tempo depois de escrever, as leituras dessa pessoa vão para o líder.

Reveja: [Replicação](01-replicacao.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">2</span> Seu cluster usa hash(chave) % 4 para escolher a máquina. Ao adicionar a quinta, quase todos os dados precisaram mudar de lugar. Que alternativa evita isso?</summary>

O consistent hashing: as máquinas ficam num anel, e uma máquina nova só pega o trecho logo antes dela, cerca de 1/N das chaves. Nós virtuais equilibram a distribuição.

Reveja: [Particionamento](02-particionamento.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">3</span> A rede entre duas regiões cai. A região A pode aceitar um saque sem confirmar com a B, ou recusar. Que teorema descreve essa escolha, e como decidir?</summary>

O CAP: durante uma partição, escolha entre consistência e disponibilidade. Decida por operação, pelo que o negócio tolera: um saque tende a recusar; um feed tende a responder com dado um pouco velho.

Reveja: [CAP e consistência](03-cap-e-consistencia.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">4</span> O consumidor de uma fila processa "cobrar pedido 77", cai antes de confirmar e recebe a mensagem de novo. Como evitar a cobrança dupla?</summary>

A entrega é pelo menos uma vez, então o consumidor precisa ser idempotente: gravar pelo identificador do pedido, e ignorar o que já foi processado. Exatamente uma vez é um efeito, não uma garantia da fila.

Reveja: [Filas e eventos](04-filas-e-eventos.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">5</span> Com uma janela fixa de 100 pedidos por minuto, um cliente manda 100 aos 59 s e mais 100 aos 61 s. O que aconteceu, e que algoritmo evita?</summary>

O efeito de borda: 200 pedidos em 2 segundos, e as duas janelas acham que está tudo bem. A janela deslizante resolve; o token bucket permite rajadas controladas e é o padrão da indústria.

Reveja: [Rate limiting](05-rate-limiting.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">6</span> Duas médicas de plantão, ao mesmo tempo, conferem que há outra e pedem para sair. As duas saem. Nenhuma linha foi sobrescrita. Que anomalia é essa?</summary>

Write skew: cada transação decide algo válido sozinha e escreve em linhas diferentes, e o conjunto viola uma regra. Defenda-se travando o que vai decidir (SELECT ... FOR UPDATE) ou usando Serializable com retry.

Reveja: [Transações e isolamento](06-transacoes-e-isolamento.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">7</span> Uma startup de três pessoas quer começar com 12 microsserviços "para escalar depois". O que você recomenda?</summary>

Um monólito, de preferência modular. Microsserviços custam em rede, consistência de dados e operação, e cinco serviços em cadeia a 99,9% dão só 99,5%. Divida quando a dor de coordenar times e deploys for maior que a dor da rede.

Reveja: [Monólito e microsserviços](07-monolito-e-microsservicos.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">8</span> Você publicou um novo logo.png, mas os usuários continuam vendo o antigo por dias, por causa da CDN. Como evitar isso nas próximas vezes?</summary>

Mude o nome quando o conteúdo mudar: logo.a1b2c3.png, com um hash do conteúdo no nome. Arquivo novo, nome novo, e nada velho para invalidar. Assim dá para usar um cache longo, de um ano.

Reveja: [Objetos e CDN](08-armazenamento-de-objetos-e-cdn.md)

</details>

## Vídeos para estudar

- **"CAP Theorem Simplified"**, canal ByteByteGo, em inglês. Explicação visual e curta de um dos conceitos centrais da etapa; serve como aquecimento antes do tópico de consistência. https://www.youtube.com/watch?v=BHqjEjzAicA
- **"Consistent Hashing | Algorithms You Should Know #1"**, canal ByteByteGo, em inglês. Apresenta a técnica que sustenta o particionamento em sistemas como Dynamo e Cassandra. https://www.youtube.com/watch?v=UF9Iqmg94tk
- **"Apache Kafka Fundamentals You Should Know"**, canal ByteByteGo, em inglês. Introdução aos conceitos de log de eventos, tópicos e partições, ligados ao tópico de filas. https://www.youtube.com/watch?v=-RDyEFvnTXI

## Fontes

1. Martin Kleppmann, *Designing Data-Intensive Applications* (O'Reilly, 2017), a referência principal desta etapa. https://dataintensive.net/
2. System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
3. Azure Architecture Center, catálogo de padrões de nuvem, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/
4. Amazon Builders' Library, Amazon Web Services. https://aws.amazon.com/builders-library/
5. DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP 2007. https://www.amazon.science/publications/dynamo-amazons-highly-available-key-value-store
6. Google SRE Book, "Site Reliability Engineering", Google. https://sre.google/books/
