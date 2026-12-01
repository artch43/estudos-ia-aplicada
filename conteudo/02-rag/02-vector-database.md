---
titulo: Vector database
etapa: 02 · RAG
ordem: 2
resumo: Um vector database é o arquivo onde ficam os vetores dos seus textos, com etiquetas para filtrar, e que acha rápido os mais parecidos com a pergunta.
tempo_leitura: 13 min
atualizado_em: 2026-11-29
video: videos/02-rag/vector-database.mp4
---

## Em um parágrafo

Um vector database (banco de dados vetorial) guarda os embeddings dos seus textos junto de informações extras e consegue achar rapidamente os mais parecidos com uma pergunta. Pense numa biblioteca enorme em que os livros não estão em ordem alfabética, mas agrupados por assunto: livros parecidos ficam na mesma estante. Um bibliotecário muito rápido leva você até a estante certa em segundos. <mark>O banco vetorial é essa biblioteca</mark>, e as etiquetas nos livros (autor, ano, seção) são os metadados.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do banco vetorial: cada registro tem um ID, o vetor e metadados; o índice aproximado acha os vizinhos da pergunta; o filtro por cliente precisa estar em toda consulta."><defs><marker id="seta-vector-database" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Registro</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">ID + vetor + dados</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-vector-database)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Índice</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">aproximado (HNSW)</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-vector-database)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">rápido, mas pode</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">perder vizinhos</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pergunta</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">vira vetor</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-vector-database)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Filtro</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">por cliente</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-vector-database)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">segurança,</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">não detalhe</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Resultado</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">os k mais perto</text></svg></figure>

## Por que isso importa

Lembre: um embedding é uma lista de números que funciona como o "endereço" de um texto num mapa de significados (veja [Embeddings](../01-fundamentos/08-embeddings.md)). Depois do chunking, você tem milhares ou milhões desses endereços.

Comparar a pergunta com todos, um por um, funciona para mil pedaços, mas fica lento demais com dez milhões. Além disso, um banco que só guarda números não ajuda muito: você precisa guardar de onde cada vetor veio (arquivo, página, texto original) e restringir a busca: "só documentos do cliente X", "só de 2026".

Exemplo sério: um sistema atende várias empresas e indexa o manual de cada uma. A busca da empresa A nunca pode devolver um trecho da empresa B. Isso é filtro por metadado, e <mark>errar aqui vaza dados entre clientes</mark>.

"Mas eu preciso mesmo de um banco novo?" Nem sempre. Com poucos milhares de pedaços, uma lista de vetores na memória e uma conta de similaridade resolvem. <mark>O banco vetorial entra quando você precisa de persistência, filtros, atualização, escala e operação</mark> (backup, acesso, monitoramento). Este tópico mostra o que ele faz por dentro para você decidir.

## Como funciona

O Pinecone define um banco vetorial como o que indexa e guarda embeddings para busca rápida por similaridade [3]. Na prática, ele junta duas coisas: o que um banco comum faz (criar, atualizar, apagar, fazer backup, controlar acesso) e uma forma especial de indexar vetores.

### O que mora dentro: pontos, vetores e payload

No Qdrant, a unidade de armazenamento se chama **ponto** (point): "um registro formado por um vetor e um payload opcional". O payload é um conjunto de pares chave-valor, como `{"color": "red"}`. Os pontos moram numa **coleção** (collection), que o Qdrant define como um conjunto nomeado de pontos entre os quais você pode buscar. Todos os vetores de uma coleção têm a mesma dimensão e são comparados com uma única métrica. O pgvector chama a mesma ideia de linha de uma tabela, com uma coluna do tipo `vector` [2][4][5].

Resumindo: um registro de banco vetorial tem sempre três partes.

| Parte | Para que serve | Exemplo |
|---|---|---|
| ID | Identificar e atualizar o registro | `42` ou um UUID |
| Vetor | O que a busca compara | 1024 números decimais |
| Payload / metadados | Filtrar e mostrar | `{"cliente": "A", "doc": "manual.pdf", "pagina": 7, "texto": "..."}` |

![Cartão de um registro do banco vetorial com três partes: ID 42; vetor [0,63; -0,12; ...] com 1024 números; e payload com cliente "A", doc "manual.pdf", página 7 e texto "O reembolso do plano anual vai até 7 dias.". Setas indicam que a busca compara só o vetor, enquanto o filtro (cliente = "A") usa o payload.](./img/vectordb-registro.png)

