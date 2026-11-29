---
titulo: "Replicação"
etapa: 02 · Pleno
ordem: 1
resumo: "Replicar é manter cópias dos mesmos dados em várias máquinas para sobreviver a falhas e aguentar mais leituras; o preço é o atraso entre as cópias, que o sistema precisa saber esconder ou aceitar."
tempo_leitura: "13 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Replicação é guardar a mesma informação em mais de uma máquina. Pense em uma redação de jornal: o editor-chefe escreve a manchete e manda cópias para três bancas. Se uma banca pega fogo, as outras continuam vendendo. Se muita gente quer ler, as bancas dividem a fila. Mas há um detalhe: entre o editor escrever e a banca receber a cópia passa algum tempo, e nesse intervalo um leitor pode ver a edição de ontem. Todo o assunto deste tópico gira em torno de três perguntas. Quem aceita escritas? Como as cópias ficam iguais? O que o usuário enxerga enquanto elas ainda estão diferentes?

## Por que isso importa

Imagine uma loja online com 10 mil pedidos por dia, todos gravados em um único servidor de banco de dados. Funciona bem até o dia em que o disco falha numa sexta de promoção. Sem cópia, a loja fica fora do ar, e se o disco morreu de vez, pedidos somem. Com uma cópia atualizada em outra máquina, você assume o trabalho dela em segundos.

Há três motivos clássicos para replicar: **disponibilidade** (continuar funcionando quando uma máquina cai), **vazão de leitura** (na maioria dos sistemas as leituras superam muito as escritas, e várias cópias dividem o trabalho) e **latência** (uma cópia perto do usuário, em outra região).

Replicação não resolve volume de dados: se o banco tem 5 TB e o disco comporta 2 TB, cada cópia continua tendo os 5 TB. Para dividir os dados, o assunto é [particionamento](02-particionamento.md). Em sistemas grandes, os dois aparecem juntos.

## Como funciona

### O problema central: manter as cópias iguais

Se os dados nunca mudassem, replicar seria só copiar uma vez. A dificuldade está nas **escritas**: toda mudança precisa chegar a todas as cópias, na mesma ordem, mesmo com a rede lenta e máquinas caindo. Existem três famílias de arquitetura, que diferem em quem aceita escritas [1].

### 1. Líder e seguidores (leader-follower)

É o modelo mais comum, usado por PostgreSQL, MySQL, MongoDB e muitos outros. Também aparece como "primário e réplicas" (primary-replica), ou pelos nomes antigos mestre e escravo.

1. Uma máquina é eleita **líder**. Só ela aceita escritas.
2. Quando o líder grava uma mudança, ele a registra num **log de replicação** (uma lista ordenada de mudanças).
3. Cada **seguidor** lê esse log e aplica as mudanças na mesma ordem.
4. Leituras podem ir ao líder ou a qualquer seguidor.

Como só um nó decide a ordem das escritas, não há conflito: todos os seguidores acabam com o mesmo resultado. É a simplicidade que torna esse modelo o padrão. O PostgreSQL, por exemplo, documenta essa organização como servidores primário e standby, que recebem o log de transações e o reaplicam [3].

<!-- diagrama: replicacao-lider-seguidor — Três caixas na horizontal: "Líder" (destacada em dourado) à esquerda e "Seguidor 1" e "Seguidor 2" à direita. Do cliente de escrita sai uma seta "escrita: perfil:ana = Ana Lima" para o líder. Do líder saem setas "log de replicação" para cada seguidor. Um cliente de leitura lê do Seguidor 1, que mostra "Ana Souza" (valor velho) enquanto o líder mostra "Ana Lima". Legenda: "lag = 1 escrita pendente". -->

#### Síncrona, assíncrona e semissíncrona

O líder pode esperar ou não o seguidor confirmar que recebeu a escrita antes de avisar o cliente de que deu certo.

| Modo | O líder responde ao cliente quando... | Vantagem | Custo |
| --- | --- | --- | --- |
| Síncrono | o seguidor confirmou | nenhuma escrita confirmada se perde se o líder cair | escrita mais lenta; se o seguidor trava, a escrita trava |
| Assíncrono | gravou no próprio disco | escrita rápida, independe dos seguidores | se o líder cair, escritas ainda não replicadas podem ser perdidas |
| Semissíncrono | pelo menos um seguidor confirmou | meio-termo: sempre há uma cópia atualizada | um pouco mais de latência |

