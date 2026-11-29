---
titulo: "Particionamento e consistent hashing"
etapa: 02 · Pleno
ordem: 2
resumo: "Particionar é dividir os dados entre várias máquinas para passar do limite de uma só; o desafio é decidir quem guarda o quê sem sobrecarregar ninguém e sem embaralhar tudo quando uma máquina entra ou sai."
tempo_leitura: "13 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Particionar (também chamado de sharding) é dividir um conjunto grande de dados em pedaços e entregar cada pedaço a uma máquina diferente. Pense em uma biblioteca com 3 milhões de livros: em vez de um prédio gigante, você abre quatro filiais e define uma regra para saber em qual filial está cada livro (por exemplo, pela primeira letra do título). Um leitor aplica a regra e vai direto à filial certa. O trabalho do engenheiro é escolher uma regra que distribua os livros por igual, que continue funcionando quando uma quinta filial abrir, e que não mande 90% dos leitores para a mesma porta.

## Por que isso importa

[Replicação](01-replicacao.md) copia os mesmos dados em várias máquinas. Isso ajuda com disponibilidade e leituras, mas cada cópia continua tendo tudo. Quando os dados não cabem em um disco, ou as escritas passam do que um líder aguenta, copiar não basta. É preciso dividir.

Exemplo: uma rede social com 500 milhões de usuários e 2 KB por perfil tem cerca de 1 TB só de perfis, sem contar posts. Um servidor sozinho tem limites de disco, memória e CPU para escritas. Dividir os usuários em 20 partições de 50 GB deixa cada máquina com folga, e as escritas se espalham por 20 líderes em vez de um.

A palavra "partição" muda de nome conforme o sistema: *shard* (MongoDB, Elasticsearch), *region* (HBase), *vnode* (Cassandra), *tablet* (Bigtable). A ideia é a mesma [1].

## Como funciona

### O objetivo: espalhar dados e carga por igual

Uma partição boa é aquela que recebe uma fatia justa dos dados **e** do tráfego. Se uma partição fica com muito mais que as outras, ela é uma **partição quente** (hot spot), e o sistema inteiro passa a ser tão rápido quanto essa máquina sobrecarregada. Todas as técnicas abaixo existem para evitar isso.

### Estratégia 1: por intervalo (range)

Cada partição fica com uma faixa contínua de chaves, como nos volumes de uma enciclopédia: A a C, D a G, e assim por diante. Bigtable e HBase usam essa ideia [1].

Vantagem: **consultas por faixa são baratas**. "Todos os pedidos entre 1 e 10 de março" cai em uma ou duas partições vizinhas, porque as chaves vizinhas ficam juntas.

Desvantagem: **risco de partição quente**. Se a chave é a data do pedido, todas as escritas de hoje vão para a mesma partição (a do mês atual), e as outras ficam ociosas. A correção usual é compor a chave: em vez de só a data, usar `loja_id` + data, espalhando as escritas entre lojas.

### Estratégia 2: por hash

Aplique uma função de hash à chave e use o resultado para escolher a partição. Uma função de hash é uma máquina que transforma qualquer texto em um número aparentemente aleatório, sempre o mesmo para a mesma entrada. Chaves vizinhas como `user:1` e `user:2` caem em lugares totalmente diferentes, o que espalha a carga muito bem.

O custo é o inverso do range: **você perde a ordem**. "Todos os usuários com ID entre 1000 e 2000" precisa consultar todas as partições. Cassandra resolve parte disso com uma chave composta: o primeiro componente (chave de partição) passa por hash, e os demais ficam ordenados dentro da partição [1].

A versão mais simples é `partição = hash(chave) % N`, onde N é o número de máquinas. Parece boa, e tem um problema grave.

### O problema do `hash % N`

Com 3 máquinas, a chave `user:42` vai para `hash(...) % 3`. Quando você adiciona uma quarta máquina, a conta vira `% 4`, e **quase todas as chaves mudam de lugar**. Mover 75% dos dados por causa de uma máquina nova gera uma enxurrada de tráfego e deixa o cache vazio de uma vez. Veja a medição no código mais abaixo.

