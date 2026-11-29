---
titulo: "Consenso e eleição de líder"
etapa: 03 · Sênior
ordem: 1
resumo: "Consenso é como vários computadores, sujeitos a falhas e a rede instável, combinam um único valor ou líder; o Raft resolve isso com termos, votos de maioria e um log replicado."
tempo_leitura: "14 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Consenso é o problema de fazer vários computadores concordarem sobre uma única decisão, mesmo quando alguns quebram e a rede perde ou atrasa mensagens. Pense num grupo de cinco amigos que precisa escolher o restaurante por mensagem de celular: alguns ficam sem sinal, outros respondem tarde, e ninguém pode "ver" a tela do outro. A regra que funciona é simples: só vale a escolha que a maioria (3 de 5) confirmou. Dois grupos separados nunca conseguem formar maioria ao mesmo tempo, então nunca há duas decisões em conflito. É isso que algoritmos como Raft e Paxos fazem, e é o que está por baixo de coisas como o etcd, o ZooKeeper e o Consul.

## Por que isso importa

No tópico de [replicação](../02-pleno/01-replicacao.md) você viu o modelo líder-seguidor: um servidor aceita as escritas e os outros copiam. Ficou uma pergunta em aberto: quem decide quem é o líder, e o que acontece quando o líder some? Se uma pessoa decide à mão, o sistema fica fora do ar até ela acordar. Se cada servidor decide sozinho, dois deles podem se achar líder ao mesmo tempo. Isso se chama **split brain** (cérebro dividido): dois "líderes" aceitam escritas diferentes, e os dados divergem de um jeito difícil de consertar.

Exemplo numérico. Uma loja usa 3 servidores: A (líder), B e C. A rede entre A e os outros cai por 30 segundos. B e C elegem B e aceitam pedidos, mas A também continua aceitando. Com 10 pedidos por segundo divididos entre os dois lados, são 150 pedidos de cada lado e dois estoques que não batem. O consenso impede isso.

Ele aparece em eleição de líder, guarda de configuração (etcd, ZooKeeper), travas distribuídas e bancos de consistência forte como o Spanner. Você raramente implementa o algoritmo: usa um serviço que o implementa e precisa entender seus custos.

## Como funciona

### Por que é difícil

Num único computador, "decidir" é uma instrução. Entre vários, mensagens atrasam ou somem (você não sabe se o outro caiu, está lento ou a rede falhou), nós falham a qualquer momento e não há relógio compartilhado confiável.

Um resultado teórico famoso (FLP, 1985) mostra que, numa rede totalmente assíncrona, nenhum algoritmo garante terminar sempre. Na prática, usam-se **timeouts**: o algoritmo nunca decide errado, mas pode demorar a decidir quando a rede está ruim.

### A ideia central: maioria (quórum)

Um **quórum** é a quantidade mínima de nós que precisa concordar. Para consenso, usa-se a maioria: com N nós, são necessários N/2 + 1 (arredondando para baixo N/2). A conta fundamental: duas maiorias sempre se sobrepõem em pelo menos um nó. Esse nó em comum é a "memória" que impede duas decisões conflitantes.

| Nós (N) | Maioria | Falhas toleradas |
| --- | --- | --- |
| 3 | 2 | 1 |
| 5 | 3 | 2 |
| 7 | 4 | 3 |

Por isso clusters de consenso têm número ímpar de nós. Com 4 nós a maioria é 3, e você tolera só 1 falha, o mesmo que com 3 nós, pagando por um servidor a mais. O quórum é o mesmo conceito que você viu em [CAP e consistência](../02-pleno/03-cap-e-consistencia.md) (R + W > N), aplicado à escolha de líder e à confirmação de escritas.

### Raft passo a passo

O Raft foi criado por Diego Ongaro e John Ousterhout (Stanford) com um objetivo explícito: ser mais fácil de entender que o Paxos, o algoritmo anterior e famoso por ser difícil [1]. Ele divide o problema em três partes: eleição de líder, replicação do log e segurança. Vamos por cada uma.

**Os papéis.** Cada nó está sempre em um de três estados:

- **Seguidor (follower):** passivo. Só responde a pedidos do líder e de candidatos.
- **Candidato (candidate):** um seguidor que não ouviu o líder e quer virar líder.
- **Líder (leader):** recebe todas as escritas dos clientes e as replica nos seguidores.

