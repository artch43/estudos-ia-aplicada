---
titulo: "Transações e níveis de isolamento"
etapa: 02 · Pleno
ordem: 6
resumo: "Uma transação agrupa operações para que o banco as trate como uma só; o nível de isolamento define quais interferências entre transações concorrentes você aceita em troca de desempenho."
tempo_leitura: "14 min"
atualizado_em: 2026-11-29
video: videos/system-design/02-pleno/transacoes-e-isolamento.mp4
---

## Em um parágrafo

Uma transação é um pacote de operações no banco de dados que o sistema trata como um bloco só: <mark>ou tudo acontece, ou nada acontece</mark>. Pense numa transferência bancária. Tirar R$ 100 da conta A e pôr R$ 100 na conta B são dois passos, mas, para você, é um único "movimento". Se o sistema cair no meio, o dinheiro não pode sumir nem aparecer do nada. Já o **isolamento** responde a outra pergunta: quando duas pessoas mexem nos mesmos dados ao mesmo tempo, o que cada uma pode enxergar do trabalho da outra? É como dois caixas de banco atendendo clientes da mesma conta. Quanto mais cuidado para um não atrapalhar o outro, mais lento o balcão.

## Por que isso importa

Imagine uma loja com 10 mil pedidos por dia. Em horário de pico, centenas de pessoas compram ao mesmo tempo, e várias querem o último par de tênis em estoque. Sem regras claras sobre concorrência, duas compras leem "estoque: 1", as duas aprovam e a loja vende um produto que não tem. O mesmo vale para saldo de conta, vaga em evento, assento em voo.

O bug quase nunca aparece em teste: com uma pessoa por vez, tudo funciona. <mark>Ele surge quando duas requisições se cruzam por milissegundos, em produção</mark>, sem deixar rastro. Entender transações é saber onde estão esses buracos e como fechá-los sem pagar mais desempenho que o necessário.

Este tópico trata de transações **dentro de um único banco**. Quando uma operação precisa atravessar vários bancos ou serviços, o problema muda de natureza e aparece em [Transações distribuídas, sagas e idempotência](../03-senior/02-transacoes-distribuidas.md).

O que se espera de cada nível: o júnior sabe usar `BEGIN`/`COMMIT` e explica o que é ACID. O pleno nomeia as anomalias, sabe qual nível o seu banco usa por padrão e escolhe entre lock e nível de isolamento mais forte. O sênior decide quando abrir mão de transações (BASE, sagas) e defende essa escolha com custo e risco.

## Como funciona

### ACID, sem decorar

ACID é uma sigla com quatro promessas que um banco relacional costuma fazer. Cada letra tem um exemplo na transferência de R$ 100 da conta A para a B:

- **Atomicidade (A):** tudo ou nada. Se o banco cair depois de debitar A e antes de creditar B, ao reiniciar ele desfaz o débito.
- **Consistência (C):** a transação leva o banco de um estado válido a outro, respeitando as regras que você definiu (saldo não negativo, chave estrangeira existente). Quem declara as regras é você, com `CHECK`, `UNIQUE` e chaves estrangeiras.
- **Isolamento (I):** transações simultâneas não se atrapalham. É a promessa mais cara e cheia de nuances, e ocupa o resto do tópico.
- **Durabilidade (D):** depois do `COMMIT`, o dado sobrevive a uma queda de energia, porque o banco grava num log em disco antes de confirmar.

Kleppmann observa que "isolamento" significa coisas diferentes em bancos diferentes [1]. Por isso vale conhecer os níveis pelo nome e pelas anomalias que cada um permite.

### O que é uma transação, na prática

Em SQL, você abre a transação, faz as operações e confirma:

```sql
BEGIN;
UPDATE conta SET saldo = saldo - 100 WHERE id = 'A';
UPDATE conta SET saldo = saldo + 100 WHERE id = 'B';
COMMIT;   -- ou ROLLBACK para desfazer tudo
```

Se qualquer comando falhar ou você chamar `ROLLBACK`, nenhuma das duas linhas muda. O tutorial do PostgreSQL usa justamente esse exemplo bancário para explicar o conceito [2].

### O problema: concorrência cria anomalias

Se as transações rodassem uma de cada vez, não haveria o que discutir. Para ter desempenho, o banco as executa **em paralelo**, e isso abre a porta para as **anomalias**: resultados que não aconteceriam em fila. As principais:

1. **Leitura suja (dirty read):** você lê um dado que outra transação alterou mas ainda não confirmou. Se ela der `ROLLBACK`, você leu algo que nunca existiu.
2. **Leitura não repetível:** você lê a mesma linha duas vezes na mesma transação e recebe valores diferentes, porque outra transação confirmou uma mudança no meio.
3. **Leitura fantasma (phantom read):** você roda a mesma consulta ("pedidos de hoje") duas vezes e, na segunda, aparecem linhas novas inseridas por outra transação.
4. **Atualização perdida (lost update):** duas transações leem o mesmo valor, cada uma calcula o novo e grava, e a segunda escrita apaga a primeira.
5. **Write skew:** duas transações leem o mesmo conjunto, cada uma decide algo válido **sozinha** e escreve em linhas **diferentes**, e o conjunto viola uma regra. Exemplo: um hospital exige pelo menos um médico de plantão. Ana e Bia estão de plantão. Cada uma consulta "quantos estão de plantão?", vê 2 e pede folga. Agora há zero.

<mark>O write skew é o mais difícil de ver: nenhuma linha foi sobrescrita, o conflito está na regra que liga as duas</mark>.

### Os níveis de isolamento

O padrão SQL define quatro níveis, do mais frouxo ao mais estrito. Cada um proíbe mais anomalias que o anterior, e cobra mais desempenho. A documentação do PostgreSQL traz a tabela e mostra como o PostgreSQL a implementa [3]:

| Nível | Leitura suja | Não repetível | Fantasma | Write skew e similares |
| --- | --- | --- | --- | --- |
| Read Uncommitted | possível pelo padrão (no PostgreSQL, se comporta como Read Committed) | possível | possível | possível |
| Read Committed | impedida | possível | possível | possível |
| Repeatable Read | impedida | impedida | impedida no PostgreSQL | possível |
| Serializable | impedida | impedida | impedida | impedida |

Duas observações importantes. O padrão varia por banco: o PostgreSQL usa Read Committed por padrão [3], e o MySQL com InnoDB usa Repeatable Read, com semântica própria. E os nomes são iguais, mas o comportamento não: o SQLite roda uma escrita por vez e, por isso, é serializable por construção [4]. O projeto Hermitage, de Kleppmann, testa na prática o que cada banco permite em cada nível [5].

Serializable também não significa "uma de cada vez". Significa que o resultado equivale a alguma ordem em fila. O banco pode executar em paralelo, desde que ninguém note a diferença.

### Como o banco implementa: MVCC e locks

Há duas grandes famílias de implementação, e a maioria dos bancos modernos mistura as duas.

**Locks (travas).** A transação que vai ler ou escrever uma linha "pega a chave" dela, e quem quer a mesma linha espera. É simples, mas leitores bloqueiam escritores, e dois processos podem esperar um pelo outro (**deadlock**, que o banco resolve cancelando um deles).

**MVCC (Multi-Version Concurrency Control, controle de concorrência com várias versões).** O banco guarda **várias versões** de cada linha, marcadas com a transação que as criou. Quem lê enxerga a versão do momento da sua "foto" (snapshot). Na documentação do PostgreSQL: ler nunca bloqueia escrever, e escrever nunca bloqueia ler [6].

Veja um exemplo passo a passo com MVCC. A linha `saldo` vale 100 na versão v1:

1. A transação T1 começa e tira sua foto: vê saldo = 100.
2. A transação T2 atualiza o saldo para 80 e confirma. O banco cria a versão v2 (80) e mantém a v1 (100) enquanto alguém ainda possa precisar dela.
3. T1 lê de novo. Em **Read Committed**, cada consulta tira uma foto nova, então T1 vê 80. Em **Repeatable Read**, a foto é uma só, do começo da transação, então T1 continua vendo 100.
4. Quando nenhuma transação precisa mais da v1, uma rotina de limpeza a descarta (no PostgreSQL, o *vacuum*).

<mark>Esta é a diferença prática entre os dois níveis: **quando** a foto é tirada</mark>.

![Linha do tempo do saldo com a versão v1 = 100 e a v2 = 80, criada quando T2 confirma. Em Read Committed, T1 lê 100 e depois 80 (duas fotos). Em Repeatable Read, T1 lê 100 nas duas leituras (uma foto só).](./img/mvcc-fotos.png)