### O ciclo de vida de uma busca

O Pinecone descreve três etapas [3]:

1. **Indexação.** Os vetores são organizados numa estrutura feita para busca rápida, com algoritmos próprios para isso.
2. **Consulta.** O vetor da pergunta é comparado com os do índice por uma medida de proximidade (cosseno, produto interno ou distância euclidiana; veja [Busca vetorial](05-busca-vetorial.md)).
3. **Pós-processamento.** O resultado pode ser reordenado com outra medida antes de voltar (é onde entra o [Reranking](03-reranking.md)).

Como a busca é aproximada (ANN, approximate nearest neighbor), <mark>o acordo central é entre precisão e velocidade</mark>. Em vez de olhar cada livro, o banco olha só as estantes mais promissoras e aceita errar de vez em quando.

Entre as técnicas de índice, o HNSW constrói um grafo em camadas (como um mapa com vista de satélite, de cidade e de rua) e navega de cima para baixo. Foi proposto por Malkov e Yashunin [6] e o mecanismo está detalhado em [Busca vetorial](05-busca-vetorial.md).

### Filtrar antes ou depois? A parte mais traiçoeira

O Pinecone descreve duas formas [3]. No **pré-filtro**, você filtra e depois busca: estreita o espaço de busca, mas pode perder bons resultados e dá trabalho extra. No **pós-filtro**, busca e depois filtra: não perde bons candidatos no início, mas gasta esforço com resultados que serão descartados.

O pgvector é explícito sobre o próprio comportamento: com índice aproximado, o filtro `WHERE` é aplicado depois da varredura do índice, então a consulta filtrada pode devolver menos linhas que o `LIMIT`. O README dá um exemplo: com um filtro que aceita 10% das linhas, você recebe em média cerca de 4 resultados em vez de 40 [2].

As saídas documentadas no pgvector:

- **Scan iterativo:** o banco continua varrendo o índice até achar resultados suficientes (`SET hnsw.iterative_scan = relaxed_order;`).
- **Índice parcial**, quando o filtro tem poucos valores distintos: `CREATE INDEX ... USING hnsw (...) WHERE (category_id = 123);`
- **Particionamento por lista**, quando há muitos valores distintos.
- **Índice comum na coluna do filtro**, quando o filtro é muito seletivo: o banco usa o índice comum e a busca é exata.

O Qdrant resolve de outro jeito: recomenda criar **índices de payload** nos campos que você filtra, e antes de ingerir os dados, para melhor desempenho [7].

### Multitenancy: um índice para todos os clientes?

Multitenancy é atender vários clientes (tenants) com o mesmo sistema. O README do pgvector avisa que, num índice aproximado compartilhado, os vetores de um cliente podem afetar o recall dos outros, e sugere particionamento por lista ou tabelas separadas para isolar. O Pinecone aponta os namespaces como mecanismo de multitenancy. O Qdrant tem uma página inteira sobre o tema [1][2][3].

Regra prática: <mark>o filtro de cliente é a linha mais importante de segurança do seu RAG</mark>. Coloque-o numa única função de busca, para ninguém esquecer.

### Operação: o que vem junto de um banco "de verdade"

O Pinecone lista o que um banco vetorial adiciona ao índice: operações de criar, atualizar e apagar (CRUD), backups, controle de acesso, monitoramento. Ele também explica *sharding* (particionar os dados em nós) e *replicação* (cópias em vários nós) [3].

### As opções

| Opção | Perfil |
|---|---|
| **pgvector** (extensão do Postgres) | Vetores no mesmo banco dos seus dados; você usa SQL e os backups que já tem [2] |
| **Qdrant** | Banco dedicado, open source, com coleções, payload, índices de filtro e buscas híbridas |
| **Pinecone** | Serviço gerenciado: você não opera servidor |
| **Cloudflare Vectorize** | Índice integrado aos Workers da Cloudflare (roadmap) |

Os índices do pgvector têm limites de dimensão menores que os do tipo `vector`; confira o README antes de escolher o modelo de embedding.

## Na prática

### Sem código

Monte um "banco vetorial" de papel numa planilha (Excel ou Google Sheets). Crie as colunas ID, cliente, documento, página e texto, e preencha umas seis linhas de dois clientes diferentes (A e B), cada um com uma política de reembolso própria. As colunas cliente, documento e página fazem o papel de metadados.

