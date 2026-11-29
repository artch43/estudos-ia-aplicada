---
titulo: "Bancos de dados: SQL, NoSQL e índices"
etapa: 01 · Júnior
ordem: 4
resumo: "Bancos relacionais, de documentos, chave-valor, colunares e de grafos guardam dados de formas diferentes; escolher bem e usar índices (B-tree) decide se uma consulta leva 4 microssegundos ou 17 milissegundos."
tempo_leitura: "15 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Um banco de dados é um sistema especializado em guardar informação de forma duradoura e achá-la rápido. A analogia é uma biblioteca. Os livros são os dados. O jeito de organizar as prateleiras (por assunto, por autor, por cor) é o modelo de dados. O catálogo com fichas ordenadas, que diz em que prateleira está cada livro, é o índice. Sem catálogo, achar um livro exige passar por todas as prateleiras. Com catálogo, você vai direto. Existem tipos diferentes de bibliotecas, cada um bom em um uso: o relacional (fichas e tabelas bem organizadas), o de documentos (pastas com tudo de um assunto junto), o chave-valor (um armário de gavetas numeradas), o colunar (para somar uma coluna inteira) e o de grafos (para seguir ligações entre coisas).

## Por que isso importa

O banco de dados costuma ser o ponto mais difícil de mudar e o primeiro a virar gargalo. Aplicações são fáceis de multiplicar: sobem-se 10 cópias do servidor e pronto. Os dados são uma coisa só, e todas as cópias dependem deles. Por isso duas decisões aparecem cedo e custam caro:

1. **Qual tipo de banco usar**, o que define como você modela os dados e o que consegue perguntar a eles.
2. **Como indexar**, o que define se as consultas respondem em microssegundos ou em segundos.

Exemplo: uma loja com 10 mil pedidos por dia acumula 3,65 milhões por ano. Mostrar "meus pedidos" para um cliente é uma busca por `cliente_id`. Sem índice, o banco olha os 3,65 milhões de linhas toda vez. Com índice, vai direto às poucas linhas do cliente. É a diferença entre uma tela instantânea e uma tela travada.

## Como funciona

### O modelo relacional (SQL)

O banco **relacional** organiza dados em **tabelas**: linhas (registros) e colunas (campos). Exemplos: PostgreSQL, MySQL, SQLite. A linguagem de consulta é o **SQL**.

Para a loja, três tabelas:

```
clientes (id, nome, email)
pedidos  (id, cliente_id, criado_em, total)
itens    (id, pedido_id, produto_id, quantidade, preco)
```

Cada tabela tem uma **chave primária** (`id`), que identifica a linha de forma única. A coluna `cliente_id` em `pedidos` é uma **chave estrangeira**: aponta para um cliente. O banco pode impedir que um pedido aponte para um cliente que não existe (integridade referencial) [6].

Para juntar dados de tabelas diferentes, você usa um **JOIN**:

```sql
SELECT c.nome, p.id, p.total
FROM pedidos p
JOIN clientes c ON c.id = p.cliente_id
WHERE c.id = 42;
```

Duas ideias dão força ao modelo relacional:

- **Normalização.** Cada fato fica em um só lugar. O nome do cliente está só em `clientes`; se ele mudar de nome, você altera uma linha, e todos os pedidos refletem. Evita duplicação e inconsistência.
- **Transações.** Um grupo de operações é tratado como uma só: ou todas acontecem, ou nenhuma. "Debitar a conta A e creditar a conta B" nunca fica pela metade. As garantias de transação (ACID) têm um tópico próprio em [Transações e isolamento](../02-pleno/06-transacoes-e-isolamento.md).

Pontos fortes: modelo flexível para perguntas novas (você pode consultar de ângulos que não previu), integridade forte, SQL maduro e universal. Ponto de atenção: escalar um relacional para além de uma máquina é mais difícil (veremos em [Particionamento](../02-pleno/02-particionamento.md) e [Replicação](../02-pleno/01-replicacao.md)).