Fazer todos os seguidores síncronos é impraticável: um único seguidor lento paralisaria todas as escritas. Por isso, na prática, muitos sistemas deixam um seguidor síncrono e os demais assíncronos. O PostgreSQL permite escolher esse comportamento por configuração (parâmetros como `synchronous_commit` e `synchronous_standby_names`), e o MySQL tem a replicação semissíncrona como opção [4][9].

#### Como o log é formado

O líder pode enviar o SQL em si (frágil, pois `NOW()` dá resultados diferentes em cada máquina), os blocos físicos do disco (exato, mas amarra todas as cópias à mesma versão do banco) ou a descrição lógica de cada linha alterada (independe do formato físico) [1]. Você raramente escolhe isso no dia a dia, mas o formato decide se dá para atualizar o banco sem parar o serviço.

#### Falha de um seguidor e falha do líder

Se um seguidor cai e volta, ele pede ao líder a diferença do log que perdeu (catch-up).

Se o **líder** cai, é o momento delicado: o **failover** (troca de líder). Os passos:

1. Detectar a falha. Normalmente por tempo limite: se o líder não responde por, digamos, 30 segundos, supõe-se que morreu. Tempo curto demais causa trocas à toa durante um pico de carga. Longo demais prolonga a indisponibilidade.
2. Escolher um novo líder. O ideal é o seguidor com o log mais completo.
3. Reconfigurar clientes e seguidores para usar o novo líder.

As armadilhas são conhecidas. Com replicação assíncrona, o novo líder pode estar atrasado, e as escritas que só o líder antigo tinha são perdidas ou entram em conflito quando ele volta. Pior: se o líder antigo volta e ainda acha que é o líder, há dois líderes aceitando escritas, o chamado **split brain** (cérebro dividido), que corrompe dados. Evitá-lo exige eleição confiável, assunto do tópico de [consenso](../03-senior/01-consenso.md).

### 2. Multi-líder (multi-leader)

Aqui, **vários nós aceitam escritas**, e cada um replica suas mudanças aos outros. O caso típico é um banco com um líder por região: um líder em São Paulo e outro em Frankfurt, cada um atendendo os usuários próximos. Outros casos: aplicativos que funcionam offline (cada celular é um "líder" local que sincroniza depois) e editores colaborativos [1].

A vantagem é clara: escrever na região mais próxima é rápido, e a queda de uma região não impede as outras de gravar. O custo é um problema novo: **conflitos de escrita**. Se Ana, em São Paulo, muda o título de um documento para "A", e ao mesmo tempo João, em Frankfurt, o muda para "B", o que vale quando as duas mudanças se encontram?

Estratégias comuns: **última escrita vence** (LWW, compara carimbos de tempo; simples, mas descarta uma escrita em silêncio e relógios nunca estão perfeitamente sincronizados), **evitar o conflito** (as escritas de um registro sempre vão ao mesmo líder), **mesclar** as duas versões como o Git faz, ou usar **CRDTs**, tipos de dados desenhados para que mudanças concorrentes convirjam sempre ao mesmo resultado.

Regra de bolso: multi-líder só vale a complexidade se você realmente precisa de escrita em várias regiões. Para um sistema que cabe em uma região, líder único é quase sempre melhor. O tema volta com mais profundidade em [multi-região e recuperação de desastres](../03-senior/05-multi-regiao-e-dr.md).

### 3. Sem líder (leaderless)

Nesse modelo, popularizado pelo paper do **Dynamo** da Amazon (2007) e seguido por Cassandra e Riak, **qualquer réplica aceita escrita**, e não existe líder [2]. O cliente (ou um coordenador) envia a escrita a várias réplicas ao mesmo tempo e considera sucesso quando um número suficiente responde. Na leitura, consulta várias réplicas e pega a resposta mais nova.

Esse "número suficiente" é o **quórum**: com N réplicas, escreve em W e lê de R, e se R + W > N, toda leitura encontra ao menos uma réplica atualizada. O tema é detalhado em [CAP e consistência](03-cap-e-consistencia.md).