### Consistent hashing (hashing consistente)

A técnica foi proposta por Karger e colegas no MIT em 1997 para distribuir cache entre servidores [2], e depois adotada em sistemas como o Dynamo [3]. A intuição é um relógio:

1. Imagine um **anel** (círculo) numerado de 0 a 2³² − 1, como um mostrador de relógio.
2. Cada **máquina** é colocada no anel no ponto dado pelo hash do seu nome.
3. Cada **chave** também recebe uma posição, pelo hash da chave.
4. A chave pertence à **primeira máquina encontrada andando no sentido horário** a partir da sua posição.

Quando uma máquina nova entra, ela ocupa um ponto do anel e passa a ser dona só do trecho entre ela e a máquina anterior. **Somente as chaves desse trecho mudam de dono**. As demais ficam onde estão. Em média, só cerca de 1/N das chaves se move (25% ao passar de 3 para 4 máquinas, contra 75% do `hash % N`). Quando uma máquina cai, só as chaves dela vão para a vizinha seguinte.

<!-- diagrama: anel-consistent-hashing — Um círculo representando o anel de hash, com as máquinas A, B e C marcadas como pontos no círculo e, ao redor, chaves como pontos menores (k1 a k8). Setas curtas no sentido horário ligam cada chave à primeira máquina que ela encontra. Em seguida, a máquina D é inserida entre A e B, destacada em dourado, e apenas as chaves do arco entre A e D (k3 e k4) mudam de dono para D; as outras chaves mantêm a cor. Legenda: "75% mudam com hash % N, só ~25% com anel". -->

#### Nós virtuais (vnodes)

Com poucos pontos no anel, os trechos saem desiguais: uma máquina pode ficar dona de 40% do anel e outra de 10%. A solução é dar a cada máquina **muitos pontos**, por exemplo 100 ou 200, espalhados pelo anel (os nós virtuais). Com muitos pontos, a lei dos grandes números equilibra a distribuição. E como uma máquina potente pode receber mais vnodes que uma fraca, o esquema também acomoda hardware desigual. O Dynamo discute exatamente esse refinamento [3].

### Chaves quentes (hot keys)

Hash espalha bem **chaves diferentes**, mas não resolve uma **única chave** muito popular. Se um perfil de celebridade recebe 100 mil leituras por segundo, a partição dele derrete, não importa quão bom seja o hash.

Soluções típicas:

- **Cache na frente**: a maioria das leituras da celebridade nem chega ao banco (veja [cache](../01-junior/05-cache.md)).
- **Dividir a chave** (salting): para uma chave quente conhecida, escrever em `celeb:42#0` até `celeb:42#9`, com um sufixo aleatório. As escritas se espalham em 10 partições; para ler, a aplicação consulta as 10 e junta o resultado. Troca-se leitura mais cara por escrita distribuída [1].
- **Réplicas extras só para as partições quentes**, via [replicação](01-replicacao.md).

O ponto de atenção é que um sistema sem tratamento de chave quente funciona no teste e quebra no dia de pico.

### Rebalanceamento: mover dados sem parar o sistema

Quando a carga cresce ou uma máquina entra ou sai, partições precisam mudar de dono. O rebalanceamento tem requisitos: continuar atendendo leituras e escritas, mover o mínimo de dados e não saturar a rede. Estratégias [1]:

- **Número fixo de partições.** Crie muito mais partições que máquinas (por exemplo, 1.000 partições para 10 máquinas). Ao entrar uma máquina nova, ela "rouba" algumas partições inteiras das outras; nenhuma partição é dividida. O Redis Cluster usa essa ideia: o espaço de chaves é dividido em 16.384 *hash slots*, e a chave pertence ao slot `CRC16(chave) mod 16384`, cada slot sendo atribuído a um nó [4]. Elasticsearch e Couchbase também fixam o número de partições na criação.
- **Partições dinâmicas.** Uma partição que cresce demais (por exemplo, passa de 10 GB) é dividida em duas, e uma que encolhe é fundida. O HBase e o MongoDB fazem isso em bases particionadas por intervalo.
- **Proporcional ao número de máquinas.** O Cassandra mantém um número fixo de vnodes por máquina, então a quantidade de partições cresce com o cluster.

