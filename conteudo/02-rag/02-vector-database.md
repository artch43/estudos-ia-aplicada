---
titulo: Vector database
etapa: 02 · RAG
ordem: 2
resumo: Um vector database é o arquivo onde ficam os vetores dos seus textos, com etiquetas para filtrar, e que acha rápido os mais parecidos com a pergunta.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Um vector database (banco de dados vetorial) guarda os embeddings dos seus textos junto de informações extras e consegue achar rapidamente os mais parecidos com uma pergunta.

Pense numa biblioteca enorme em que os livros não estão em ordem alfabética, mas agrupados por assunto: livros parecidos ficam na mesma estante. Um bibliotecário muito rápido leva você até a estante certa em segundos. O banco vetorial é essa biblioteca, e as etiquetas nos livros (autor, ano, seção) são os metadados.

## Por que isso importa

Lembre: um embedding é uma lista de números que funciona como o "endereço" de um texto num mapa de significados. Depois do chunking, você tem milhares ou milhões desses endereços.

Comparar a pergunta com todos, um por um, funciona para mil pedaços, mas fica lento demais com dez milhões. Além disso, você precisa guardar de onde cada vetor veio (arquivo, página, texto original) e restringir a busca: "só documentos do cliente X", "só de 2026".

Exemplo sério: um sistema atende várias empresas e indexa o manual de cada uma. A busca da empresa A nunca pode devolver um trecho da empresa B. Isso é filtro por metadado, e errar aqui vaza dados entre clientes.

## Como funciona

Segundo o Pinecone, um banco vetorial junta duas coisas: o que um banco comum faz (criar, atualizar, apagar, fazer backup) e uma forma especial de indexar vetores. As partes principais:

- **Índice:** a estrutura que acelera a busca (a "organização por estantes").
- **Consulta:** compara o vetor da pergunta com os do índice por uma medida de proximidade (cosseno, produto interno ou distância euclidiana; veja [Busca vetorial](05-busca-vetorial.md)).
- **Metadados:** campos extras de cada vetor, com seu próprio índice.
- **Operação:** replicação, controle de acesso, monitoramento.

### Busca aproximada

Comparar com todos é exato, mas lento. Por isso os bancos fazem busca aproximada (ANN, approximate nearest neighbor): em vez de olhar cada livro, olham só as estantes mais promissoras. Ganham muita velocidade e aceitam errar de vez em quando.

Entre as técnicas citadas pelo Pinecone está o HNSW, que constrói um grafo em camadas (como um mapa com vista de satélite, de cidade e de rua) e navega de cima para baixo. É o mais usado hoje. O artigo original é de Malkov e Yashunin.

### Filtrar antes ou depois?

O Pinecone descreve duas formas. No pré-filtro, você filtra e depois busca (pode perder bons resultados). No pós-filtro, busca e depois filtra (gera retrabalho).

O pgvector é explícito sobre o próprio comportamento: com índice aproximado, o filtro `WHERE` é aplicado depois da varredura. Com a configuração padrão (`hnsw.ef_search` = 40) e um filtro que aceita só 10% das linhas, você recebe em média cerca de 4 resultados, não 40. A solução é o scan iterativo (`hnsw.iterative_scan`), que continua procurando até completar.

### As opções

| Opção | Perfil |
|---|---|
| **pgvector** (extensão do Postgres) | Vetores no mesmo banco dos seus dados; você usa SQL e os backups que já tem |
| **Qdrant** | Banco dedicado, open source, com filtros e buscas híbridas |
| **Pinecone** | Serviço gerenciado (você não opera servidor) |
| **Cloudflare Vectorize** | Índice integrado aos Workers da Cloudflare |

## Na prática

Primeiro, criamos a tabela no Postgres com pgvector. O vetor mora ao lado do texto e dos metadados. Depois criamos um índice HNSW e um índice comum para o filtro.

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

Agora o código Python: `indexar` transforma textos em vetores e grava; `buscar` transforma a pergunta em vetor e traz os 20 pedaços mais próximos do cliente certo. O modelo é o `voyage-4` (dimensão padrão 1024, segundo a documentação da Voyage). Você verá uma lista de linhas com id, documento, página e texto.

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

- **Comece com pgvector** se já usa Postgres e tem de poucos milhares a alguns milhões de pedaços. É uma peça a menos para cuidar, e vetor e metadados ficam consistentes.
- **Banco dedicado** entra quando escala, latência ou recursos específicos (vetores esparsos, quantização, fusão de rankings no servidor) justificam operar mais um sistema.
- **Espaço em disco:** o pgvector tem `halfvec` (meia precisão), que indexa até 4.000 dimensões. A Voyage documenta quantização e dimensões menores (256, 512, 1024 ou 2048 no `voyage-4`), com economia e possível perda de qualidade.
- **Métrica:** use a que o modelo recomenda. Os embeddings da Voyage são normalizados, então produto interno e cosseno dão o mesmo ranking.
- **Botões do HNSW:** `m` (padrão 16) e `ef_construction` (64) valem na construção; `ef_search` (40) vale na consulta e troca recall por velocidade.

## Erros comuns

- Criar a coluna com dimensão diferente da do modelo.
- Misturar vetores de modelos diferentes no mesmo índice.
- Esquecer o filtro de cliente em alguma consulta.
- Escrever a consulta sem `ORDER BY ... LIMIT` e achar que o índice está ativo.
- Filtrar demais e receber menos resultados que o `LIMIT`.
- Guardar só o vetor, sem o texto e a posição na fonte.
- Contratar banco dedicado "por escala" antes de ter escala.

## Como estudar

1. Leia a parte de HNSW, filtros e operadores no README do pgvector.
2. Suba um Postgres local com pgvector e indexe 1.000 pedaços de algum conteúdo seu.
3. Compare o tempo da consulta com e sem o índice HNSW. Depois teste uma consulta com filtro e veja quantos resultados volta com e sem o scan iterativo.

## Conecta com

- [Embeddings](../01-fundamentos/08-embeddings.md)
- [Chunking](01-chunking.md)
- [Busca vetorial](05-busca-vetorial.md)
- [Busca híbrida (BM25)](06-busca-hibrida-bm25.md)

## Fontes

1. Qdrant. "Qdrant Documentation". https://qdrant.tech/documentation/ (roadmap)
2. pgvector. README do projeto. https://github.com/pgvector/pgvector (roadmap)
3. Pinecone. "What is a Vector Database & How Does it Work?". https://www.pinecone.io/learn/vector-database/
4. Malkov, Yu. A.; Yashunin, D. A. "Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs". https://arxiv.org/abs/1603.09320
5. Claude Docs. "Embeddings" (modelos Voyage, input_type, quantização). https://platform.claude.com/docs/en/build-with-claude/embeddings