### Repeatable Read não salva de tudo

No PostgreSQL, se duas transações em Repeatable Read tentam atualizar a mesma linha a partir da mesma foto, a segunda recebe um erro de serialização e precisa repetir [3]. Isso protege da atualização perdida, mas o write skew, por escrever em linhas diferentes, passa.

O nível **Serializable** usa SSI (Serializable Snapshot Isolation): continua com MVCC, mas monitora as dependências entre transações e cancela uma delas se detectar um padrão impossível em fila. A aplicação precisa estar pronta para repetir [3].

### Como se defender, em ordem de preferência

1. **Deixar o banco fazer a conta.** `UPDATE conta SET saldo = saldo + 50` lê e escreve numa instrução atômica e resolve a atualização perdida (veja o código abaixo).
2. **Travar o que vai decidir.** `SELECT ... FOR UPDATE` bloqueia as linhas lidas até o fim da transação [7]. No caso dos médicos, Ana e Bia passam uma de cada vez.
3. **Subir o nível para Serializable** e repetir a transação em caso de erro de serialização.
4. **Transformar a regra em restrição** (`UNIQUE`, `CHECK`, índice parcial): o banco a verifica mesmo com concorrência.
5. **Controle otimista:** guardar um número de versão e fazer `UPDATE ... WHERE id = 1 AND versao = 7`. Se 0 linhas forem afetadas, alguém mexeu: releia e tente de novo. Bom quando conflitos são raros.

### E fora do banco relacional: BASE

Muitos bancos NoSQL trocam parte dessas garantias por disponibilidade e escala. **BASE** (Basically Available, Soft state, Eventually consistent) descreve essa postura: o sistema continua respondendo e as réplicas só **eventualmente** concordam. É uma brincadeira química (ácido contra base), não um padrão formal. Veja [CAP, PACELC e modelos de consistência](03-cap-e-consistencia.md) e [Replicação](01-replicacao.md).

## Na prática

### Sem código

Você pode ver uma atualização perdida numa planilha compartilhada (Google Sheets) aberta em duas janelas. Na A1, escreva 100. Na janela 1, leia o valor (100). Na janela 2, leia também. Agora digite 150 (100 mais 50) na janela 1 e 150 na janela 2. O valor final é 150, mas deveria ser 200: cada "transação" fez a conta certa a partir de uma leitura já velha.

### Com código

O primeiro programa usa o SQLite (já vem no Python) e duas threads que depositam R$ 50 cada numa conta de R$ 100. No modo "ingênuo", cada thread lê o saldo, soma em Python e grava. No modo "atômico", o banco faz a soma na própria instrução. Você vai ver que o ingênuo perde um depósito.

```python
import sqlite3, threading, time, os, tempfile

ARQ = os.path.join(tempfile.mkdtemp(), "banco.db")   # arquivo temporário

def conectar():
    # isolation_level=None: nós controlamos a transação; timeout espera o lock liberar
    return sqlite3.connect(ARQ, timeout=10, isolation_level=None)

def preparar():
    c = conectar()
    c.execute("DROP TABLE IF EXISTS conta")
    c.execute("CREATE TABLE conta (id INTEGER PRIMARY KEY, saldo INTEGER)")
    c.execute("INSERT INTO conta VALUES (1, 100)")
    c.close()

def deposito_ingenuo(valor):
    c = conectar()
    saldo = c.execute("SELECT saldo FROM conta WHERE id=1").fetchone()[0]   # 1) lê o saldo
    time.sleep(0.1)                                                          # 2) "processa" um pouco
    c.execute("UPDATE conta SET saldo=? WHERE id=1", (saldo + valor,))      # 3) grava o valor calculado
    c.close()

def deposito_atomico(valor):
    c = conectar()
    c.execute("UPDATE conta SET saldo = saldo + ? WHERE id=1", (valor,))    # lê e soma dentro do banco
    c.close()

for nome, f in [("ingênuo (lê, soma, grava)", deposito_ingenuo),
                ("atômico (saldo = saldo + 50)", deposito_atomico)]:
    preparar()
    ts = [threading.Thread(target=f, args=(50,)) for _ in range(2)]
    [t.start() for t in ts]; [t.join() for t in ts]
    c = conectar()
    print(f"{nome}: saldo final = {c.execute('SELECT saldo FROM conta').fetchone()[0]} (esperado 200)")
```