Rebalancear automaticamente é arriscado: mover terabytes durante um pico de tráfego pode piorar o problema, e uma máquina lenta confundida com uma máquina morta pode disparar uma cascata. Por isso, muitos sistemas sugerem que um humano aprove o rebalanceamento.

### Como o cliente descobre onde está a chave (roteamento)

Três abordagens: o cliente pode contatar qualquer nó, e este o redireciona (modelo do Cassandra e do Redis Cluster, com nós que se informam sobre quem tem o quê, o chamado *gossip*); um **roteador** central conhece o mapa (como o `mongos` do MongoDB); ou o cliente conhece o mapa e fala direto com o nó certo. Um serviço de coordenação como o ZooKeeper costuma guardar o mapa oficial [1].

### Índices secundários e transações entre partições

Particionar pela chave primária facilita buscas por ela. Mas e uma busca como "usuários da cidade X"? Há duas opções [1]:

- **Índice local**: cada partição indexa só os próprios dados. A escrita é barata, mas a busca precisa perguntar a todas as partições e juntar as respostas (scatter-gather).
- **Índice global**: um índice único particionado por outro critério. A leitura é barata, mas cada escrita pode tocar várias partições.

Do mesmo modo, uma transação que mexe em dados de duas partições deixa de ser simples. Esse é o ponto de partida das [transações distribuídas](../03-senior/02-transacoes-distribuidas.md), assunto de nível sênior. Por isso, a boa escolha da chave de partição tenta manter juntos os dados que são usados juntos (por exemplo, todos os pedidos e itens de um mesmo cliente na mesma partição).

## Na prática

### Sem código

Faça com uma planilha. Em uma coluna, escreva 20 nomes de clientes. Atribua a cada nome um número fingindo ser o hash (por exemplo, o número de letras, ou pegue os últimos dígitos de um número de telefone). Em uma segunda coluna, calcule `número % 3` e, em uma terceira, `número % 4`. Compare as duas colunas: conte em quantas linhas a máquina mudou. Você verá que a maioria muda, e é isso que o `hash % N` faz. Depois desenhe um círculo em papel, marque três máquinas e algumas chaves, ande no sentido horário para achar o dono de cada uma, adicione uma quarta máquina e veja que só as chaves de um arco mudam.

### Com código

O código abaixo implementa um anel de consistent hashing com nós virtuais em Python puro, compara com `hash % N` e mostra o efeito do número de vnodes no equilíbrio. Usa 10 mil chaves.

```python
import hashlib, bisect

def h(s):  # hash estável de 32 bits
    return int(hashlib.md5(s.encode()).hexdigest(), 16) % (2**32)

chaves = [f"user:{i}" for i in range(10000)]

# 1) hash(chave) % N: ao passar de 3 para 4 nós, quanto muda de lugar?
mov = sum(1 for k in chaves if h(k) % 3 != h(k) % 4)
print(f"hash % N     : {mov/len(chaves):.0%} das chaves mudam de nó (3 -> 4 nós)")

# 2) consistent hashing com nós virtuais
class Anel:
    def __init__(self, nos, vnodes=100):
        self.vnodes = vnodes
        self.anel = []  # lista ordenada de (posição, nó)
        for n in nos: self.add(n)
    def add(self, no):
        for i in range(self.vnodes):  # cada nó ocupa vários pontos do anel
            bisect.insort(self.anel, (h(f"{no}#{i}"), no))
    def dono(self, chave):
        pos = h(chave)
        # primeiro ponto do anel a partir de pos, dando a volta se passar do fim
        i = bisect.bisect(self.anel, (pos, "")) % len(self.anel)
        return self.anel[i][1]

a = Anel(["A", "B", "C"])
antes = {k: a.dono(k) for k in chaves}
a.add("D")
depois = {k: a.dono(k) for k in chaves}
mov = sum(1 for k in chaves if antes[k] != depois[k])
print(f"consistent   : {mov/len(chaves):.0%} das chaves mudam (3 -> 4 nós, ideal 25%)")
print("todas as que mudaram foram para D?", all(depois[k]=="D" for k in chaves if antes[k]!=depois[k]))

# 3) equilíbrio: poucos vnodes vs muitos
for v in (1, 10, 200):
    r = Anel(["A","B","C","D"], vnodes=v)
    cont = {}
    for k in chaves: cont[r.dono(k)] = cont.get(r.dono(k),0)+1
    print(f"vnodes={v:<3}:", dict(sorted(cont.items())))
```

