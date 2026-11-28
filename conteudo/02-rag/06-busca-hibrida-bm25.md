---
titulo: Busca híbrida (BM25)
etapa: 02 · RAG
ordem: 6
resumo: Busca híbrida combina a busca por palavras exatas (BM25) com a busca por significado (vetorial), cobrindo o ponto cego de cada uma.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Busca híbrida roda duas buscas ao mesmo tempo, uma por palavras exatas (BM25) e outra por significado (vetorial), e funde os dois rankings numa lista só.

Pense em dois assistentes de biblioteca. Um é ótimo em achar o livro quando você diz o título ou o código exato, mas não entende sinônimos. O outro entende o que você quer dizer, mas se atrapalha com nomes e códigos. Perguntar aos dois e juntar as respostas funciona melhor que escolher um.

## Por que isso importa

A busca vetorial entende que "encerrar plano" e "cancelar assinatura" são a mesma coisa. Mas ela tende a tropeçar em:

- códigos e identificadores ("erro E-4021", "SKU 88-ABX");
- siglas e nomes próprios ("CLT", "LGPD");
- números e termos raros.

Nesses casos, o embedding (a lista de números que representa o significado) fica "genérico" e não distingue "E-4021" de "E-4022". Já a busca por palavras acerta exatamente esses casos. Em compensação, ela erra quando a pergunta usa palavras diferentes das do documento.

A Elastic resume assim: busca léxica (por palavras) é rápida, transparente e boa com filtros, mas perde textos escritos com outras palavras; busca semântica lida bem com perguntas vagas ou longas, mas pode trazer ruído quando o contexto é ambíguo. Cada uma cobre o ponto fraco da outra.

## Como funciona

### BM25 em termos simples

BM25 é uma fórmula clássica de ranqueamento por palavras. A intuição tem três ideias:

1. **Palavra rara vale mais.** "reembolso" diz mais sobre um texto que "de".
2. **Repetir ajuda, mas com limite.** Citar o termo cinco vezes pesa mais que uma, mas não cinco vezes mais.
3. **Texto curto e focado ganha de texto longo.** O mesmo termo num parágrafo curto é mais significativo que num capítulo enorme.

O resultado é uma nota por documento. Para funcionar, o texto passa por uma análise que separa palavras e reduz variações (por exemplo, "bancos" e "banco" viram a mesma raiz).

### O problema de juntar as duas listas

A nota do BM25 não tem limite superior; a similaridade vetorial fica numa faixa fixa. Somar as duas diretamente é como somar metros e quilos. A Elastic descreve duas saídas:

- **Reciprocal Rank Fusion (RRF):** ignora as notas e usa só a posição de cada documento em cada lista. Um documento no topo de qualquer lista pontua bem, e quem aparece nas duas listas ganha pontos das duas. Quase não precisa de ajuste e não exige dados rotulados, por isso é um bom padrão.
- **Combinação linear:** normaliza as notas e soma com pesos. Permite controle fino, mas exige experimentação e é sensível aos dados.

A recomendação da Elastic: comece com RRF e só migre para combinação linear se precisar de controle fino e puder ajustar.

### A conta do RRF

Segundo a documentação do Qdrant, o RRF soma, para cada lista, `1 / (k + posição)`. Exemplo com k = 60 (um valor usado em exemplos de documentação; no Qdrant o padrão é outro, e você pode configurar): um documento em 1º lugar numa lista e 3º na outra recebe `1/61 + 1/63`. Um documento em 1º numa lista e ausente na outra recebe só `1/61`. Quem aparece bem nas duas passa à frente.

```
BM25:      A  B  C  D        vetorial:  C  A  E  B
RRF:       A e C sobem (aparecem bem nas duas); D e E ficam atrás
```

### Onde fazer a fusão

- No próprio banco: o Qdrant tem consultas com `prefetch` (sub-buscas) e fusão RRF (ou DBSF) no servidor, combinando vetores densos e esparsos.
- No Postgres: o texto completo (full-text search) usa `tsvector` e `tsquery`, com índice GIN. Atenção: o `ts_rank` do Postgres é uma função de ranqueamento simples (considera frequência dos termos e, no `ts_rank_cd`, a proximidade entre eles) e, segundo a documentação, não usa informação global do conjunto de textos [7]; por isso não é o BM25 clássico. Se você precisa de BM25, procure uma extensão: o ParadeDB, por exemplo, anuncia BM25 por meio da extensão `pg_search` [8]. Confira licença, versão e disponibilidade no seu provedor antes de adotar.
- Na sua aplicação: roda as duas buscas e funde em código.

## Na prática

O exemplo usa só Postgres (sem extensão de BM25): texto completo em português com `ts_rank_cd` mais vetores do pgvector, fundidos por RRF numa única consulta SQL. Você receberá os 10 melhores pedaços, ordenados pela pontuação RRF. O `$1` é a pergunta em texto e `$2` o vetor da pergunta.

