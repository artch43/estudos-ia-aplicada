---
titulo: "CAP, PACELC e modelos de consistência"
etapa: 02 · Pleno
ordem: 3
resumo: "Quando os dados vivem em várias máquinas e a rede falha, é preciso escolher entre responder sempre e responder certo; o CAP nomeia essa escolha, o PACELC completa o quadro, e os quóruns permitem ajustá-la."
tempo_leitura: "13 min"
atualizado_em: 2026-11-29
video: videos/system-design/02-pleno/cap-e-consistencia.mp4
---

## Em um parágrafo

Imagine duas agências do mesmo banco, em cidades diferentes, que guardam o saldo da sua conta. De repente a linha telefônica entre elas cai. Você chega à agência 1 e pede para sacar. A agência 1 não consegue confirmar com a agência 2 se você já sacou lá. Ela tem duas opções: recusar o saque até a linha voltar (seguro, mas você ficou sem serviço) ou liberar o dinheiro confiando no que sabe (você é atendido, mas pode sacar duas vezes). <mark>Essa escolha, quando uma comunicação falha, é o coração do teorema CAP</mark>. O resto do tópico mostra o que ele realmente diz, o que acontece quando **não** há falha (o PACELC), e como dar nome e dosagem a "responder certo" com os modelos de consistência.

## Por que isso importa

Quando você [replica](01-replicacao.md) ou [particiona](02-particionamento.md) dados, cria uma situação que um servidor único nunca teve: as máquinas podem discordar. Cada decisão de projeto, desde "posso ler de uma réplica?" até "qual banco escolho para o carrinho?", é uma resposta, explícita ou não, a esta pergunta: **o que meu sistema faz quando as cópias não concordam ou não conseguem se falar?**

Exemplo: no carrinho de compras de uma loja, é pior recusar o cliente ou mostrar um item que ele já removeu? A Amazon escolheu, no Dynamo, aceitar sempre a escrita no carrinho e resolver conflitos depois, porque "o carrinho não aceita adicionar item" custa vendas [1]. Já no saldo bancário, mostrar um valor errado custa dinheiro de verdade. <mark>São escolhas de negócio disfarçadas de escolhas técnicas</mark>.

## Como funciona

### O teorema CAP, sem mistério

Eric Brewer propôs a ideia em 2000, e Gilbert e Lynch a provaram formalmente em 2002 [2]. O teorema fala de três propriedades de um sistema de dados distribuído:

- **C, Consistência** (consistency): toda leitura devolve a escrita mais recente, como se existisse uma única cópia. O nome técnico preciso é **linearizabilidade**: as operações parecem acontecer uma por vez, em uma ordem que respeita o tempo real. Atenção: esse "C" **não** é o "C" do ACID (que fala de regras de integridade, veja [transações](06-transacoes-e-isolamento.md)).
- **A, Disponibilidade** (availability): toda requisição a um nó que está funcionando recebe uma resposta (não um erro nem um travamento), mesmo que não seja a mais nova.
- **P, Tolerância a partições** (partition tolerance): o sistema continua operando mesmo quando a rede quebra e grupos de nós ficam isolados uns dos outros.

A forma popular, "escolha 2 de 3", engana. <mark>Na prática, **partições de rede acontecem**</mark>: cabos se rompem, switches travam, um pacote some. Você não escolhe não ter partições, a rede é que escolhe. Logo, o teorema se lê assim: **quando há partição, você escolhe entre C e A**. O próprio Brewer, doze anos depois, explicou que o "2 de 3" era uma simplificação e que a escolha só se impõe durante a partição, podendo ser fina e diferente por operação [3].

Voltando às agências: partição é a linha caída. **CP** é recusar o saque até a linha voltar (consistente, indisponível). **AP** é liberar o saque (disponível, possivelmente inconsistente). Quando a linha volta, um sistema AP precisa **reconciliar** as diferenças (por exemplo, cobrar uma tarifa pelo saque duplo).