Saída real:

```
hash % N     : 75% das chaves mudam de nó (3 -> 4 nós)
consistent   : 28% das chaves mudam (3 -> 4 nós, ideal 25%)
todas as que mudaram foram para D? True
vnodes=1  : {'A': 3102, 'B': 1037, 'C': 2987, 'D': 2874}
vnodes=10 : {'A': 1790, 'B': 1500, 'C': 3242, 'D': 3468}
vnodes=200: {'A': 2640, 'B': 2375, 'C': 2436, 'D': 2549}
```

Três leituras. Primeiro, o `hash % N` move 75% das chaves, o consistent hashing move 28% (perto do ideal de 25%). Segundo, **todas** as chaves que mudaram foram para a máquina nova, D: nenhuma troca entre máquinas antigas. Terceiro, com 1 vnode por máquina a distribuição é bem desigual (B ficou com 1.037 chaves e A com 3.102), e com 200 vnodes cada máquina fica perto das 2.500 esperadas.

## Decisões e trade-offs

- **Range ou hash.** Se você faz muitas consultas por faixa (séries temporais, listagens ordenadas), range. Se o foco é espalhar carga de leituras e escritas por chave, hash. Muitos sistemas misturam: hash no primeiro nível, ordem dentro da partição.
- **Escolha da chave de partição.** É a decisão mais importante, e a mais difícil de mudar depois. Ela deve ter alta cardinalidade (muitos valores distintos), distribuir o tráfego por igual e manter juntos os dados lidos juntos. `user_id` costuma ser boa para dados de usuário; `país` costuma ser péssima (um país domina).
- **Só particione quando precisar.** Particionar traz buscas entre partições, transações complicadas e operação mais difícil. Primeiro esgote opções mais simples: índices melhores, cache, réplicas de leitura e máquina maior (veja [escalabilidade](../01-junior/06-escalabilidade.md)).
- **Quantas partições.** Muitas pequenas facilitam o rebalanceamento, mas cada uma tem custo fixo de gerência. Poucas e grandes são difíceis de mover.
- **O que se espera de cada nível.** Júnior: saber o que é sharding. Pleno: comparar range e hash, explicar o anel e os vnodes e dar um exemplo de chave quente. Sênior: escolher a chave de partição com base nos padrões de acesso, planejar rebalanceamento e saber quando não particionar.

## Erros comuns

- Particionar por uma chave monotônica (data, ID auto-incremental) em um sistema por intervalo e criar uma partição quente na escrita.
- Usar `hash(chave) % N` sem plano para crescer o cluster.
- Confiar que o hash resolve chaves quentes: uma celebridade ainda derruba uma partição.
- Escolher uma chave por conveniência do cadastro (por exemplo, `país`) e descobrir tarde que a carga é desigual.
- Esquecer as consultas que cruzam partições e descobrir que a tela mais usada precisa tocar todas elas.

## Resumo para fixar

- Particionar divide os dados entre máquinas para passar o limite de uma só; replicar copia, particionar divide.
- Range preserva ordem e facilita faixas, mas favorece partições quentes; hash espalha, mas perde a ordem.
- `hash % N` move quase tudo ao mudar N; o anel de consistent hashing move só cerca de 1/N das chaves.
- Nós virtuais equilibram o anel e permitem máquinas de capacidades diferentes.
- Chave quente é um problema de uma chave só, e exige cache, divisão da chave ou réplicas extras.

## Para ir além