Agora faça uma "busca" como o sistema faria: use o filtro da planilha para mostrar só as linhas do cliente A e leia qual é o prazo de reembolso. Depois remova o filtro e repare como as linhas do cliente B aparecem junto. É o vazamento de dados que o filtro por metadado evita.

### Com código

#### 1. Um banco vetorial de verdade, rodando sem servidor (Qdrant em memória)

O cliente Python do Qdrant tem um modo local em memória (`QdrantClient(":memory:")`), que dispensa servidor. O experimento abaixo usa `qdrant-client` 1.20.0 e o modelo multilíngue `paraphrase-multilingual-MiniLM-L12-v2` (384 dimensões, do `sentence-transformers` 6.3.0). O cenário é o de multitenancy: cinco pedaços de dois clientes, A e B, e a mesma pergunta feita com filtro de cada cliente.

```python
# pip install qdrant-client sentence-transformers
from qdrant_client import QdrantClient, models
from sentence_transformers import SentenceTransformer

m = SentenceTransformer("sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2")
c = QdrantClient(":memory:")          # banco em memória, sem servidor

# coleção: vetores de 384 números, comparados por cosseno
c.create_collection("chunks",
    vectors_config=models.VectorParams(size=384, distance=models.Distance.COSINE))

linhas = [(1, "A", "O reembolso do plano anual vai até 7 dias."),
          (2, "A", "Para trocar a senha, abra Configurações."),
          (3, "B", "Reembolso: 30 dias para qualquer plano."),
          (4, "B", "O suporte atende por chat 24 horas."),
          (5, "A", "O link de exportação expira em 48 horas.")]

# upsert: insere (ou atualiza, se o id já existe) pontos com vetor + payload
c.upsert("chunks", points=[
    models.PointStruct(id=i, vector=m.encode(t).tolist(),
                       payload={"cliente": cl, "texto": t})
    for i, cl, t in linhas])

# índice de payload no campo que vamos filtrar (nesse modo local não tem efeito)
c.create_payload_index("chunks", "cliente", models.PayloadSchemaType.KEYWORD)

q = m.encode("Qual o prazo de reembolso?").tolist()
for cliente in ("A", "B"):
    r = c.query_points("chunks", query=q, limit=2,
        query_filter=models.Filter(must=[   # must = AND: todas as condições
            models.FieldCondition(key="cliente",
                                  match=models.MatchValue(value=cliente))]))
    print("cliente", cliente, [(p.id, round(p.score, 3), p.payload["texto"]) for p in r.points])

r = c.query_points("chunks", query=q, limit=2)   # sem filtro
print("sem filtro", [(p.id, p.payload["cliente"]) for p in r.points])
```

Saída:

```
cliente A [(1, 0.63, 'O reembolso do plano anual vai até 7 dias.'), (5, 0.227, 'O link de exportação expira em 48 horas.')]
cliente B [(3, 0.777, 'Reembolso: 30 dias para qualquer plano.'), (4, 0.286, 'O suporte atende por chat 24 horas.')]
sem filtro [(3, 'B'), (1, 'A')]
```

Leia assim: cada cliente recebeu só o próprio prazo (7 dias para A, 30 dias para B). Sem filtro, o pedaço do cliente B apareceu em primeiro lugar numa consulta que poderia ser da empresa A. É exatamente o vazamento de dados do exemplo do início. A biblioteca imprimiu um aviso de que `create_payload_index` não faz efeito no modo local; num servidor Qdrant ele acelera o filtro. A cláusula `must` equivale a um AND; o Qdrant também tem `should` (OR) e `must_not` [7].

#### 2. O mesmo desenho no Postgres com pgvector

A sintaxe segue o README do pgvector [2]. Criamos a tabela, um índice HNSW e um índice comum para o filtro.

> ⚠ Precisa de Postgres com pgvector. Código conferido com a documentação oficial, mas não executado.

```sql
CREATE EXTENSION vector;     -- liga o pgvector no banco

CREATE TABLE chunks (
  id         bigserial PRIMARY KEY,
  cliente_id int  NOT NULL,       -- metadado: de quem é o conteúdo
  doc_id     text NOT NULL,       -- metadado: de qual documento veio
  pagina     int,                 -- metadado: para citar depois
  texto      text NOT NULL,       -- o pedaço original
  embedding  vector(1024)         -- o vetor; 1024 deve ser a dimensão do seu modelo
);

-- índice aproximado HNSW para distância de cosseno
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);

-- índice comum para o filtro que quase toda consulta usa
CREATE INDEX ON chunks (cliente_id);
```