### Famílias NoSQL

"NoSQL" é o nome genérico para bancos que fogem do modelo relacional clássico. Não é uma coisa só: são várias famílias, cada uma pensada para um uso.

**Chave-valor.** Funciona como um grande dicionário: dado uma chave, devolve um valor. Exemplos: Redis, DynamoDB, Memcached. É extremamente rápido para buscar por chave exata. Não serve para consultas do tipo "todos os pedidos acima de R$ 100". Usos clássicos: cache, sessões, contadores, filas simples. Exemplo: `sessao:abc123 -> {"usuario": 42, "expira": ...}`.

**Documento.** Guarda documentos (em geral JSON), cada um com sua própria estrutura. Exemplos: MongoDB, Firestore. Na loja, um pedido pode ser um documento só, com os itens dentro:

```json
{
  "_id": 7,
  "cliente": {"id": 42, "nome": "Ana"},
  "itens": [
    {"produto": "Caneca", "quantidade": 2, "preco": 25.0},
    {"produto": "Camiseta", "quantidade": 1, "preco": 60.0}
  ],
  "total": 110.0
}
```

Para mostrar o pedido, uma leitura traz tudo, sem JOINs. É a ideia de guardar junto o que se lê junto. Ponto fraco: se o nome da Ana está copiado em 500 pedidos, mudá-lo é trabalhar em 500 documentos (o preço da duplicação). Funciona bem quando os dados têm estrutura variável e são lidos como um bloco [7].

**Colunar e wide-column.** Aqui o nome confunde, e vale distinguir dois mundos:

- Bancos **colunares** (para análise): ClickHouse, BigQuery, Redshift. Guardam cada coluna junta no disco. Se você quer a soma de `total` de 100 milhões de pedidos, lê só a coluna `total`, e não as linhas inteiras. Excelentes para relatórios e agregações; ruins para escrever ou atualizar linha a linha.
- Bancos **wide-column** (para escala de escrita): Cassandra, Bigtable. Distribuem linhas por muitas máquinas e aceitam volumes enormes de escrita, com um modelo de consulta mais restrito.

**Grafo.** Guardam **nós** (pessoas, produtos) e **arestas** (relações: "segue", "comprou"), e consultam seguindo ligações. Exemplo: Neo4j. Resolvem bem perguntas como "amigos de amigos que compraram o mesmo livro", que em SQL virariam vários JOINs encadeados. Usos: redes sociais, recomendações, detecção de fraude.

| Família | Boa em | Ruim em | Exemplos |
| --- | --- | --- | --- |
| Relacional | Consultas variadas, integridade, transações | Escalar escrita para muitas máquinas | PostgreSQL, MySQL |
| Chave-valor | Busca por chave, latência mínima | Consultas por outros campos | Redis, DynamoDB |
| Documento | Dados em blocos, estrutura flexível | Relações complexas entre documentos | MongoDB, Firestore |
| Colunar (análise) | Somar e agrupar colunas enormes | Atualizar linha a linha | ClickHouse, BigQuery |
| Wide-column | Escrita massiva distribuída | Consultas ad hoc | Cassandra, Bigtable |
| Grafo | Relações profundas | Dados sem muitas ligações | Neo4j |

### Modelando os dados

**Modelar** é decidir que tabelas (ou documentos) existem e como se ligam. Uma regra útil: **modele pelas perguntas que você fará**. Liste as consultas mais importantes ("pedidos de um cliente por data", "produtos mais vendidos no mês") e desenhe a estrutura para responder a elas bem.

Em relacional, você parte do mundo real (clientes, pedidos, itens) e normaliza; as perguntas ganham flexibilidade com JOINs. Em NoSQL, você parte das consultas e **desnormaliza**: copia dados para que cada pergunta seja respondida lendo um lugar só. Desnormalizar troca espaço e simplicidade de leitura por trabalho extra na escrita (manter as cópias coerentes).