Como as réplicas podem ficar defasadas (uma estava fora do ar durante a escrita), o sistema usa mecanismos de reparo:

- **Read repair**: ao ler, se o cliente vê que uma réplica devolveu valor velho, ele a corrige na hora.
- **Anti-entropy**: um processo de fundo compara as réplicas entre si e copia o que falta.
- **Hinted handoff**: se uma réplica está fora, outra guarda "recados" das escritas dela e entrega quando ela voltar [2].

A grande vantagem é não existir failover: não há líder para eleger e a queda de uma réplica quase não é notada. O custo é que você assume conflitos e leituras velhas como parte normal da vida.

### O lag de replicação e as anomalias que ele cria

No modelo assíncrono, o intervalo entre a escrita no líder e sua chegada ao seguidor é o **lag de replicação** (atraso). Normalmente são milissegundos. Sob carga, rede ruim ou seguidor lento, pode virar segundos ou minutos. A consequência é que o seguidor pode servir dados antigos, e o resultado se chama **consistência eventual**: se as escritas pararem, no fim todas as cópias ficam iguais, mas "no fim" não tem prazo prometido [1].

Kleppmann descreve três anomalias que o lag provoca e as garantias que as corrigem:

1. **Ler a própria escrita** (read-your-writes). Você edita seu nome de perfil, a página recarrega lendo de um seguidor atrasado, e o nome antigo aparece. Parece que a edição foi perdida. Garantia: *read-your-writes*, que promete a cada usuário ver as próprias escritas. Como fazer: depois de escrever, ler do líder por um tempo (por exemplo, 1 minuto), ou ler do líder tudo que o usuário pode ter editado, ou lembrar o carimbo da última escrita do usuário e só aceitar seguidores que já passaram dele.
2. **Leituras que andam para trás** (monotonic reads). Você recarrega a página duas vezes. A primeira vai a um seguidor atualizado e mostra o comentário novo. A segunda vai a um seguidor atrasado, e o comentário some. Garantia: *monotonic reads*, que impede de ver o tempo voltar. Como fazer: sempre direcionar o mesmo usuário ao mesmo seguidor (por exemplo, pelo hash do ID do usuário).
3. **Ordem trocada** (consistent prefix reads). Em uma conversa, a pergunta "Quanto custa?" e a resposta "R$ 50" são gravadas em partições diferentes. Um observador lê a resposta antes da pergunta. Garantia: *consistent prefix*, que mantém causas antes de efeitos.

Essas garantias são mais fracas que "consistência forte", mas baratas e suficientes para a maioria dos produtos.

<!-- diagrama: replicacao-lag-anomalias — Linha do tempo horizontal com três trilhas (Líder, Seguidor A, Seguidor B). Em t=0 o líder grava "comentário novo". O Seguidor A recebe em t=20 ms, o Seguidor B só em t=300 ms. Um usuário faz duas leituras: em t=100 ms vai ao A e vê o comentário (destacado em dourado); em t=150 ms vai ao B e o comentário some. Anotação: "leituras andando para trás (monotonic reads violada)". -->

## Na prática

### Sem código

Você vê o lag de replicação no dia a dia sem programar. Abra uma rede social ou um app de e-commerce no celular e no computador ao mesmo tempo, com a mesma conta. Mude o nome de exibição (ou adicione um item ao carrinho) em um dispositivo e recarregue no outro algumas vezes seguidas. Observe: na maioria das vezes a mudança aparece quase de imediato, mas de vez em quando um dos dispositivos mostra o valor antigo por alguns instantes e depois "alcança". Isso é consistência eventual. Se o app corrige sozinho a leitura do dispositivo onde você mexeu, ele provavelmente aplica *read-your-writes*.

### Com código

O código abaixo simula um líder com um seguidor e um "cano" de replicação atrasado. Mostra o lag, a leitura velha e como ler do líder logo após uma escrita corrige a anomalia. Roda em Python puro, sem bibliotecas.