Agora o código Python: `indexar` transforma textos em vetores e grava; `buscar` transforma a pergunta em vetor e traz os 20 pedaços mais próximos do cliente certo. O modelo é o `voyage-4` (dimensão padrão 1024, segundo a documentação da Voyage [9]).

> ⚠ Precisa de chave de API da Voyage e de um Postgres com pgvector. Código conferido com a documentação oficial, mas não executado.

```python
# pip install psycopg[binary] pgvector voyageai
import psycopg, voyageai
from pgvector.psycopg import register_vector

vo = voyageai.Client()                  # lê a chave VOYAGE_API_KEY do ambiente
conn = psycopg.connect("postgresql://localhost/rag", autocommit=True)
register_vector(conn)                   # ensina o driver a enviar vetores

def indexar(cliente_id, doc_id, pagina, textos):
    # "document" avisa ao modelo que são textos a serem guardados
    vetores = vo.embed(textos, model="voyage-4", input_type="document").embeddings
    for t, v in zip(textos, vetores):
        conn.execute(
            "INSERT INTO chunks (cliente_id, doc_id, pagina, texto, embedding) "
            "VALUES (%s, %s, %s, %s, %s)", (cliente_id, doc_id, pagina, t, v))

def buscar(cliente_id, pergunta, k=20):
    # "query" avisa que é uma pergunta
    q = vo.embed([pergunta], model="voyage-4", input_type="query").embeddings[0]
    # <=> é a distância de cosseno; o índice só funciona com ORDER BY ... LIMIT
    return conn.execute(
        "SELECT id, doc_id, pagina, texto FROM chunks "
        "WHERE cliente_id = %s ORDER BY embedding <=> %s LIMIT %s",
        (cliente_id, q, k)).fetchall()
```

Se o filtro por cliente deixar poucos resultados, rode `SET hnsw.iterative_scan = relaxed_order;` na sessão.

## Decisões e trade-offs

- **Comece com pgvector** <mark>se já usa Postgres e tem de poucos milhares a alguns milhões de pedaços</mark>. É uma peça a menos para cuidar, e vetor e metadados ficam no mesmo lugar, com as mesmas transações e backups. O "alguns milhões" é uma regra prática, não um limite documentado: meça.
- **Banco dedicado** entra quando escala, latência ou recursos específicos (vetores esparsos, quantização, fusão de rankings no servidor) justificam operar mais um sistema.
- **Serviço gerenciado** (como o Pinecone) tira a operação das suas costas, em troca de custo e de depender do provedor [3].
- **Espaço em disco:** dá para guardar vetores com menos precisão (o `halfvec` do pgvector, ou a quantização da Voyage) e usar dimensões menores, com economia e possível perda de qualidade [9].
- **Métrica:** use a que o modelo recomenda. Os embeddings da Voyage são normalizados, então produto interno e cosseno dão o mesmo ranking.
- **Botões do HNSW:** há parâmetros de construção e de consulta que trocam recall por velocidade [2].
- **Mantenha o texto original ao lado do vetor.** <mark>Sem ele, você precisa de outro lugar para buscar o texto que vai para o prompt</mark>.

## Erros comuns

- Criar a coluna (ou coleção) com dimensão diferente da do modelo.
- Misturar vetores de modelos diferentes no mesmo índice.
- Esquecer o filtro de cliente em alguma consulta: o experimento acima mostra o vazamento acontecendo.
- Escrever a consulta sem `ORDER BY ... LIMIT` (no pgvector) e achar que o índice está ativo.
- Filtrar demais e receber menos resultados que o `LIMIT`.
- Trocar o modelo de embedding sem reindexar tudo.

## Resumo para fixar

- Um banco vetorial guarda, para cada pedaço: um ID, o vetor e metadados (payload), e acha os vetores mais próximos da pergunta.
- A busca é aproximada: o acordo é entre precisão (recall) e velocidade.
- Filtrar com índice aproximado é traiçoeiro: o filtro pode rodar depois da busca e devolver menos que o `LIMIT`. Use scan iterativo, índice parcial ou particionamento.
- O filtro por cliente (multitenancy) é segurança, não detalhe: um teste mostrou o pedaço do cliente errado em primeiro lugar sem filtro.
- Com Postgres e escala moderada, pgvector costuma bastar; banco dedicado entra com necessidade específica.
- A dimensão e o modelo de embedding precisam ser os mesmos na indexação e na consulta.