Relações de um para muitos (um cliente tem muitos pedidos) vão em uma chave estrangeira no lado "muitos". Relações de muitos para muitos (produtos e categorias) precisam de uma tabela intermediária.

### Índices: como achar sem varrer tudo

Um **índice** é uma estrutura extra que o banco mantém para achar linhas rápido por uma coluna, como o índice remissivo de um livro. Sem ele, o banco faz um **full scan** (varredura completa): lê todas as linhas e confere uma a uma. Com ele, vai direto ao destino.

A estrutura mais comum é a **B-tree** (árvore B). Em PostgreSQL, por exemplo, `CREATE INDEX` cria uma B-tree por padrão [3]. Imagine a árvore assim:

1. No topo há uma página (bloco de disco) com algumas faixas: "ids de 1 a 300 mil vão por aqui, de 300 mil a 600 mil por ali...".
2. Cada faixa aponta para uma página de nível inferior, que subdivide mais.
3. No último nível ficam as folhas, com as chaves em ordem e a indicação de onde está cada linha.

Para achar um valor, você desce do topo até a folha, passando por poucos níveis. Como cada página guarda centenas de chaves, três níveis já cobrem dezenas de milhões de linhas (300 × 300 × 300 = 27 milhões). Ou seja, achar uma linha em 1 milhão leva só 3 ou 4 leituras de página, em vez de 1 milhão. O custo cresce de forma logarítmica: dobrar os dados quase não muda o tempo.

Como as chaves ficam ordenadas, a B-tree também serve para **faixas** (`WHERE data BETWEEN ...`) e **ordenação** (`ORDER BY`), não só para igualdade.

<!-- diagrama: indice-btree — Duas metades lado a lado. Esquerda "Sem índice (full scan)": uma tabela "pedidos" de 1.000.000 de linhas, com uma seta varrendo todas as linhas de cima a baixo, rótulo "17,3 ms, SCAN pedidos". Direita "Com índice B-tree em cliente_id": uma árvore de três níveis (raiz com faixas "1-33k | 33k-66k | 66k-100k", nível do meio com sub-faixas, folhas com valores de cliente_id em ordem), um caminho destacado em dourado de cima até a folha "cliente_id = 4242" e dali até as 14 linhas do cliente na tabela, rótulo "0,004 ms, SEARCH USING INDEX". -->

#### O preço do índice

Índice não é de graça:

- **Escritas ficam mais lentas.** Toda vez que você insere ou altera uma linha, o banco também atualiza cada índice daquela tabela.
- **Ocupam espaço**, em disco e em memória.
- **Nem sempre são usados.** O banco decide se vale usar. Se a consulta devolve metade da tabela, varrer tudo pode ser mais rápido.

Por isso a regra é indexar o que é consultado com frequência (colunas de `WHERE`, de `JOIN` e de `ORDER BY`), e não "tudo por via das dúvidas".

#### Índice composto e a ordem das colunas

Um índice pode cobrir mais de uma coluna: `(cliente_id, criado_em)`. A ordem importa, como numa lista telefônica ordenada por sobrenome e depois por nome: ela ajuda a achar "Silva" e "Silva, Ana", mas não ajuda a achar todos os "Ana". Esse índice acelera `WHERE cliente_id = 42` e `WHERE cliente_id = 42 AND criado_em > ...`, mas não `WHERE criado_em > ...` sozinho [4].

#### Coisas que impedem o uso do índice

- Aplicar função na coluna: `WHERE cliente_id + 0 = 4242` obriga a varrer tudo, porque o banco não consegue usar a ordem das chaves.
- Comparar tipos diferentes, o que força conversões.
- Buscas com curinga no início (`LIKE '%ana'`).

A ferramenta para checar é o **plano de execução** (`EXPLAIN`), que mostra como o banco pretende executar a consulta e se usará o índice [5].

### Quando usar cada um