Saída:

```
ingênuo (lê, soma, grava): saldo final = 150 (esperado 200)
atômico (saldo = saldo + 50): saldo final = 200 (esperado 200)
```

O segundo programa mostra o write skew num mini banco de brinquedo com snapshot isolation (cada transação trabalha numa cópia do estado no início). Ana e Bia pedem folga ao mesmo tempo.

```python
class Banco:
    def __init__(self, dados):
        self.dados = dict(dados)
    def begin(self):
        return Tx(self)

class Tx:
    def __init__(self, banco):
        self.banco = banco
        self.foto = dict(banco.dados)   # snapshot: cópia do estado no início
        self.escritas = {}
    def ler(self, k): return self.escritas.get(k, self.foto[k])
    def escrever(self, k, v): self.escritas[k] = v
    def commit(self):
        # Snapshot isolation só barra duas escritas na MESMA chave. Aqui são chaves diferentes.
        self.banco.dados.update(self.escritas)

def sair_do_plantao(tx, quem):
    # regra de negócio: sempre pelo menos 1 médico de plantão
    de_plantao = [m for m in ("ana", "bia") if tx.ler(m) == "plantao"]
    if len(de_plantao) >= 2:
        tx.escrever(quem, "folga")

banco = Banco({"ana": "plantao", "bia": "plantao"})
t1, t2 = banco.begin(), banco.begin()      # as duas começam antes de qualquer commit
sair_do_plantao(t1, "ana")                 # Ana vê 2 de plantão, sai
sair_do_plantao(t2, "bia")                 # Bia também vê 2 de plantão, sai
t1.commit(); t2.commit()
print("estado final:", banco.dados)
print("médicos de plantão:", sum(v == "plantao" for v in banco.dados.values()), "(regra exigia >= 1)")
```

Saída:

```
estado final: {'ana': 'folga', 'bia': 'folga'}
médicos de plantão: 0 (regra exigia >= 1)
```

<mark>Cada decisão estava certa com a foto que cada transação via</mark>. A regra só quebrou quando as duas foram somadas. Em um banco real, o remédio seria `SELECT ... FOR UPDATE` nas duas linhas ou o nível Serializable.

Em um banco real, o remédio seria `SELECT ... FOR UPDATE` nas duas linhas ou o nível Serializable.

## Decisões e trade-offs

- **Qual nível usar?** <mark>Comece no padrão do seu banco (Read Committed no PostgreSQL)</mark>. Suba o nível, ou use `FOR UPDATE`, só nas transações que tomam decisões com base no que leram. Serializable em tudo é seguro, mas custa tentativas repetidas e mais memória para rastrear dependências.
- **Lock pessimista ou controle otimista?** Lock pessimista (`FOR UPDATE`) é melhor quando o conflito é frequente, por exemplo o último ingresso de um show. Controle otimista (coluna de versão) é melhor quando conflitos são raros, por exemplo duas pessoas editando o mesmo perfil. No segundo caso, travar é desperdício.
- **Transação curta.** <mark>Quanto mais tempo aberta, mais versões o MVCC guarda e mais conflitos surgem</mark>. Nunca chame uma API externa dentro de uma transação.
- **Aceitar a anomalia às vezes é válido.** Um contador de visualizações pode perder um incremento. Saldo, estoque e vaga não podem.
- **Quando sair do ACID.** Com dados em bancos ou serviços diferentes, a transação única deixa de existir: o caminho é saga, outbox e idempotência, ou consistência eventual.

## Erros comuns

- Ler, calcular na aplicação e gravar, em vez de deixar o banco calcular (`saldo = saldo + x`).
- Supor que "Repeatable Read" é igual em todos os bancos. A mesma palavra tem garantias diferentes no PostgreSQL, no MySQL e no SQL Server.
- Usar nível Serializable sem tratar o erro de serialização e sem repetir a transação.
- <mark>Deixar a transação aberta durante uma chamada de rede, e travar linhas por segundos</mark>.
- Travar linhas em ordens diferentes em partes diferentes do código, o que cria deadlocks. Padronize a ordem (por exemplo, sempre pelo menor id primeiro).
- Confundir a C do ACID (regras de integridade) com a C do CAP (réplicas concordando).