## Para ir além

- **Algoritmos e métricas.** Os índices usam algoritmos como PQ, LSH e HNSW [3]; o Qdrant aceita as métricas `Dot`, `Cosine`, `Euclid` e `Manhattan` [5].
- **Scan iterativo no pgvector.** `strict_order` mantém a ordem exata de distância e `relaxed_order` dá melhor recall com ordem levemente fora; o limite é `hnsw.max_scan_tuples` (padrão 20.000). No exemplo do README, `hnsw.ef_search` vale 40 por padrão [2].
- **Índice HNSW no Qdrant.** Para campos com índice de payload, ele cria arestas extras no grafo, para a busca filtrada continuar bem conectada [8].
- **Limites do pgvector (nov/2026).** O tipo `vector` guarda até 16.000 dimensões, mas os índices HNSW e IVFFlat aceitam até 2.000; o `halfvec` indexa até 4.000 e o `bit` até 64.000. Os botões do HNSW são `m` (16) e `ef_construction` (64) na construção, e `ef_search` (40) na consulta [2].
- **Quantização e dimensões na Voyage.** O `output_dtype` aceita `float`, `int8`/`uint8` e `binary`/`ubinary`, reduzindo o armazenamento em 4x e 32x; o `voyage-4` aceita dimensões de 256, 512, 1024 ou 2048 [9].
- **Primeira geração e serverless.** Bancos de primeira geração juntam armazenamento e computação (rápidos, porém caros); os serverless os separam para usar computação só quando preciso [3].

## Como estudar

1. Leia o artigo do Pinecone sobre o que é um banco vetorial e a seção de filtros do README do pgvector [2][3].
2. Rode o código do Qdrant em memória acima. Resultado esperado: a saída idêntica à mostrada, com cada cliente vendo o próprio prazo.
3. Acrescente um terceiro cliente e uma pergunta sem filtro, e veja quem vaza.
4. Opcional: suba um Postgres com pgvector (por exemplo em Docker), indexe 1.000 pedaços e compare o tempo da consulta com e sem o índice HNSW. Depois teste uma consulta com filtro e veja quantos resultados volta com e sem o scan iterativo.

## Vídeos para estudar

- **"What is a Vector Database? Powering Semantic Search & AI Applications"**, canal IBM Technology, cerca de 10 minutos, em inglês. Apresenta o que é um banco vetorial e para que serve. Porta de entrada. https://www.youtube.com/watch?v=gl1r1XV0SLw
- **"Vector Databases simply explained! (Embeddings & Indexes)"**, canal AssemblyAI, cerca de 4 minutos, em inglês. Explica de forma curta embeddings e índices em bancos vetoriais. Para fixar a ideia rápido. https://www.youtube.com/watch?v=dN0lsF2cvm4

## Conecta com

- [Embeddings](../01-fundamentos/08-embeddings.md)
- [Chunking](01-chunking.md)
- [Busca vetorial](05-busca-vetorial.md)
- [Busca híbrida (BM25)](06-busca-hibrida-bm25.md)
- [Reranking](03-reranking.md)
- [Citações](07-citacoes.md)

## Fontes

1. Qdrant. "Qdrant Documentation" (inclui a seção de multitenancy). https://qdrant.tech/documentation/ (roadmap)
2. pgvector. README do projeto. https://github.com/pgvector/pgvector (roadmap)
3. Pinecone. "What is a Vector Database & How Does it Work?". https://www.pinecone.io/learn/vector-database/
4. Qdrant. "Points". https://qdrant.tech/documentation/manage-data/points/
5. Qdrant. "Collections". https://qdrant.tech/documentation/manage-data/collections/
6. Malkov, Yu. A.; Yashunin, D. A. "Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs". https://arxiv.org/abs/1603.09320
7. Qdrant. "Filtering". https://qdrant.tech/documentation/concepts/filtering/
8. Qdrant. "Indexing". https://qdrant.tech/documentation/concepts/indexing/
9. Claude Docs. "Embeddings" (modelos Voyage, input_type, normalização, quantização, dimensões). https://platform.claude.com/docs/en/build-with-claude/embeddings
