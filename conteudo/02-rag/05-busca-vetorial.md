---
titulo: Busca vetorial
etapa: 02 · RAG
ordem: 5
resumo: "Busca vetorial acha textos pelo significado: transforma a pergunta em um vetor e devolve os k trechos mais próximos dele."
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Busca vetorial transforma a pergunta num embedding (uma lista de números que representa o significado) e devolve os k textos cujos embeddings estão mais próximos dele.

Pense num mapa onde cada texto tem um endereço, e textos com assuntos parecidos ficam no mesmo bairro. Sua pergunta também ganha um endereço, e a busca devolve os vizinhos mais próximos. É por isso que "encerrar meu plano" encontra "cancelamento de assinatura": são vizinhos de bairro, mesmo sem nenhuma palavra em comum.

## Por que isso importa

Esta é a parte de busca (retrieval) do RAG. Se ela falha, a IA nunca vê a informação certa, e nenhum prompt conserta isso.

Uma busca comum por palavras não acha "cancelar assinatura" quando o manual diz "encerrar plano". A busca vetorial acha, porque compara significados, não letras.

## Como funciona

### O fluxo

```
indexação:  pedaço de texto -> embedding -> guardado no índice
consulta:   pergunta -> embedding -> k vizinhos mais próximos -> pedaços de texto
```

O mesmo modelo de embedding precisa ser usado nos dois lados, senão os endereços vêm de mapas diferentes. Alguns provedores pedem informar se o texto é pergunta ou documento: a Voyage recomenda sempre passar `input_type` ("query" ou "document") em tarefas de busca.

### Medindo "proximidade"

Existem três medidas comuns:

- **Similaridade de cosseno:** mede o ângulo entre dois vetores. Imagine duas setas: se apontam para o mesmo lado, são parecidas, não importa o tamanho.
- **Produto interno:** multiplica os números dois a dois e soma. É mais barato de calcular.
- **Distância euclidiana (L2):** a distância em linha reta entre dois pontos.

Se os vetores têm comprimento 1 (são "normalizados"), as três dão a mesma ordem de resultados. A documentação da Voyage afirma que os embeddings dela já são normalizados. Para outros modelos, siga a recomendação do provedor.

No pgvector, os operadores são `<->` (L2), `<=>` (distância de cosseno, que é 1 menos a similaridade), `<#>` (produto interno negativo) e `<+>` (L1).

### Busca exata e aproximada

A busca exata compara a pergunta com todos os vetores. É precisa, mas o tempo cresce junto com o tamanho da base. A busca aproximada (ANN) usa uma estrutura de índice para olhar só parte dos vetores, e às vezes perde o vizinho verdadeiro.

A nota dessa troca chama-se **recall**: das k respostas que a busca exata daria, quantas a aproximada também achou. Recall 0,95 significa que 95% foram encontradas.

### HNSW

O HNSW (Hierarchical Navigable Small World), de Malkov e Yashunin, é o índice aproximado mais usado. Imagine um mapa em camadas: no topo, poucos pontos com saltos longos (como voar entre cidades); embaixo, muitos pontos com saltos curtos (como andar pelas ruas). A busca entra por cima, desce camada a camada e refina. Segundo o artigo, isso dá um tempo de busca que cresce de forma aproximadamente logarítmica: dobrar a base custa pouco a mais.

No pgvector, os parâmetros são:

| Parâmetro | Quando atua | Padrão | Efeito |
|---|---|---|---|
| `m` | construção | 16 | Conexões por ponto; mais = melhor recall e índice maior |
| `ef_construction` | construção | 64 | Cuidado ao montar o grafo; mais = construção mais lenta e melhor |
| `ef_search` | consulta | 40 | Quantos candidatos explorar; mais = melhor recall e consulta mais lenta |

Os padrões são os documentados pelo pgvector em nov/2026.

## Na prática

A consulta SQL abaixo busca os 20 trechos mais próximos e mostra a similaridade de cada um (quanto mais perto de 1, mais parecido). O `SET LOCAL` aumenta o recall só nesta transação. O índice só é usado com `ORDER BY` por um operador de distância, em ordem crescente, junto com `LIMIT`.