![Duas agências com saldo de R$ 100 separadas por uma partição de rede (X). Um cliente pede sacar R$ 80 na Agência 1. CP recusa com erro 503 (consistente, indisponível); AP libera os R$ 80 (disponível), mas outro saque de R$ 80 na Agência 2 deixa o saldo em -R$ 60.](./img/cap-particao-duas-agencias.png)

### Exemplos e ressalvas

- **CP** (escolhe consistência na partição): sistemas de coordenação como etcd e ZooKeeper, que recusam servir a minoria isolada. Bancos que dependem de consenso (veja [consenso](../03-senior/01-consenso.md)) tendem a este lado.
- **AP** (escolhe disponibilidade): Dynamo e Cassandra, quando configurados com consistência baixa. Aceitam escritas em qualquer lado da partição e reconciliam depois [1].

Duas ressalvas importantes. Primeiro, classificar um banco inteiro como "CP" ou "AP" é uma simplificação: muitos permitem escolher por consulta (Cassandra, com níveis de consistência). Segundo, o CAP só fala do que acontece **durante uma partição**, que é rara. Ele diz pouco sobre o dia a dia, e para isso existe o PACELC.

### PACELC: o que acontece quando não há falha

Daniel Abadi observou que o CAP ignora um custo permanente: mesmo sem partição, **manter cópias sincronizadas custa tempo**. Para ter consistência, é preciso esperar as réplicas confirmarem, e esperar é latência. Ele propôs, em 2010 (artigo de 2012), a formulação **PACELC** [4]:

> Se há **P**artição, escolha entre **A** e **C**; senão (**E**lse), escolha entre **L**atência e **C**onsistência.

Ou seja, sistemas fazem duas escolhas. Na partição, A ou C. No tempo normal, L (rápido, lendo uma réplica próxima e possivelmente velha) ou C (mais lento, confirmando com várias réplicas). O artigo classifica sistemas com essa notação, por exemplo Dynamo e Cassandra como PA/EL (priorizam disponibilidade e latência), e Bigtable e HBase como PC/EC (priorizam consistência sempre) [4]. A lição é que a maior parte do tempo, a pergunta não é "o que fazer na partição", é "quanta latência aceito pagar por consistência".

### O espectro dos modelos de consistência

"Consistente ou não" é binário demais. Na prática existe uma escala, da garantia mais forte e cara à mais fraca e barata. O site Jepsen mantém um mapa completo desses modelos [5]. Os que um pleno precisa conhecer:

1. **Linearizabilidade (consistência forte).** Parece que há uma só cópia. Depois que uma escrita termina, toda leitura posterior, em qualquer nó, a enxerga. É o mais fácil de raciocinar e o mais caro: exige coordenação entre réplicas a cada operação.
2. **Consistência causal.** Preserva a relação de causa e efeito: se B é resposta a A, ninguém vê B antes de A. Operações sem relação entre si podem ser vistas em ordens diferentes. É mais fraca que a forte, mas ainda "faz sentido" para humanos, e dá para oferecê-la sem sacrificar a disponibilidade em partições [5].
3. **Garantias de sessão** (veja [replicação](01-replicacao.md)): ler a própria escrita, leituras monotônicas, prefixo consistente. Valem por usuário, e baratas.
4. **Consistência eventual.** Se as escritas pararem, no fim todas as réplicas convergem. Não promete **quando**, nem o que se vê no meio do caminho [6]. É a garantia mínima útil, e a base de muitos sistemas de altíssima escala.

Exemplo numérico: o preço de um produto muda de R$ 100 para R$ 120. Com consistência forte, depois do "salvar", ninguém mais vê R$ 100. Com consistência eventual, durante algumas centenas de milissegundos (ou mais, em caso de falha) alguns usuários ainda veem R$ 100. Para um catálogo, isso é aceitável. Para o valor cobrado no checkout, você lê da fonte da verdade.

### Quóruns: dosando a consistência

Em sistemas replicados sem líder, e em muitos com líder, a dosagem se faz com **quóruns**. A ideia é simples: se você exige a participação de "maioria suficiente" nas escritas e leituras, as duas necessariamente se encontram.

Defina:

- **N**: número de réplicas de cada dado (por exemplo, 3).
- **W**: quantas réplicas precisam confirmar uma **escrita** para ela ser considerada bem-sucedida.
- **R**: quantas réplicas você **consulta** em uma leitura (e pega a resposta mais nova).

<mark>**Regra: se R + W > N, toda leitura toca pelo menos uma réplica que viu a última escrita.**</mark>

Raciocínio com N = 3: se você grava em W = 2 réplicas, apenas 1 ficou sem a novidade. Lendo R = 2, você consulta duas réplicas, e como só uma é velha, **pelo menos uma** das duas é atualizada. R + W = 4 > 3. Já com W = 1 e R = 1, a escrita pode ter ido à réplica X e a leitura à Y: R + W = 2, não há garantia.

| R | W | R+W vs N=3 | Efeito |
| --- | --- | --- | --- |
| 2 | 2 | 4 > 3 | Leitura e escrita equilibradas; tolera 1 réplica fora do ar |
| 1 | 3 | 4 > 3 | Leitura rápida, escrita lenta; escrever falha se qualquer réplica cai |
| 3 | 1 | 4 > 3 | Escrita rápida, leitura lenta |
| 1 | 1 | 2 < 3 | Rápido, mas leituras podem ser velhas |

O Dynamo cita a configuração (N, R, W) = (3, 2, 2) como a mais comum nos serviços da Amazon, que equilibra desempenho, durabilidade e disponibilidade [1]. No Cassandra, os níveis de consistência `ONE`, `QUORUM` e `ALL` expressam isso, onde `QUORUM` significa maioria das réplicas, o que dá R + W > N quando usado em leitura e escrita [7].

O quórum tem limites que Kleppmann detalha [8]. Com *sloppy quorum* (aceitar escrita em máquinas fora do conjunto oficial durante falhas), a garantia R + W > N deixa de valer. Escritas concorrentes na mesma chave precisam de uma regra de resolução (última-escrita-vence pode perder dados). E uma escrita que teve sucesso em menos de W réplicas não é desfeita nas que a receberam, então uma leitura pode vê-la mesmo que o cliente tenha recebido erro. Quóruns reduzem a chance de leitura velha, mas não equivalem a linearizabilidade.

## Na prática

### Sem código

Procure o comportamento de consistência eventual em um app que você já usa. Abra um documento em um editor colaborativo (como o Google Docs) em duas abas, uma em modo anônimo com a mesma conta. Digite em uma aba e observe a outra: o texto chega com um pequeno atraso. Desconecte a internet em uma das abas, digite algo, reconecte e observe como as mudanças se juntam. Isso é um sistema que escolheu disponibilidade durante a partição e reconcilia depois.

Outro exercício de papel: desenhe três réplicas como três colunas. Escreva "preço=120" em duas delas (W = 2). Agora sorteie com um dado quais duas réplicas você lerá (R = 2) e veja se sempre aparece o 120. Repita com R = 1 e perceba as leituras velhas.

### Com código

O código abaixo simula 3 réplicas e mede, em 1.000 tentativas, com que frequência uma leitura devolve o dado velho para diferentes valores de R e W. Cada escrita é feita em W réplicas sorteadas, cada leitura consulta R réplicas sorteadas e devolve a de maior versão.

```python
import random
random.seed(7)
N = 3
replicas = [{"v": 0, "valor": "preco=100"} for _ in range(N)]

def escrever(valor, W, versao, falhas=()):
    """Escreve em W réplicas vivas (as outras ficam para trás)."""
    vivas = [i for i in range(N) if i not in falhas]
    escolhidas = random.sample(vivas, W)
    for i in escolhidas:
        replicas[i] = {"v": versao, "valor": valor}
    return escolhidas

def ler(R):
    """Consulta R réplicas quaisquer e devolve a de maior versão."""
    consultadas = random.sample(range(N), R)
    melhor = max((replicas[i] for i in consultadas), key=lambda r: r["v"])
    return melhor["valor"], consultadas

def teste(R, W, tentativas=1000):
    velhos = 0
    for t in range(tentativas):
        for i in range(N): replicas[i] = {"v": 1, "valor": "preco=100"}
        escrever("preco=120", W, 2)
        valor, _ = ler(R)
        if valor != "preco=120": velhos += 1
    return velhos / tentativas

print(f"N={N}")
for R, W in [(1,1), (1,2), (2,2), (1,3), (3,1)]:
    reg = "R+W>N" if R+W > N else "R+W<=N"
    print(f"R={R} W={W} ({reg:6}): leituras velhas = {teste(R,W):.1%}")
```