**Termos.** O tempo no Raft é cortado em **termos**, numerados 1, 2, 3 e assim por diante. Um termo é um "mandato": começa com uma eleição e, se ela der certo, tem exatamente um líder até acabar. Todo nó guarda o número do termo atual, e toda mensagem carrega esse número. Se um nó vê um termo maior que o seu, ele atualiza e volta a ser seguidor. Se vê um termo menor, ignora a mensagem: ela vem de um líder obsoleto. O termo funciona como um relógio lógico que desempata quem está atualizado.

**Eleição, passo a passo.**

1. O líder envia **heartbeats** (batimentos: mensagens curtas e vazias) para os seguidores, de tempos em tempos, só para dizer "estou vivo".
2. Cada seguidor tem um **timeout de eleição**, sorteado entre um intervalo (o paper usa algo como 150 a 300 ms [1]). Se ele passa esse tempo sem ouvir o líder, assume que o líder caiu.
3. O seguidor vira candidato: soma 1 ao seu termo, vota em si mesmo e envia pedidos de voto (RequestVote) a todos os outros.
4. Cada nó vota em **no máximo um candidato por termo**, em ordem de chegada.
5. Quem junta votos de maioria vira líder e manda heartbeats imediatamente, para impedir novas eleições.
6. Se ninguém juntar maioria (dois candidatos empataram os votos), o termo termina sem líder, e outro timeout aleatório dispara uma nova eleição. O sorteio do timeout serve justamente para que os candidatos raramente empatem de novo.

Veja a simulação abaixo, em Python simples, com 5 nós (A a E) e uma partição de rede. Ela não replica log, só mostra termos, votos e maioria.

```python
class No:
    def __init__(self, nome):
        self.nome = nome
        self.termo = 0          # "mandato" atual
        self.votou_em = None    # em quem votou neste termo
        self.estado = "seguidor"

def eleicao(candidato, todos, vivos):
    """Candidato sobe o termo, vota em si e pede votos aos outros."""
    candidato.termo += 1
    candidato.estado = "candidato"
    candidato.votou_em = candidato.nome
    votos = 1
    for n in todos:
        if n is candidato or n.nome not in vivos:
            continue
        # regra: um voto por termo; termo maior faz o outro atualizar
        if n.termo < candidato.termo:
            n.termo = candidato.termo
            n.votou_em = None
        if n.votou_em is None:
            n.votou_em = candidato.nome
            votos += 1
    maioria = len(todos) // 2 + 1
    print(f"{candidato.nome} pede votos no termo {candidato.termo}: {votos}/{len(todos)} (maioria = {maioria})")
    if votos >= maioria:
        candidato.estado = "LIDER"
        print(f"  -> {candidato.nome} eleito lider do termo {candidato.termo}")
        return True
    print("  -> sem maioria, continua sem lider")
    return False

nos = [No("A"), No("B"), No("C"), No("D"), No("E")]
vivos = {"A", "B", "C", "D", "E"}
print("Cluster de 5 nos, todos vivos")
eleicao(nos[0], nos, vivos)
print("\nO lider A cai. Sobram 4 nos.")
vivos.discard("A")
eleicao(nos[1], nos, vivos)
print("\nParticao: B e C ficam isolados dos outros (so 2 nos juntos)")
vivos = {"B", "C"}
for n in nos: n.votou_em = None
eleicao(nos[2], nos, vivos)
print("\nO outro lado da particao tem D, E e A (3 de 5)")
vivos = {"A", "D", "E"}
eleicao(nos[3], nos, vivos)
```

Saída:

```
Cluster de 5 nos, todos vivos
A pede votos no termo 1: 5/5 (maioria = 3)
  -> A eleito lider do termo 1

O lider A cai. Sobram 4 nos.
B pede votos no termo 2: 4/5 (maioria = 3)
  -> B eleito lider do termo 2

Particao: B e C ficam isolados dos outros (so 2 nos juntos)
C pede votos no termo 3: 2/5 (maioria = 3)
  -> sem maioria, continua sem lider

O outro lado da particao tem D, E e A (3 de 5)
D pede votos no termo 3: 3/5 (maioria = 3)
  -> D eleito lider do termo 3
```