```sql
BEGIN;
SET LOCAL hnsw.ef_search = 100;   -- explora mais candidatos: melhor recall, um pouco mais lento

SELECT id, doc_id, texto,
       1 - (embedding <=> $1) AS similaridade   -- $1 é o vetor da pergunta
FROM chunks
ORDER BY embedding <=> $1
LIMIT 20;
COMMIT;
```

Para medir se o índice aproximado está acertando, compare com a busca exata (por exemplo, numa cópia da tabela sem índice). A função abaixo devolve um número entre 0 e 1:

```python
def recall_at_k(ids_aproximados: list[int], ids_exatos: list[int]) -> float:
    # quantos dos resultados exatos o índice também encontrou, dividido pelo total
    return len(set(ids_aproximados) & set(ids_exatos)) / len(ids_exatos)
```

Se você usa o Cloudflare Vectorize (consultado a partir de um Worker), os limites publicados em nov/2026 são: até 1536 dimensões por vetor (float32), `topK` de 50 ao pedir valores ou metadados na resposta (100 se não pedir nenhum dos dois), 10 KiB de metadados por vetor e 20 milhões de vetores por índice. Se o seu modelo gera mais dimensões, escolha um modelo menor ou outro banco.

## Decisões e trade-offs

- **Valor de k:** busque mais do que vai usar. Com reranking, k entre 30 e 100 é comum. Sem reranking, a Anthropic reportou melhor resultado com 20 trechos do que com 5 ou 10, no benchmark dela.
- **Recall contra latência:** subir `ef_search` melhora o recall e deixa a consulta mais lenta. Olhe as duas coisas.
- **Filtros:** com índice aproximado, o `WHERE` roda depois da varredura e pode devolver menos que o `LIMIT`. Use índices nas colunas filtradas, índices parciais ou o scan iterativo (`hnsw.iterative_scan`).
- **Dimensão do embedding:** mais dimensões podem capturar mais nuance, mas custam memória e tempo. Modelos como o `voyage-4` permitem escolher entre 256 e 2048.
- **Ponto cego:** a busca vetorial é fraca em nomes próprios, códigos, siglas e números exatos. A solução está em [Busca híbrida (BM25)](06-busca-hibrida-bm25.md).
- **Quando não precisa de ANN:** com poucos milhares de pedaços, a busca exata basta e elimina o risco de perder resultados.

## Erros comuns

- Embedar a pergunta com um modelo e os documentos com outro.
- Esquecer o `input_type` quando o provedor o recomenda.
- Usar um operador diferente do índice (índice `vector_cosine_ops` e consulta com `<->`): o índice não é usado.
- Concluir que "a busca vetorial é ruim" sem medir recall nem olhar os pedaços que voltaram.
- Tratar a similaridade como probabilidade de acerto: a escala depende do modelo.
- Fixar um limiar de similaridade sem calibrar com perguntas reais.
- Trocar o modelo de embedding sem reindexar tudo.

## Como estudar

1. Leia a seção de HNSW do README do pgvector e o resumo do artigo do HNSW.
2. Indexe 5 a 10 mil pedaços, rode 20 perguntas com busca exata e com HNSW, e calcule o recall@20.
3. Varie `ef_search` (40, 100, 200) e anote recall e tempo. Você acabou de ver o trade-off central do ANN.

## Conecta com

- [Embeddings](../01-fundamentos/08-embeddings.md)
- [Vector database](02-vector-database.md)
- [Busca híbrida (BM25)](06-busca-hibrida-bm25.md)
- [Reranking](03-reranking.md)

## Fontes

1. Pinecone. "Pinecone Learn". https://www.pinecone.io/learn/ (roadmap)
2. Cloudflare. "Vectorize". https://developers.cloudflare.com/vectorize/ (roadmap)
3. pgvector. README do projeto. https://github.com/pgvector/pgvector
4. Malkov, Yu. A.; Yashunin, D. A. "Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs". https://arxiv.org/abs/1603.09320
5. Cloudflare. "Vectorize: Limits". https://developers.cloudflare.com/vectorize/platform/limits/
6. Claude Docs. "Embeddings" (input_type, normalização, dimensões). https://platform.claude.com/docs/en/build-with-claude/embeddings
7. Anthropic. "Introducing Contextual Retrieval". https://www.anthropic.com/research/contextual-retrieval