Uma regra de bolso: **comece com um relacional**, em geral PostgreSQL. Ele resolve a grande maioria dos problemas, tem consultas flexíveis e garantias fortes. Procure outra coisa quando houver uma necessidade concreta:

| Necessidade | Considere |
| --- | --- |
| Cache, sessões, contadores, latência mínima | Chave-valor (Redis) |
| Documentos com estrutura variável, lidos inteiros | Documento (MongoDB) |
| Relatórios e agregações sobre bilhões de linhas | Colunar (ClickHouse, BigQuery) |
| Escrita massiva em muitos servidores, consultas simples | Wide-column (Cassandra) |
| Relações profundas entre entidades | Grafo (Neo4j) |
| Busca de texto com relevância | Motor de busca (ver [Busca](../02-pleno/09-busca.md)) |

É comum usar **mais de um** banco no mesmo sistema (às vezes chamado de persistência poliglota): relacional como fonte da verdade, Redis como cache, um motor de busca para pesquisa. O custo é ter de manter os dados coerentes entre eles.

## Na prática

### Sem código

**Sinta a diferença do índice com uma lista de papel.** Escreva (ou use uma planilha com) uma lista de 500 nomes em ordem aleatória. Peça a um amigo para achar "Carvalho". Ele vai olhar um por um (full scan). Agora ordene a lista por nome e peça de novo: ele abre no meio, vê que "Carvalho" vem antes, abre no meio da metade, e assim por diante. É a busca binária, a ideia por trás da B-tree. Em 500 nomes, são no máximo 9 olhadas em vez de 500.

**Planilha como mini banco.** No Google Sheets ou no Excel, crie duas abas: `clientes` e `pedidos`, com um `cliente_id` na segunda. Use `PROCV` (VLOOKUP) para trazer o nome do cliente para cada pedido. Você acabou de fazer um JOIN. Agora imagine mudar o nome de um cliente: você muda em um lugar só (normalizado). Se tivesse copiado o nome em cada pedido, teria de alterar todas as cópias. Esse é o trade-off entre relacional e documento.

### Com código

O script abaixo cria, em memória, uma tabela de 1 milhão de pedidos com SQLite (que já vem com o Python), roda a mesma consulta sem índice e depois com índice, e mostra o plano de execução nos dois casos. Você vai ver o banco trocar de `SCAN` (varrer tudo) para `SEARCH ... USING INDEX`, e a queda de tempo.

```python
# SQLite: o mesmo SELECT sem e com índice (B-tree)
import sqlite3, time, random
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE pedidos (id INTEGER PRIMARY KEY, cliente_id INT, total REAL)")
random.seed(1)
# 1 milhão de pedidos de até 100 mil clientes diferentes
con.executemany("INSERT INTO pedidos (cliente_id, total) VALUES (?, ?)",
                [(random.randint(1, 100_000), random.random() * 500) for _ in range(1_000_000)])
q = "SELECT COUNT(*), SUM(total) FROM pedidos WHERE cliente_id = 4242"
def medir():
    t = time.perf_counter()
    for _ in range(20): r = con.execute(q).fetchone()   # repete 20x e tira a média
    return r, (time.perf_counter() - t) / 20 * 1000
print("plano sem índice:", con.execute("EXPLAIN QUERY PLAN " + q).fetchall()[0][3])
r, ms = medir(); print(f"sem índice: {ms:8.3f} ms  resultado {r[0]} linhas")
con.execute("CREATE INDEX idx_cliente ON pedidos (cliente_id)")   # cria a B-tree
print("plano com índice:", con.execute("EXPLAIN QUERY PLAN " + q).fetchall()[0][3])
r, ms = medir(); print(f"com índice: {ms:8.3f} ms  resultado {r[0]} linhas")
# função aplicada na coluna impede o uso do índice
print("plano com cliente_id + 0:", con.execute(
    "EXPLAIN QUERY PLAN SELECT * FROM pedidos WHERE cliente_id + 0 = 4242").fetchall()[0][3])
```

Saída de uma execução:

```
plano sem índice: SCAN pedidos
sem índice:   17.295 ms  resultado 14 linhas
plano com índice: SEARCH pedidos USING INDEX idx_cliente (cliente_id=?)
com índice:    0.003 ms  resultado 14 linhas
plano com cliente_id + 0: SCAN pedidos
```

Resultado: a mesma resposta (14 linhas), cerca de 17 ms sem índice e menos de 0,01 ms com índice, uma diferença de milhares de vezes. E na última linha, a função aplicada à coluna fez o banco voltar ao `SCAN`. Os tempos variam com a máquina, mas a ordem de grandeza se mantém. Para o PostgreSQL, o equivalente é `EXPLAIN` (ou `EXPLAIN ANALYZE`) antes da consulta [5].

## Decisões e trade-offs

- **Relacional por padrão.** Flexibilidade de consulta e integridade valem mais do que o ganho de desempenho teórico de outras famílias, na maioria dos sistemas pequenos e médios.
- **NoSQL por um motivo concreto.** Escala de escrita, estrutura variável, latência mínima, grafo. "É moderno" não é motivo.
- **Normalizar ou desnormalizar?** Normalize por padrão. Desnormalize onde uma leitura quente exigir, ciente de que as cópias precisam ser mantidas coerentes.
- **Quantos índices?** Os que cobrem as consultas frequentes. Mais índices aceleram leituras e freiam escritas. Revise periodicamente quais não são usados.
- **Um banco ou vários?** Vários dão ferramentas certas para cada tarefa, mas multiplicam a operação e o risco de dados fora de sincronia.
- **O que se espera de cada nível?** Júnior: explicar as famílias, escrever SQL com JOIN e criar um índice para uma consulta lenta. Pleno: modelar pelas consultas, ler planos de execução e escolher entre bancos. Sênior: decidir quando um banco único não basta, planejar migrações de modelo sem parar o sistema, e saber quando *não* introduzir outro banco.

## Erros comuns

- Escolher o banco pela moda e depois descobrir que a consulta principal é impossível nele.
- Não ter índice em chaves estrangeiras e em colunas de filtro frequentes.
- Criar índice em toda coluna.
- Aplicar função na coluna do `WHERE` e perder o índice.
- Guardar arquivos grandes (imagens, vídeos) dentro do banco, em vez de um armazenamento de objetos com a referência no banco.
- Fazer consultas em loop no código (uma por item de lista) em vez de uma só consulta com `JOIN` ou `IN`.
- Usar `SELECT *` em tabelas largas quando só duas colunas são necessárias.
- Testar com 100 linhas e descobrir o problema com 10 milhões em produção.

## Resumo para fixar

- Há famílias de bancos (relacional, chave-valor, documento, colunar, wide-column, grafo), cada uma boa em um tipo de uso.
- Comece relacional (por exemplo, PostgreSQL) e mude por uma razão concreta.
- Normalizar evita duplicação; desnormalizar acelera leituras ao custo de manter cópias.
- Índice B-tree troca espaço e escrita mais lenta por leitura muito mais rápida: de varrer N linhas para descer 3 ou 4 níveis.
- Use `EXPLAIN` para ver se o índice está sendo usado, e modele pelas perguntas que você fará.

## Para ir além

- **B-tree versus LSM-tree.** Bancos como PostgreSQL e MySQL atualizam páginas no lugar (B-tree), o que favorece leituras previsíveis; Cassandra e RocksDB acumulam escritas em memória e as despejam em arquivos ordenados (LSM-tree), o que favorece escrita rápida [1].
- **B-tree versus B+tree.** Na prática, bancos usam a variante B+tree, em que só as folhas guardam os ponteiros para as linhas e são ligadas entre si, o que acelera varreduras de faixa [1].
- **Índices cobrindo a consulta.** Quando o índice já contém todas as colunas pedidas, o banco nem precisa ir à tabela (*index-only scan*).
- **Outros tipos de índice.** O PostgreSQL oferece, além da B-tree, hash, GiST, SP-GiST, GIN e BRIN, cada um para um tipo de consulta (texto, geoespacial, tabelas gigantes ordenadas por tempo) [3].
- **Seletividade e estatísticas.** O otimizador do banco estima quantas linhas cada filtro devolve a partir de estatísticas; estatísticas velhas levam a planos ruins.
- **Modelo de dados em DynamoDB e Cassandra.** Nesses bancos, a chave de partição define a distribuição dos dados e as consultas possíveis; é a ponte para o tópico de [Particionamento](../02-pleno/02-particionamento.md).