Leia o resultado assim. Com 4 nós vivos, a maioria de 5 (3 votos) ainda é alcançável, e o cluster sobrevive à queda do líder. Na partição, o lado com 2 nós nunca consegue 3 votos, então não elege ninguém e, mais importante, não aceita escritas. O lado com 3 nós elege um líder e segue funcionando. Não existe cenário com dois líderes no mesmo termo: nenhum split brain.

<!-- diagrama: raft-eleicao-particao — cinco círculos A, B, C, D, E em linha, com uma linha vertical tracejada separando B e C (esquerda, rótulo "2 de 5: sem maioria, não escreve") de A, D e E (direita, rótulo "3 de 5: maioria"). D tem coroa dourada e o texto "líder, termo 3". Abaixo, uma linha do tempo com termos 1 (A líder), 2 (B líder) e 3 (D líder), e o destaque dourado só no lado da maioria. -->

**Replicação do log.** Depois de eleito, o líder cuida das escritas. O **log** é uma lista ordenada de comandos ("definir x = 5", "criar pedido 123"). Todos os nós aplicam os mesmos comandos na mesma ordem e chegam ao mesmo estado (a ideia de "máquina de estados replicada").

1. O cliente envia um comando ao líder, que o acrescenta ao seu log com o termo e a posição.
2. O líder envia a entrada aos seguidores (AppendEntries, a mesma mensagem dos heartbeats).
3. Cada seguidor grava em disco e responde.
4. Quando a **maioria** (contando o líder) gravou, a entrada está **confirmada**: o líder a aplica e responde ao cliente. Os seguidores a aplicam na mensagem seguinte.

Duas consequências: a latência de escrita vem da rede entre os nós mais rápidos que formam a maioria, e um seguidor lento ou morto não trava o sistema.

**Segurança.** O Raft impõe uma regra: um nó só vota em candidato cujo log esteja pelo menos tão atualizado quanto o seu. Toda entrada confirmada está na maioria, e toda eleição precisa de maioria, então algum votante tem a entrada e só vota em quem também a tem. O novo líder sempre possui tudo o que foi confirmado.

### E o líder antigo, que não sabe que perdeu?

No cenário do início, A foi isolado, B virou líder no termo 2 e A ainda acha que lidera o termo 1. Quando A tenta replicar uma escrita, não consegue maioria, então ela nunca é confirmada. Quando a rede volta, A vê o termo 2, reconhece que está obsoleto e vira seguidor, descartando o que não foi confirmado. O termo é o carimbo que derruba líderes velhos.

O furo que sobra: A pode responder a leituras com dado velho antes de descobrir a verdade. Por isso o líder confirma a liderança com a maioria antes de ler, ou usa leases.

### Leases e fencing tokens

Muitas vezes você só quer uma **trava distribuída**: "só um worker processa o relatório mensal". O jeito comum é um **lease** (arrendamento): o worker pega a trava por 30 segundos e precisa renová-la. Se morrer, a trava expira e outro assume.

O perigo: o worker 1 pega o lease, entra numa pausa longa (coleta de lixo da JVM, o sistema operacional suspendendo o processo, rede lenta), o lease expira, o worker 2 pega e escreve, e então o worker 1 acorda achando que ainda tem a trava e escreve também. Dois donos ao mesmo tempo.

Martin Kleppmann descreve a solução: o **fencing token** (token de cerca) [3]. A cada vez que a trava é concedida, o serviço de trava devolve um número que só cresce (33, depois 34...). O cliente envia esse número em toda escrita ao recurso protegido, e o recurso rejeita qualquer escrita com número menor do que o maior que já viu.

1. Worker 1 recebe a trava com token 33 e pausa.
2. O lease expira. Worker 2 recebe a trava com token 34 e escreve com token 34. O recurso registra: "maior visto, 34".
3. Worker 1 acorda e escreve com token 33. O recurso rejeita: 33 < 34.

A lição de Kleppmann: trava baseada só em tempo nunca é segura sozinha, porque você não controla pausas de processo. A segurança vem de o recurso checar o token. O Redlock, do Redis, não gera tokens crescentes e por isso não dá essa garantia [3]. No etcd e no ZooKeeper, a revisão ou a versão do nó servem de token.