```sql
-- coluna de texto pesquisável, mantida automaticamente, e índice GIN
ALTER TABLE chunks ADD COLUMN tsv tsvector
  GENERATED ALWAYS AS (to_tsvector('portuguese', texto)) STORED;
CREATE INDEX ON chunks USING GIN (tsv);

WITH lexical AS (   -- busca por palavras: top 50
  SELECT id, ROW_NUMBER() OVER (ORDER BY ts_rank_cd(tsv, q) DESC) AS pos
  FROM chunks, websearch_to_tsquery('portuguese', $1) AS q
  WHERE tsv @@ q
  ORDER BY ts_rank_cd(tsv, q) DESC
  LIMIT 50
),
vetorial AS (       -- busca por significado: top 50
  SELECT id, ROW_NUMBER() OVER (ORDER BY embedding <=> $2) AS pos
  FROM chunks
  ORDER BY embedding <=> $2
  LIMIT 50
)
SELECT c.id, c.texto,
       COALESCE(1.0 / (60 + l.pos), 0) + COALESCE(1.0 / (60 + v.pos), 0) AS rrf
FROM chunks c
LEFT JOIN lexical  l ON l.id = c.id
LEFT JOIN vetorial v ON v.id = c.id
WHERE l.id IS NOT NULL OR v.id IS NOT NULL
ORDER BY rrf DESC
LIMIT 10;
```

Notas sobre o SQL: `websearch_to_tsquery` aceita texto de caixa de busca (aspas para frases, `-` para excluir) sem dar erro de sintaxe; a configuração `'portuguese'` aplica a raiz das palavras e remove palavras comuns; e o mesmo `'portuguese'` precisa ser usado na indexação e na consulta. Se você usar o Qdrant, a mesma ideia vira um `query_points` com dois `Prefetch` (um esparso, um denso) e `query=models.RrfQuery(rrf=models.Rrf())`.

## Decisões e trade-offs

- **Quando usar:** quando seus textos têm nomes, códigos, siglas e números que as pessoas pesquisam. Documentação técnica, jurídica, suporte, catálogos.
- **Quando pode dispensar:** base pequena com linguagem natural uniforme, em que a busca vetorial já acerta nos testes.
- **RRF contra pesos:** RRF primeiro. Pesos só com golden set (conjunto de perguntas de teste) para ajustar.
- **Quantos candidatos por lista:** 20 a 100 de cada é comum, seguidos de reranking para reduzir a poucos.
- **Idioma:** a análise do texto (raízes, palavras comuns) é por idioma. Use `portuguese` no Postgres.
- **Contextual BM25:** o benchmark da Anthropic reporta que adicionar BM25 contextual aos embeddings contextuais reduziu a falha de 3,7% para 2,9% nos 20 melhores (valores do experimento deles).

## Erros comuns

- Somar notas de BM25 e vetorial sem normalizar.
- Usar a configuração de idioma errada (`english` num texto em português) e perder o stemming.
- Esquecer o índice GIN e deixar a busca lexical lenta.
- Passar a pergunta crua para `to_tsquery`, que pode dar erro de sintaxe; prefira `websearch_to_tsquery`.
- Achar que `ts_rank` é BM25.
- Não medir: híbrida não é sempre melhor. Compare recall@k com e sem.

## Como estudar

1. Leia o artigo "What is hybrid search" da Elastic e a seção de full-text search do manual do PostgreSQL.
2. Escolha 10 perguntas com códigos ou siglas no seu conteúdo.
3. Rode a busca só vetorial, só lexical e híbrida. Anote em quantas o trecho certo ficou no top 5 para cada método.

## Conecta com

- [Busca vetorial](05-busca-vetorial.md)
- [Reranking](03-reranking.md)
- [Vector database](02-vector-database.md)
- [Chunking](01-chunking.md)

## Fontes

1. Elastic. "What is hybrid search?". https://www.elastic.co/what-is/hybrid-search (roadmap)
2. PostgreSQL. "Full Text Search". https://www.postgresql.org/docs/current/textsearch.html (roadmap)
3. Qdrant. "Hybrid Queries". https://qdrant.tech/documentation/concepts/hybrid-queries/
4. Anthropic. "Introducing Contextual Retrieval". https://www.anthropic.com/research/contextual-retrieval
5. pgvector. README do projeto. https://github.com/pgvector/pgvector
6. Pinecone. "What is Retrieval Augmented Generation (RAG)?". https://www.pinecone.io/learn/retrieval-augmented-generation/
7. PostgreSQL. "Controlling Text Search" (ranking e `websearch_to_tsquery`). https://www.postgresql.org/docs/current/textsearch-controls.html
8. ParadeDB. Repositório do projeto (extensão `pg_search`). https://github.com/paradedb/paradedb