```python
class No:
    def __init__(self, nome):
        self.nome = nome
        self.dados = {}      # chave -> valor
        self.versao = 0      # quantas escritas já aplicou

lider = No("lider")
seguidor = No("seguidor")
fila_replicacao = []  # escritas a caminho do seguidor (o "lag")

def escrever(chave, valor):
    lider.versao += 1
    lider.dados[chave] = valor
    fila_replicacao.append((lider.versao, chave, valor))

def replicar(n):
    """Entrega até n escritas pendentes ao seguidor (simula rede lenta)."""
    for _ in range(min(n, len(fila_replicacao))):
        v, c, val = fila_replicacao.pop(0)
        seguidor.dados[c] = val
        seguidor.versao = v

def ler(chave, de):
    return de.dados.get(chave, "(vazio)")

# Cenário: usuário muda o nome do perfil e recarrega a página
escrever("perfil:ana", "Ana Souza")
replicar(1)
escrever("perfil:ana", "Ana Lima")   # edição nova, ainda não replicada
print("lag (escritas pendentes):", len(fila_replicacao))
print("lê do líder   :", ler("perfil:ana", lider))
print("lê do seguidor:", ler("perfil:ana", seguidor), "<- dado velho!")

# Read-your-writes: logo após escrever, o usuário lê do líder
def ler_com_ryw(chave, usuario_escreveu_agora):
    return ler(chave, lider if usuario_escreveu_agora else seguidor)

print("com read-your-writes:", ler_com_ryw("perfil:ana", True))
replicar(5)
print("depois de replicar  :", ler("perfil:ana", seguidor), "| lag:", len(fila_replicacao))
```

Saída real:

```
lag (escritas pendentes): 1
lê do líder   : Ana Lima
lê do seguidor: Ana Souza <- dado velho!
com read-your-writes: Ana Lima
depois de replicar  : Ana Lima | lag: 0
```

Com uma escrita pendente, líder e seguidor discordam; `ler_com_ryw` esconde o problema de quem acabou de escrever; e depois que a replicação alcança, tudo converge.

Num banco de verdade, você acompanha o lag com métricas. No PostgreSQL, a visão `pg_stat_replication` no líder mostra quão atrás cada seguidor está.

> ⚠ Precisa de um servidor PostgreSQL com pelo menos um standby configurado. Consulta conferida com a documentação oficial, mas não executada.

```sql
-- No líder: quantos bytes do log cada seguidor ainda não aplicou
SELECT application_name,
       state,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS bytes_atrasados
FROM pg_stat_replication;
```

## Decisões e trade-offs

- **Líder único primeiro.** É o modelo mais simples e atende a vasta maioria dos sistemas. Multi-líder e sem líder resolvem problemas reais de latência geográfica e disponibilidade extrema, mas trazem conflitos. Pergunte-se: qual falha real eu quero tolerar?
- **Síncrono ou assíncrono.** Dinheiro e estoque tendem ao síncrono (ou semissíncrono) para nunca perder escrita confirmada. Feed e curtidas toleram assíncrono, porque perder uma curtida em uma queda rara é aceitável.
- **Para onde mandar leituras.** Leituras que precisam estar em dia (saldo após um pagamento) vão ao líder; as que toleram atraso (listagens, relatórios) vão a seguidores. A decisão é por consulta, não por sistema.
- **O que se espera de cada nível.** Júnior: saber que replicação existe e que leituras podem vir de réplicas. Pleno: explicar o lag, as três anomalias e escolher entre síncrono e assíncrono. Sênior: planejar failover sem split brain, escolher multi-líder só com estratégia de conflito definida, e saber medir e orçar o lag.

## Erros comuns

- Assumir que a réplica de leitura está sempre em dia e quebrar fluxos como "salvar e redirecionar para a página do item".
- Acreditar que replicação é backup. Se alguém apaga uma tabela por engano, a exclusão é replicada em segundos para todas as cópias. Backup é cópia isolada no tempo.
- Fazer failover automático com tempo limite agressivo demais, trocando de líder durante um pico.
- Nunca ensaiar o failover antes de precisar dele.
- Usar última-escrita-vence com relógios desalinhados e perder dados sem saber.

## Resumo para fixar

- Replicar é manter cópias para ganhar disponibilidade, vazão de leitura e proximidade com o usuário. Não ajuda a dividir volume de dados.
- Três arquiteturas: líder-seguidor (simples, sem conflitos), multi-líder (escrita em várias regiões, com conflitos) e sem líder (quórum, sem failover, com leituras possivelmente velhas).
- O lag de replicação é o atraso entre cópias, e a consequência é consistência eventual.
- As garantias baratas que escondem o lag: read-your-writes, monotonic reads e consistent prefix.
- Failover é o ponto frágil do modelo com líder, por causa de escritas perdidas e split brain.