Saída real:

```
N=3
R=1 W=1 (R+W<=N): leituras velhas = 68.5%
R=1 W=2 (R+W<=N): leituras velhas = 33.1%
R=2 W=2 (R+W>N ): leituras velhas = 0.0%
R=1 W=3 (R+W>N ): leituras velhas = 0.0%
R=3 W=1 (R+W>N ): leituras velhas = 0.0%
```

O resultado confirma a regra. <mark>Sempre que R + W > N, 0% de leituras velhas</mark>. Abaixo disso, o valor depende da sorte: com R = 1 e W = 1 a leitura acerta só quando cai na única réplica atualizada (1 chance em 3, daí cerca de 67% de leituras velhas, perto dos 68,5% medidos). Esse modelo é simplificado: não tem falhas, concorrência nem *sloppy quorum*, mas mostra o mecanismo.

## Decisões e trade-offs

- <mark>**Por operação, não por sistema.**</mark> Use consistência forte onde errar custa caro (saldo, estoque final, unicidade de e-mail) e eventual onde atraso é invisível (contagem de curtidas, catálogo, recomendações). Muitos bancos permitem escolher por consulta.
- <mark>**Pergunte primeiro o que o negócio tolera.**</mark> "Se o usuário vir dado com 2 segundos de atraso, o que acontece de pior?" Se a resposta for "nada", consistência eventual economiza dinheiro e latência.
- **Latência é parte da conta.** O PACELC lembra que consistência forte custa tempo mesmo sem falha, e mais ainda entre regiões: confirmar com uma réplica a 150 ms de distância soma 150 ms a cada escrita.
- **Disponibilidade tem custo de reconciliação.** Escolher AP significa escrever o código que resolve conflitos (mesclar carrinhos, compensar saques duplos). Não é de graça.
- **O que se espera de cada nível.** Júnior: saber que dados replicados podem estar atrasados. Pleno: explicar CAP e PACELC corretamente, escolher R e W e citar as garantias de sessão. Sênior: raciocinar sobre linearizabilidade versus causal, conhecer as ressalvas dos quóruns e projetar reconciliação.

## Erros comuns

- Dizer "meu banco é CA". Sem tolerância a partições, a rede não perdoa; o sistema simplesmente não é distribuído, ou falha de forma imprevisível quando a rede cai.
- <mark>Confundir o C do CAP com o C do ACID</mark>.
- Aplicar CAP como rótulo para todo o produto, ignorando que a maior parte do tempo a escolha é latência versus consistência.
- Achar que R + W > N dá consistência forte, esquecendo de sloppy quorum e escritas concorrentes.
- Usar relógio de parede (hora do servidor) para decidir qual escrita "é mais nova" em sistemas sem coordenação.

## Resumo para fixar

- CAP: durante uma partição de rede, o sistema escolhe entre consistência (linearizabilidade) e disponibilidade. Partições não são opcionais.
- PACELC completa o CAP: sem partição, a escolha é entre latência e consistência.
- Consistência é um espectro: forte, causal, de sessão, eventual. Quanto mais forte, mais coordenação e mais latência.
- Quórum: com N réplicas, R + W > N garante que leitura e escrita se cruzem; (3, 2, 2) é uma configuração clássica.
- Decida por operação, a partir do que o negócio tolera.

## Para ir além