- **Rendezvous hashing.** Alternativa ao anel: para cada chave, calcula-se uma pontuação por máquina e escolhe-se a maior. Também move só cerca de 1/N das chaves ao mudar N, com implementação mais simples; a contrapartida é calcular N pontuações por consulta.
- **Jump consistent hash.** Algoritmo do Google que atribui chaves a N "baldes" numerados sem usar memória, mas só permite crescer ou encolher o final da lista de baldes (não remover um balde do meio) [8].
- **Hash slots versus anel.** O Redis Cluster não usa anel: fixa 16.384 slots e move slots inteiros [4].
- **Particionamento no Azure Architecture Center.** O padrão "Sharding" descreve as estratégias de lookup, range e hash e os critérios de escolha [6].
- **Particionamento de fila e log.** O Kafka particiona tópicos por chave, ordenando só dentro de cada partição, o que liga este tópico a [filas e eventos](04-filas-e-eventos.md).

## Como estudar

1. Leia o capítulo 6 ("Partitioning") de *Designing Data-Intensive Applications* [1].
2. Leia a seção 4.2 do paper do Dynamo, que explica o anel e os nós virtuais [3].
3. Exercício: rode o código desta página e mude a quantidade de nós de 3 para 10, adicionando um 11º nó. Resultado esperado: cerca de 9% das chaves se movem (1/11), contra mais de 90% com `hash % N`. Depois dê 400 vnodes ao nó A e 100 aos outros e veja A ficar com quase o dobro de chaves, como se tivesse mais capacidade.
4. Escolha um app que você usa (um e-commerce, por exemplo) e responda: qual seria a chave de partição dos pedidos? Quais telas fariam consulta em todas as partições?

## Vídeos para estudar

- **"Consistent Hashing | Algorithms You Should Know #1"**, canal ByteByteGo, em inglês. Introdução ao anel de hashing consistente, para quem quer rever a ideia com animações. https://www.youtube.com/watch?v=UF9Iqmg94tk
- **"Consistent Hashing: Easy Explanation for System Design Interviews"**, canal Hello Interview, em inglês. Pelo título, explica o tema com foco em entrevistas de system design. https://www.youtube.com/watch?v=vccwdhfqIrI
- **"O que é DB Sharding?"**, canal Augusto Galego, em português. Introdução em português ao sharding de bancos de dados. https://www.youtube.com/watch?v=Um7XlWJsPxw
- **"Partição de dados em 5 minutos"**, canal Jonathan Moura, cerca de 5 minutos, em português. Resumo rápido, bom para revisar antes do capítulo do livro. https://www.youtube.com/watch?v=z5vFHHOK0yA

## Conecta com

- [Bancos de dados](../01-junior/04-bancos-de-dados.md): índices e modelagem, que influenciam a escolha da chave.
- [Escalabilidade](../01-junior/06-escalabilidade.md): vertical versus horizontal; particionar é a forma horizontal de escalar dados.
- [Cache](../01-junior/05-cache.md): primeira defesa contra chaves quentes.
- [Load balancer](../01-junior/07-load-balancer.md): distribui requisições entre servidores sem estado; aqui distribuímos dados com estado.
- [Replicação](01-replicacao.md): cada partição costuma ter suas próprias réplicas.
- [Filas e eventos](04-filas-e-eventos.md): partições em logs como o Kafka.
- [Transações distribuídas](../03-senior/02-transacoes-distribuidas.md): o que acontece quando uma operação cruza partições.

## Fontes

1. Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 6, "Partitioning" (O'Reilly, 2017). https://dataintensive.net/
2. Karger et al., "Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web", STOC 1997. https://dl.acm.org/doi/10.1145/258533.258660
3. DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP 2007. https://www.amazon.science/publications/dynamo-amazons-highly-available-key-value-store
4. "Scale with Redis Cluster", documentação do Redis (16.384 hash slots, CRC16). https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/
5. "Scalability" e "Sharding", System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
6. "Sharding pattern", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/sharding
7. Apache Cassandra, "Dynamo" (particionamento com vnodes). https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html
8. Lamping e Veach, "A Fast, Minimal Memory, Consistent Hash Algorithm" (Google, 2014). https://arxiv.org/abs/1406.2294