## Como estudar

1. Leia o capítulo 3 de Kleppmann ("Storage and Retrieval") para entender B-trees e LSM-trees por dentro [1].
2. Leia o guia "Use the Index, Luke", que ensina indexação SQL com cuidado e bons exemplos [2].
3. Exercício: instale SQLite (ou rode o script deste tópico), crie uma tabela com 1 milhão de linhas e meça uma consulta antes e depois do índice. Resultado esperado: o plano muda de `SCAN` para `SEARCH USING INDEX`, e o tempo cai por um fator de centenas ou milhares.
4. Segundo exercício: com a mesma tabela, crie um índice composto `(cliente_id, total)` e teste consultas que usam só `total`. Veja no plano que o índice não ajuda quando a primeira coluna não aparece no filtro.

## Vídeos para estudar

- **"How To Choose The Right Database?"**, canal ByteByteGo, cerca de 7 minutos, em inglês. Passeia pelas famílias de bancos e mostra como escolher entre elas. https://www.youtube.com/watch?v=kkeFE6iRfMM
- **"what is a database index?"**, canal Hussein Nasser, cerca de 5 minutos, em inglês. Introdução ao índice, indicada para quem quer entender o conceito antes da B-tree. https://www.youtube.com/watch?v=Jemuod4wKWo
- **"The Secret Sauce Behind NoSQL: LSM Tree"**, canal ByteByteGo, cerca de 8 minutos, em inglês. Explica a outra estratégia de armazenamento, usada em muitos bancos NoSQL; serve como complemento depois de entender a B-tree. https://www.youtube.com/watch?v=I6jB0nM9SKU

## Conecta com

- [APIs](03-apis.md): o que fica na frente do banco e molda os dados expostos.
- [Cache](05-cache.md): como aliviar o banco guardando respostas em memória.
- [Escalabilidade](06-escalabilidade.md): o banco como o grande desafio de crescer.
- [Replicação](../02-pleno/01-replicacao.md): cópias do banco para ler mais e sobreviver a falhas.
- [Particionamento](../02-pleno/02-particionamento.md): dividir os dados em várias máquinas.
- [Transações e isolamento](../02-pleno/06-transacoes-e-isolamento.md): as garantias do ACID.
- [Vector database](../../02-rag/02-vector-database.md): um banco especializado em busca por similaridade, usado em apps de IA.

## Fontes

1. "Designing Data-Intensive Applications", Martin Kleppmann, O'Reilly, capítulos 2 e 3. https://dataintensive.net/
2. "Use the Index, Luke", Markus Winand. https://use-the-index-luke.com/
3. "Index Types", documentação do PostgreSQL. https://www.postgresql.org/docs/current/indexes-types.html
4. "Multicolumn Indexes", documentação do PostgreSQL. https://www.postgresql.org/docs/current/indexes-multicolumn.html
5. "EXPLAIN", documentação do PostgreSQL. https://www.postgresql.org/docs/current/sql-explain.html
6. "Constraints", documentação do PostgreSQL (chaves primárias e estrangeiras). https://www.postgresql.org/docs/current/ddl-constraints.html
7. "Data Modeling Introduction", documentação do MongoDB. https://www.mongodb.com/docs/manual/core/data-modeling-introduction/
8. "Query Planning", documentação do SQLite. https://www.sqlite.org/queryplanner.html