- **Formalização do CAP.** Gilbert e Lynch definem a disponibilidade como "toda requisição a um nó vivo recebe resposta", sem limite de tempo, uma definição mais fraca do que o uso informal, que se preocupa com latência [2][3].
- **Consistência causal e disponibilidade.** Entre os modelos de consistência, a causal é geralmente apontada como a mais forte que ainda pode ser mantida durante uma partição, enquanto a linearizabilidade não pode [5].
- **CRDTs.** Tipos de dados replicados cujas operações comutam, de modo que réplicas convergem sem coordenação, usados em editores colaborativos e contadores distribuídos.
- **Relógios.** Para ordenar eventos sem relógio global, sistemas usam relógios lógicos e vetoriais (o Dynamo usa vetores de versão). O Spanner do Google usa relógios atômicos e uma incerteza explícita para oferecer consistência forte entre regiões.
- **Jepsen.** O projeto testa bancos reais sob falhas e publica análises mostrando quando garantias anunciadas não se cumprem [5].

## Como estudar

1. Leia "CAP Twelve Years Later: How the 'Rules' Have Changed", de Brewer [3]. É curto e corrige o "2 de 3".
2. Leia o artigo de Abadi sobre o PACELC [4].
3. Leia o capítulo 9 ("Consistency and Consensus") de *Designing Data-Intensive Applications*, e a parte de quóruns do capítulo 5 [8].
4. Exercício: rode o código desta página com N = 5 e teste (R, W) = (3, 3), (2, 3) e (1, 5). Resultado esperado: 0% de leituras velhas quando R + W > 5 (3+3 = 6 e 1+5 = 6) e algo acima de zero quando a soma é 5 (2+3).
5. Escolha três telas de um app e classifique: precisa de consistência forte, causal ou eventual?

## Vídeos para estudar

- **"CAP Theorem Simplified"**, canal ByteByteGo, em inglês. Explicação visual e curta do CAP. https://www.youtube.com/watch?v=BHqjEjzAicA
- **"Teorema CAP em 4 minutos"**, canal Jonathan Moura, cerca de 4 minutos, em português. Resumo rápido em português, bom para fixar. https://www.youtube.com/watch?v=dZ9lpTRgUXI
- **"Teorema CAP: A explicação definitiva"**, canal Pisani da ArcH, em português. Explicação mais longa do teorema em português. https://www.youtube.com/watch?v=DQzstYrZwCA
- **"CAP Theorem in System Design Interviews"**, canal Hello Interview, em inglês. Mostra como usar o CAP na hora de justificar escolhas em entrevistas. https://www.youtube.com/watch?v=VdrEq0cODu4

## Conecta com

- [Replicação](01-replicacao.md): o lag e as garantias de sessão, a base prática deste tópico.
- [Particionamento](02-particionamento.md): cada partição tem suas réplicas e seu quórum.
- [Transações e isolamento](06-transacoes-e-isolamento.md): o "C" do ACID e os níveis de isolamento, que não são o C do CAP.
- [Consenso](../03-senior/01-consenso.md): como sistemas CP chegam a um acordo (Raft, Paxos).
- [Multi-região e DR](../03-senior/05-multi-regiao-e-dr.md): o PACELC na escala de continentes.
- [Cache](../01-junior/05-cache.md): outra cópia que pode estar velha.

## Fontes

1. DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP 2007. https://www.amazon.science/publications/dynamo-amazons-highly-available-key-value-store
2. Gilbert e Lynch, "Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services", ACM SIGACT News, 2002. https://dl.acm.org/doi/10.1145/564585.564601
3. Eric Brewer, "CAP Twelve Years Later: How the 'Rules' Have Changed", IEEE Computer, 2012 (versão no InfoQ). https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/
4. Daniel Abadi, "Consistency Tradeoffs in Modern Distributed Database System Design: CAP is Only Part of the Story", IEEE Computer, 2012. https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf
5. "Consistency Models", Jepsen. https://jepsen.io/consistency
6. Werner Vogels, "Eventually Consistent", All Things Distributed (2008). https://www.allthingsdistributed.com/2008/12/eventually_consistent.html
7. Apache Cassandra, "Dynamo" (níveis de consistência e quóruns). https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html
8. Martin Kleppmann, *Designing Data-Intensive Applications*, capítulos 5 e 9 (O'Reilly, 2017). https://dataintensive.net/
9. "CAP theorem" e "Consistency patterns", System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