<!-- diagrama: fencing-token — linha do tempo com três faixas: Worker 1, Serviço de trava, Armazenamento. Worker 1 recebe "trava, token 33", depois um bloco cinza "pausa longa (GC)". O lease expira, Worker 2 recebe "token 34" e escreve; o Armazenamento mostra "maior visto: 34" (em dourado). Worker 1 acorda e escreve com 33; o Armazenamento responde "rejeitado: 33 < 34" com um X dourado. -->

### Quem usa isso: etcd, ZooKeeper, Consul

- **etcd:** chave-valor sobre Raft, onde o Kubernetes guarda o estado do cluster. Limitar o consenso a um grupo de replicação mantém o protocolo simples, com baixa latência [4].
- **ZooKeeper:** coordenação do ecossistema Apache, com protocolo próprio (Zab). Seus nós temporários somem quando o cliente cai, ótimos para eleição de líder.
- **Consul:** descoberta de serviços e configuração, também sobre Raft.
- **Paxos:** o ancestral, base do Chubby e do Spanner. Correto, mas difícil de implementar, o que motivou o Raft [1][5].

Todos têm o mesmo perfil: 3 ou 5 nós, dados pequenos, escritas raras e consistência forte. Servem para os metadados que coordenam o sistema, não para o catálogo de produtos.

## Na prática

### Sem código

Faça o experimento com cinco amigos num grupo de mensagens: só vale a escolha do restaurante que 3 pessoas confirmarem. Peça a duas pessoas para ficarem sem sinal e veja que o grupo ainda decide. Com três mudas, o grupo trava, mas não decide errado.

Depois abra raft.github.io, onde você derruba nós e vê eleições e termos mudando [2].

### Com código

A simulação da eleição está acima. Aqui vai a segunda parte, em que o fencing token protege um recurso de um dono antigo. O código é autocontido e reproduz exatamente os três passos do texto.

```python
class Armazenamento:
    def __init__(self):
        self.maior_token = 0
        self.valor = None
    def escrever(self, token, valor):
        if token < self.maior_token:
            return f"REJEITADO (token {token} < {self.maior_token})"
        self.maior_token = token
        self.valor = valor
        return f"aceito (token {token})"

disco = Armazenamento()
print("Worker 1 (token 33) pausou; o lease expirou.")
print("Worker 2 (token 34):", disco.escrever(34, "relatorio v2"))
print("Worker 1 acorda (token 33):", disco.escrever(33, "relatorio v1 velho"))
print("Valor final:", disco.valor)
```

Saída:

```
Worker 1 (token 33) pausou; o lease expirou.
Worker 2 (token 34): aceito (token 34)
Worker 1 acorda (token 33): REJEITADO (token 33 < 34)
Valor final: relatorio v2
```

## Decisões e trade-offs

- **Júnior:** saber que existe um líder e que o sistema precisa de maioria viva. **Pleno:** saber por que 3 ou 5 nós. **Sênior:** saber quando não usar consenso.
- **Consenso é caro por escrita.** Cada escrita espera a maioria, com ida e volta de rede e gravação em disco. Cluster espalhado por regiões diferentes paga dezenas ou centenas de milissegundos por escrita. Por isso o consenso fica no "plano de controle" (metadados), e os dados volumosos usam replicação mais simples.
- **3 ou 5 nós?** Três tolera 1 falha, cinco tolera 2, mas cada escrita espera mais respostas. Mais de 7 raramente compensa. Exigir resposta de todos os nós não é consenso: um nó caído para tudo.
- **Reconfigurar com cuidado.** Trocar a lista de nós de uma vez pode criar duas maiorias disjuntas; use as ferramentas oficiais, como nós "learner" no etcd [6].
- **Prefira serviço pronto.** Implementar consenso do zero é um dos projetos mais propensos a erro da área.
- **Leases só têm segurança com fencing.** Se o recurso protegido não puder checar um token, trate a trava como uma otimização (evitar trabalho repetido), não como garantia de exclusão.

## Erros comuns