## Resumo para fixar

- Transação é um bloco "tudo ou nada"; ACID são as quatro promessas em torno dela.
- Isolamento não é liga/desliga: são níveis, e cada um permite certas anomalias.
- Write skew é a anomalia mais sutil: duas escritas em linhas diferentes que juntas quebram uma regra.
- MVCC mantém várias versões para leitores e escritores não se bloquearem; a diferença entre Read Committed e Repeatable Read é quando a foto é tirada.
- Prefira a defesa mais simples: instrução atômica, depois lock explícito, depois nível mais forte com retry.
- Fora de um banco só, as garantias mudam: BASE, sagas e consistência eventual.

## Para ir além

- **Hermitage.** Testes de Kleppmann que mostram, banco a banco, quais anomalias cada nível permite [5].
- **Snapshot isolation vs serializable.** O Repeatable Read do PostgreSQL é snapshot isolation e permite write skew. O SSI foi criado para detectá-lo sem voltar a travar tudo [3][8].
- **Tipos de lock no PostgreSQL.** Há locks de linha (`FOR UPDATE`, `FOR SHARE`, `FOR NO KEY UPDATE`), de tabela e advisory locks, controlados pela aplicação [7].

## Como estudar

1. Leia o capítulo "Transactions" do livro de Kleppmann (capítulo 7), ao menos as seções sobre as anomalias [1].
2. Leia a página de níveis de isolamento do PostgreSQL [3].
3. Exercício: no PostgreSQL (ou num Docker com a imagem oficial), abra duas sessões `psql` e reproduza o write skew dos médicos em Read Committed. Depois repita em Serializable. Resultado esperado: no primeiro caso, zero médicos; no segundo, uma das sessões falha com erro de serialização.

## Vídeos para estudar

- **"Níveis de Isolamento de Transações - Guilherme Bernal"**, canal Cubos Tecnologia, cerca de 28 minutos, em português. Palestra sobre os níveis de isolamento e seus efeitos. Serve a quem quer ouvir o assunto com calma em português. https://www.youtube.com/watch?v=JU6lj8_z0HA
- **"ACID Properties in Databases With Examples"**, canal ByteByteGo, cerca de 5 minutos, em inglês. Revisão visual e curta das quatro propriedades do ACID. Serve para fixar a sigla antes dos níveis. https://www.youtube.com/watch?v=GAe5oB742dw
- **"Isolation levels (REPEATABLE READ won't save you)"**, canal Hello Interview, cerca de 2 minutos, em inglês. Resumo rápido sobre os limites do Repeatable Read. Serve de revisão depois de ler o tópico. https://www.youtube.com/watch?v=_6ef7AQ83rc

## Conecta com

- [Bancos de dados: SQL, NoSQL e índices](../01-junior/04-bancos-de-dados.md): onde as transações vivem.
- [Replicação](01-replicacao.md): por que réplicas podem estar desatualizadas.
- [CAP, PACELC e modelos de consistência](03-cap-e-consistencia.md): a outra "consistência", entre réplicas.
- [Transações distribuídas, sagas e idempotência](../03-senior/02-transacoes-distribuidas.md): quando uma transação atravessa vários bancos.
- [Consenso e eleição de líder](../03-senior/01-consenso.md): como sistemas distribuídos concordam sobre uma ordem.

## Fontes

1. Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 7 "Transactions", O'Reilly. https://dataintensive.net/
2. "Transactions", tutorial do PostgreSQL. https://www.postgresql.org/docs/current/tutorial-transactions.html
3. "Transaction Isolation", documentação do PostgreSQL. https://www.postgresql.org/docs/current/transaction-iso.html
4. "Isolation in SQLite", documentação do SQLite. https://www.sqlite.org/isolation.html
5. Martin Kleppmann, "Hermitage: testing transaction isolation levels". https://github.com/ept/hermitage
6. "Introduction to MVCC", documentação do PostgreSQL. https://www.postgresql.org/docs/current/mvcc-intro.html
7. "Explicit Locking", documentação do PostgreSQL. https://www.postgresql.org/docs/current/explicit-locking.html
8. "Serializable Snapshot Isolation (SSI) in PostgreSQL", wiki do PostgreSQL. https://wiki.postgresql.org/wiki/SSI