## Para ir além

- **Sloppy quorum.** Em sistemas sem líder, quando as réplicas "oficiais" estão inalcançáveis, o sistema pode aceitar a escrita em outras máquinas e repassá-la depois (hinted handoff). Isso aumenta a disponibilidade de escrita, mas o quórum deixa de garantir que a leitura encontre o dado novo [2].
- **Replicação baseada em consenso.** Sistemas como etcd e bancos NewSQL replicam o log por consenso (Raft), unindo eleição de líder e replicação, o que elimina o split brain por construção. Veja [consenso](../03-senior/01-consenso.md).

## Como estudar

1. Leia o capítulo 5 ("Replication") de *Designing Data-Intensive Applications* [1]. É a melhor explicação do tema, e este tópico é um resumo dele.
2. Leia as seções 1 a 3 do paper do Dynamo [2] para ver o modelo sem líder na prática.
3. Exercício: rode o código desta página e acrescente um segundo seguidor que recebe as escritas com atraso diferente. Faça duas leituras seguidas, uma em cada seguidor, e reproduza o "comentário que some" (monotonic reads). Resultado esperado: a primeira leitura mostra o valor novo e a segunda o velho. Depois implemente a correção: guardar em um dicionário qual seguidor cada usuário usou e sempre devolvê-lo ao mesmo.
## Vídeos para estudar

- **"Database Replication Explained (in 5 Minutes)"**, canal Aced (formerly Exponent), cerca de 5 minutos, em inglês. Resumo rápido dos modelos de replicação, bom como primeira introdução antes do capítulo do livro. https://www.youtube.com/watch?v=bI8Ry6GhMSE
- **"Database Replication Explained: How It Works and What Breaks (System Design Ep 5)"**, canal Whiteboard Minutes, em inglês. Pelo título, cobre como a replicação funciona e o que pode dar errado; serve para quem quer ver o assunto aplicado a entrevistas de system design. https://www.youtube.com/watch?v=Gaj9Ln0EaZg

## Conecta com

- [Bancos de dados](../01-junior/04-bancos-de-dados.md): o que está sendo replicado e por que o relacional costuma usar líder único.
- [Escalabilidade](../01-junior/06-escalabilidade.md): a prévia de réplicas de leitura, que este tópico aprofunda.
- [Cache](../01-junior/05-cache.md): outra fonte de dados velhos, com problemas parecidos de invalidação.
- [Particionamento](02-particionamento.md): a outra metade de escalar dados, dividir em vez de copiar.
- [CAP e consistência](03-cap-e-consistencia.md): o vocabulário completo de modelos de consistência e quóruns.
- [Consenso](../03-senior/01-consenso.md): como eleger um líder sem split brain.
- [Multi-região e DR](../03-senior/05-multi-regiao-e-dr.md): replicação entre regiões e failover em escala.

## Fontes

1. Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 5, "Replication" (O'Reilly, 2017). https://dataintensive.net/
2. DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP 2007. https://www.amazon.science/publications/dynamo-amazons-highly-available-key-value-store
3. "High Availability, Load Balancing, and Replication", documentação do PostgreSQL. https://www.postgresql.org/docs/current/high-availability.html
4. "Log-Shipping Standby Servers" (inclui streaming replication), documentação do PostgreSQL. https://www.postgresql.org/docs/current/warm-standby.html
5. "Data Replication" e conceitos de bancos de dados, System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
6. Werner Vogels, "Eventually Consistent", All Things Distributed (2008). https://www.allthingsdistributed.com/2008/12/eventually_consistent.html
7. Apache Cassandra, "Dynamo", arquitetura (replicação sem líder, hinted handoff, read repair). https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html
8. Martin Fowler et al., "Patterns of Distributed Systems" (Leader and Followers, Replicated Log). https://martinfowler.com/articles/patterns-of-distributed-systems/
9. "Replication", manual de referência do MySQL 8.4. https://dev.mysql.com/doc/refman/8.4/en/replication.html