- Usar um cluster de consenso como banco de dados geral.
- Número par de nós, ou todos na mesma zona de disponibilidade.
- Achar que uma trava com TTL garante exclusão sem fencing token.
- Decidir "sou líder" comparando horários de máquinas diferentes.
- Colocar o cluster de consenso no caminho de cada requisição do usuário, em vez de cachear o resultado.

## Resumo para fixar

- Consenso é concordar em um valor com nós e rede falhos; a ferramenta central é a maioria (quórum).
- Duas maiorias sempre se sobrepõem, então nunca há duas decisões conflitantes.
- Raft: seguidor, candidato, líder; termos numerados; um voto por termo; maioria elege; heartbeats mantêm o líder.
- Uma entrada de log só está confirmada quando a maioria a gravou, e o novo líder sempre a tem.
- Leases expiram sozinhos, mas só o fencing token protege o recurso de um dono antigo.
- Consenso serve para metadados e coordenação, não para dados volumosos.

## Para ir além

- **Pré-voto.** Algumas implementações perguntam se ganhariam antes de subir o termo, para que um nó isolado não force eleições ao voltar à rede.
- **Leituras lineares.** Para ler sem risco de dado velho, o líder confirma a liderança com a maioria antes de responder.
- **Consenso bizantino.** Raft e Paxos assumem nós que quebram, mas não mentem. Com nós maliciosos (blockchains), exige-se mais nós: 3f + 1 para tolerar f.

## Como estudar

1. Brinque com a visualização de raft.github.io: derrube o líder e depois dois nós.
2. Exercício: no papel, desenhe 5 nós, derrube 2 e mostre que ainda há maioria; derrube 3 e mostre por que nenhuma escrita passa. Esperado: com 3 de 5 vivos o sistema escreve; com 2 de 5, para.
3. Leia as seções 1 a 5 do paper do Raft. É escrito para ser entendido.

## Vídeos para estudar

- **"Understand RAFT without breaking your brain"**, canal ankush, cerca de 9 minutos, em inglês. Passa pelos papéis, termos e eleição de forma bem direta; serve como primeira introdução. https://www.youtube.com/watch?v=IujMVjKvWP4
- **"The hardest problem in databases: consensus"**, canal Ben Dicken, cerca de 10 minutos, em inglês. Apresenta por que o consenso é necessário em bancos distribuídos e como os algoritmos o resolvem. https://www.youtube.com/watch?v=Ry2fIFIThP8
- **"Designing for Understandability: The Raft Consensus Algorithm"**, canal Diego Ongaro, cerca de 60 minutos, em inglês. Palestra do próprio autor do Raft; serve para quem quer o raciocínio completo por trás do algoritmo. https://www.youtube.com/watch?v=vYp4LYbnnW8

## Conecta com

- [Replicação](../02-pleno/01-replicacao.md): o modelo líder-seguidor, que o consenso torna seguro de operar.
- [CAP e consistência](../02-pleno/03-cap-e-consistencia.md): quórum e o preço da consistência forte durante partições.
- [Particionamento](../02-pleno/02-particionamento.md): cada partição costuma ter o seu próprio grupo de consenso.
- [Transações distribuídas](02-transacoes-distribuidas.md): o consenso é o que torna confiável o coordenador de commits.
- [Resiliência](04-resiliencia.md): timeouts e falhas parciais, o terreno onde o consenso vive.
- [Multi-região e DR](05-multi-regiao-e-dr.md): consenso entre regiões e o custo da latência.

## Fontes

1. Ongaro e Ousterhout, "In Search of an Understandable Consensus Algorithm (Extended Version)", Stanford. https://raft.github.io/raft.pdf
2. "The Raft Consensus Algorithm" (visualização interativa e lista de implementações). https://raft.github.io/
3. Martin Kleppmann, "How to do distributed locking". https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html
4. Documentação do etcd, "Why etcd". https://etcd.io/docs/latest/learning/why/
5. Leslie Lamport, "Paxos Made Simple". https://lamport.azurewebsites.net/pubs/paxos-simple.pdf
6. Documentação do etcd, "Learner" (design). https://etcd.io/docs/latest/learning/design-learner/
7. Martin Kleppmann, "Designing Data-Intensive Applications", capítulo 9 (Consistência e consenso). https://dataintensive.net/
8. Apache ZooKeeper, site oficial. https://zookeeper.apache.org/
