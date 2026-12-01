---
titulo: Busca vetorial
etapa: 02 · RAG
ordem: 5
resumo: "Busca vetorial acha textos pelo significado: transforma a pergunta em um vetor e devolve os k trechos mais próximos dele."
tempo_leitura: 12 min
atualizado_em: 2026-11-29
video: videos/02-rag/busca-vetorial.mp4
---

## Em um parágrafo

Busca vetorial transforma a pergunta num embedding (uma lista de números que representa o significado) e <mark>devolve os k textos cujos embeddings estão mais próximos dele</mark>. Pense num mapa onde cada texto tem um endereço, e textos com assuntos parecidos ficam no mesmo bairro. Sua pergunta também ganha um endereço, e a busca devolve os vizinhos mais próximos. É por isso que "encerrar meu plano" encontra "cancelamento de assinatura": são vizinhos de bairro, mesmo sem nenhuma palavra em comum.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa da busca vetorial: a pergunta vira vetor com o mesmo modelo dos documentos; o índice HNSW devolve os k vizinhos mais próximos por significado; o ef_search troca recall por velocidade; termos exatos pedem BM25."><defs><marker id="seta-busca-vetorial" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pergunta</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">texto</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-busca-vetorial)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Embedding</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">mesmo modelo</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-busca-vetorial)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">o dos documentos</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Índice HNSW</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">aproximado</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-busca-vetorial)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">k vizinhos</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">por significado</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-busca-vetorial)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">falha em siglas</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">e códigos</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Trechos</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">ao modelo</text></svg></figure>

## Por que isso importa

Esta é a parte de busca (retrieval) do RAG, a técnica de buscar trechos relevantes e entregá-los ao modelo junto com a pergunta. <mark>Se a busca falha, a IA nunca vê a informação certa</mark>, e nenhum prompt conserta isso.

Uma busca comum por palavras não acha "cancelar assinatura" quando o manual diz "encerrar plano". <mark>A busca vetorial acha, porque compara significados, não letras</mark>. O preço: para ser rápida com milhões de textos, ela costuma aceitar errar de vez em quando. Entender esse acordo é o centro deste tópico.

## Como funciona

### O fluxo, passo a passo

Há duas fases. Na **indexação** (feita antes, uma vez):

1. Você divide os documentos em pedaços (chunks).
2. Um modelo de embedding transforma cada pedaço em um vetor.
3. Os vetores são guardados num índice, junto com o texto original.

Na **consulta** (a cada pergunta):

1. O mesmo modelo transforma a pergunta em um vetor.
2. O índice devolve os k vetores mais próximos do vetor da pergunta.
3. Os pedaços de texto correspondentes seguem para o modelo de linguagem.

<mark>O mesmo modelo de embedding precisa ser usado nos dois lados</mark>, senão os endereços vêm de mapas diferentes. Alguns provedores pedem informar se o texto é pergunta ou documento: a documentação da Voyage manda sempre passar `input_type` ("query" ou "document") em tarefas de busca e não omiti-lo, porque o modelo prefixa um prompt diferente em cada caso [6].

### Um exemplo trabalhado, em um mapa de 2 dimensões

Embeddings reais têm centenas ou milhares de números. Vamos usar só dois, com coordenadas inventadas (não vêm de modelo algum):

| Texto | Coordenadas |
|---|---|
| cancelamento de assinatura | (0,95; 0,30) |
| como encerrar o plano | (0,90; 0,40) |
| reembolso do pagamento | (0,70; 0,70) |
| trocar a senha | (0,10; 0,95) |
| receita de bolo | (-0,80; -0,50) |

A pergunta "quero cancelar meu plano" cai em (0,92; 0,35), bem ao lado dos dois primeiros textos. Os três vizinhos mais próximos são, nesta ordem, "como encerrar o plano", "cancelamento de assinatura" e "reembolso do pagamento". A receita de bolo fica do outro lado do mapa.

O desenho abaixo mostra a mesma ideia com mais exemplos, agrupados por assunto:

![Diagrama: um mapa 2D com frases como pontos, agrupadas em três assuntos (assinatura, culinária, conta e acesso). A pergunta "quero cancelar" fica no grupo de assinatura, e um círculo tracejado destaca os 3 vizinhos mais próximos: "cancelar minha assinatura", "encerrar plano" e "como desisto do serviço?". "Encerrar plano" foi encontrado sem ter a palavra "cancelar".](./img/embeddings-mapa-e-busca.png)

### Medindo "proximidade"

Existem três medidas comuns:

- **Similaridade de cosseno:** mede o ângulo entre dois vetores. Imagine duas setas: se apontam para o mesmo lado, são parecidas, não importa o tamanho.
- **Produto interno:** multiplica os números dois a dois e soma. É mais barato de calcular.
- **Distância euclidiana (L2):** a distância em linha reta entre dois pontos.

Veja as três medidas no mapa de brinquedo acima, calculadas com `numpy` (valores arredondados):

```
cosseno : cancelamento 0.998 | encerrar 0.999 | reembolso 0.912 | senha 0.451 | bolo -0.981
prod. interno: cancelamento 0.979 | encerrar 0.968 | reembolso 0.889 | senha 0.424 | bolo -0.911
L2 (distância, menor é melhor): 0.058 | 0.054 | 0.413 | 1.016 | 1.919
```

Repare que, sem normalizar, o produto interno colocou "cancelamento" na frente de "encerrar", enquanto o cosseno e o L2 colocaram "encerrar" na frente. As medidas só concordam em tudo quando os vetores têm comprimento 1 (são **normalizados**). Depois de normalizar, as três geraram exatamente a mesma ordem neste exemplo. Com outro par de vetores sem normalizar, o produto interno e o cosseno escolheram vizinhos diferentes: o produto interno favorece vetores compridos.

A documentação da Voyage afirma que os embeddings dela já são normalizados, e por isso cosseno e produto interno são equivalentes (o segundo é mais rápido), e cosseno e L2 dão rankings idênticos. Para outros modelos, siga a recomendação do provedor. O Faiss traz a mesma dica: o índice de produto interno serve para cosseno se você normalizar os vetores antes [4][6].

### Busca exata e aproximada

A busca exata compara a pergunta com todos os vetores. <mark>É precisa, mas o tempo cresce junto com o tamanho da base</mark>. Bancos como o pgvector fazem isso por padrão, com recall perfeito [3].

A busca aproximada (ANN, approximate nearest neighbors) usa uma estrutura de índice para olhar só parte dos vetores, e às vezes perde o vizinho verdadeiro. No pgvector, criar um índice aproximado muda os resultados das consultas, ao contrário de um índice comum.

A nota dessa troca chama-se **recall**: <mark>das k respostas que a busca exata daria, quantas a aproximada também achou</mark>. Recall 0,95 significa que 95% foram encontradas.

### HNSW, passo a passo

O HNSW (Hierarchical Navigable Small World), de Malkov e Yashunin, é o índice aproximado mais usado. É um grafo (pontos ligados por arestas) em camadas, e o artigo mostra que a busca escala de forma logarítmica: dobrar a base custa pouco a mais [5]. A inspiração vem das *skip lists*, listas ligadas em andares: o andar de cima tem poucos nós e saltos longos, e os de baixo têm mais nós e saltos curtos.

É como chegar a um endereço: primeiro o avião entre cidades (poucos pontos, saltos longos), depois o ônibus pelo bairro e, por fim, a pé pela rua. A busca funciona assim:

1. **Entrar pelo topo.** A busca começa no ponto de entrada, que fica na camada mais alta.
2. **Descer a ladeira.** Em cada camada, ela pula para o vizinho mais próximo da pergunta, repetidamente, até nenhum vizinho estar mais perto. Esse é o ponto de parada da camada.
3. **Descer uma camada.** Ela repete a caminhada a partir do mesmo ponto na camada de baixo, que tem mais pontos e saltos mais curtos.
4. **Terminar na camada 0.** A camada 0 tem todos os vetores. Ali, a busca mantém uma lista de candidatos (de tamanho `ef_search`) e devolve os k melhores.

Como as camadas são montadas? Ao inserir um vetor, sorteia-se até que camada ele sobe, com probabilidade que decai exponencialmente: quase todos ficam só na camada 0, poucos sobem. Veja uma execução do Faiss com 100.000 vetores aleatórios em 128 dimensões (M = 16), contando os pontos por camada:

```
camada 0: 100000 pontos | camada 1: 6374 | camada 2: 371 | camada 3: 20 | camada 4: 1
```

Cada camada tem cerca de 1/16 dos pontos da anterior,, e no topo sobra um único ponto de entrada.

![Cinco camadas empilhadas do índice HNSW, com os pontos de uma execução real de 100.000 vetores: camada 4 com 1 ponto (a entrada), camada 3 com 20, camada 2 com 371, camada 1 com 6374 e camada 0 com todos os 100000. Um caminho dourado em zigue-zague desce do ponto de entrada no topo, com saltos longos nas camadas altas e curtos na de baixo, até o vizinho mais próximo da pergunta na camada 0. Desenho ilustrativo: mostra poucos pontos por camada.](./img/hnsw-camadas.png)

### Os botões do HNSW

| Parâmetro | Quando atua | Padrão no pgvector | Efeito |
|---|---|---|---|
| `m` | construção | 16 | Conexões por ponto; mais = melhor recall, índice maior |
| `ef_construction` | construção | 64 | Candidatos considerados ao montar o grafo; mais = melhor grafo, construção mais lenta |
| `hnsw.ef_search` | consulta | 40 | Candidatos explorados na busca; mais = melhor recall, consulta mais lenta |

Padrões do pgvector em nov/2026 [3]. Outras ferramentas usam os seus, com nomes parecidos.

## Na prática

### Sem código

Faça a busca vetorial no papel. Desenhe um plano com eixos de -1 a 1 e marque os cinco pontos da tabela do exemplo (cancelamento de assinatura, como encerrar o plano, reembolso, trocar a senha, receita de bolo). Marque também a pergunta "quero cancelar meu plano" em (0,92; 0,35). Com uma régua, meça a distância da pergunta até cada ponto e ordene.

Depois compare com a busca por palavras: num documento com os cinco textos, use Ctrl+F (ou Cmd+F) para procurar "cancelar". Veja quais textos ela acha e quais a busca por significado acharia.

### Com código

#### 1. Rode a busca exata em poucas linhas

O código abaixo faz o que o exemplo do mapa fez, mas com `numpy` e vetores quaisquer (suas colunas `M` e a pergunta `q`). Você vai ver os índices dos k vizinhos mais próximos.

```python
import numpy as np

def top_k(M: np.ndarray, q: np.ndarray, k: int = 3):
    # normaliza: depois disso, produto interno = cosseno
    M = M / np.linalg.norm(M, axis=1, keepdims=True)
    q = q / np.linalg.norm(q)
    sim = M @ q                      # similaridade da pergunta com todos os textos
    return np.argsort(-sim)[:k]      # índices dos k maiores valores

# top_k(embeddings_dos_chunks, embedding_da_pergunta)  -> array([4, 17, 2])
```

#### 2. Compare exata e aproximada e meça o recall

O experimento abaixo usa `faiss-cpu` 1.16.0: 100.000 vetores de 128 dimensões, agrupados em 200 nuvens (isso se parece mais com embeddings reais que ruído puro) e 200 perguntas. O código monta o índice exato como "gabarito", depois o HNSW, e mede o recall@10 para vários valores de `efSearch`:

```python
import faiss, numpy as np
d, k = 128, 10
flat = faiss.IndexFlatL2(d); flat.add(xb)          # busca exata (gabarito)
_, gt = flat.search(xq, k)

h = faiss.IndexHNSWFlat(d, 16)                      # M = 16
h.hnsw.efConstruction = 64
h.add(xb)
for ef in (10, 20, 40, 100, 200, 400):
    h.hnsw.efSearch = ef
    _, I = h.search(xq, k)
    recall = np.mean([len(set(I[i]) & set(gt[i])) / k for i in range(len(xq))])
    print(ef, round(recall, 3))
```

Saída (tempos por consulta variam de máquina para máquina):

```
exata (Flat): 0.26 ms/consulta, 100000 vetores, d=128
  efSearch= 10: recall@10=0.660  0.010 ms/consulta
  efSearch= 20: recall@10=0.846  0.004 ms/consulta
  efSearch= 40: recall@10=0.955  0.005 ms/consulta
  efSearch=100: recall@10=0.990  0.008 ms/consulta
  efSearch=200: recall@10=0.998  0.013 ms/consulta
  efSearch=400: recall@10=0.999  0.025 ms/consulta
```

Leia assim: com `efSearch` baixo, a busca é muito rápida e erra um terço dos vizinhos; com 100, quase não erra e continua mais rápida que a exata; depois de 200 o ganho de recall é mínimo, mas o tempo continua subindo. É o trade-off central do ANN. O Pinecone mostra a mesma curva no conjunto Sift1M: recall perto de 80% com cerca de 1 ms e perto de 100% com cerca de 50 ms [2]. Os valores dependem dos dados e da máquina, então meça nos seus.

Repare que, com 100 mil vetores, a busca exata já levou só 0,26 ms por consulta (o Faiss é muito otimizado). A vantagem do HNSW cresce com a base: ele importa mais com milhões de vetores.

#### 3. A mesma ideia no Postgres (pgvector)

A consulta SQL abaixo busca os 20 trechos mais próximos e mostra a similaridade de cada um (quanto mais perto de 1, mais parecido). O `SET LOCAL` aumenta o recall só nesta transação. O índice só é usado com `ORDER BY` por um operador de distância, em ordem crescente, junto com `LIMIT`.

```sql
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);  -- uma vez

BEGIN;
SET LOCAL hnsw.ef_search = 100;   -- explora mais candidatos: melhor recall, um pouco mais lento

SELECT id, doc_id, texto,
       1 - (embedding <=> $1) AS similaridade   -- $1 é o vetor da pergunta
FROM chunks
ORDER BY embedding <=> $1
LIMIT 20;
COMMIT;
```

Para medir se o índice acerta no seu banco, o README sugere comparar com a busca exata, desligando o índice só dentro de uma transação com `SET LOCAL enable_indexscan = off;` [3]. A função abaixo calcula o recall entre os dois resultados (um número de 0 a 1):

```python
def recall_at_k(ids_aproximados: list[int], ids_exatos: list[int]) -> float:
    # quantos dos resultados exatos o índice também encontrou, dividido pelo total
    return len(set(ids_aproximados) & set(ids_exatos)) / len(ids_exatos)
```

Se você usa o Cloudflare Vectorize (consultado a partir de um Worker), confira os limites publicados de dimensões e de metadados por vetor [8]. Se o seu modelo gera mais dimensões, escolha um modelo menor ou outro banco.

## Decisões e trade-offs

- **Valor de k:** busque mais do que vai usar. No estudo da Anthropic sobre Contextual Retrieval, passar 20 trechos ao modelo funcionou melhor que 10 ou 5, e a configuração com reranking buscou 150 candidatos e ficou com os 20 melhores [9]. São números de um benchmark específico: teste nos seus dados.
- **Recall contra latência:** subir `ef_search` melhora o recall e deixa a consulta mais lenta (veja a tabela acima). Olhe as duas coisas.
- **Filtros:** com índice aproximado, o `WHERE` roda depois da varredura do índice. Por isso podem voltar menos resultados que o `LIMIT`. Opções: índice comum na coluna filtrada, índice parcial, particionamento, ou o scan iterativo [3].
- **Dimensão do embedding:** mais dimensões podem capturar mais nuance, mas custam memória e tempo. Confira os limites do seu banco.
- **Ponto cego:** <mark>a busca vetorial é fraca em nomes próprios, códigos, siglas e números exatos</mark>. A solução está em [Busca híbrida (BM25)](06-busca-hibrida-bm25.md).
- **Quando não precisa de ANN:** com poucos milhares de pedaços, a busca exata basta e elimina o risco de perder resultados.
- **IVFFlat como alternativa:** em vez de um grafo, divide o espaço em listas e consulta só algumas.

## Erros comuns

- Embedar a pergunta com um modelo e os documentos com outro.
- Esquecer o `input_type` quando o provedor o recomenda.
- Usar um operador diferente do índice (índice `vector_cosine_ops` e consulta com `<->`): o índice não é usado.
- Concluir que "a busca vetorial é ruim" sem medir recall nem olhar os pedaços que voltaram.
- Tratar a similaridade como probabilidade de acerto, ou fixar um limiar sem calibrar: a escala depende do modelo.
- Trocar o modelo de embedding sem reindexar tudo.

## Resumo para fixar

- Busca vetorial = pergunta vira vetor, e o índice devolve os k vizinhos mais próximos, por significado e não por palavras.
- Use o mesmo modelo de embedding na indexação e na consulta (e passe `input_type` quando o provedor pedir).
- Com vetores normalizados, cosseno, produto interno e L2 dão a mesma ordem; sem normalizar, podem divergir.
- Busca exata é precisa e lenta em bases grandes; busca aproximada (HNSW) é rápida, mas pode perder vizinhos. A nota dessa troca é o recall.
- No HNSW, `m` e `ef_construction` definem o índice, e `ef_search` define o recall e a velocidade de cada consulta. Meça seu recall contra a busca exata.
- Busca vetorial sozinha falha em termos exatos (siglas, códigos, nomes): combine com BM25.

## Para ir além

- **Operadores do pgvector.** `<->` (L2), `<=>` (distância de cosseno, que é 1 menos a similaridade), `<#>` (produto interno negativo) e `<+>` (L1) [3].
- **Faiss.** O `IndexFlatL2` é a busca exata: guarda os vetores num array e varre todos. O `IndexIVFFlat` precisa de treinamento prévio para criar as listas [4]. Os botões do HNSW se chamam `M`, `efConstruction` e `efSearch`, e `M` é o principal responsável pelo uso de memória [2][4].
- **Outras ferramentas.** O Qdrant documenta `m` = 16 e `ef_construct` = 100 [7]; o artigo da Pinecone mostra a distribuição de camadas num conjunto de 1 milhão de vetores [2].
- **Filtros.** No exemplo do README do pgvector, com `ef_search` = 40 e um filtro que casa com 10% das linhas, voltam cerca de 4 resultados em média; o scan iterativo (`hnsw.iterative_scan` com `strict_order` ou `relaxed_order`) existe desde a versão 0.8.0 [3]. O Qdrant cria arestas extras no grafo para campos indexados, desde que o índice exista antes da ingestão [7].
- **Dimensões e limites.** O `voyage-4` permite 256, 512, 1024 (padrão) ou 2048 dimensões [6]; o pgvector indexa `vector` até 2.000 e `halfvec` até 4.000 [3]. O Vectorize aceita até 1536 dimensões, `topK` de 50 ao pedir valores ou metadados (100 se não pedir), 10 KiB de metadados por vetor e 20 milhões de vetores por índice [8].
- **IVFFlat.** No pgvector, o número de listas consultadas é `probes`, com padrão 1 [3].

## Como estudar

1. Leia a seção de HNSW do README do pgvector e o artigo da Pinecone sobre HNSW (o Pinecone Learn tem muito mais material do tema); depois dê uma olhada no resumo do artigo original [1][2][3][5].
2. Assista ao vídeo curto sobre HNSW da seção abaixo.
3. Exercício: indexe 5 a 10 mil pedaços (ou use vetores aleatórios com o código acima), rode 20 perguntas com busca exata e com HNSW e calcule o recall@20.
4. Varie `ef_search` (40, 100, 200) e anote recall e tempo. Resultado esperado: o recall sobe e o tempo também, com ganhos cada vez menores. Você acabou de ver o trade-off central do ANN.

## Vídeos para estudar

- **"Embeddings e Vector Search para IA Generativa - O que são, como gerar e usar"**, canal Samuel Matioli, cerca de 12 minutos, em português. Apresenta embeddings e busca vetorial no contexto de IA generativa. Porta de entrada em português. https://www.youtube.com/watch?v=fvRyziDmvoA
- **"Vector Database Search - Hierarchical Navigable Small Worlds (HNSW) Explained"**, canal DataMListic, cerca de 8 minutos, em inglês. Explica o HNSW, com a ideia de camadas e navegação por vizinhos. Para fixar o mecanismo. https://www.youtube.com/watch?v=77QH0Y2PYKg
- **"HNSW for Vector Search Explained and Implemented with Faiss (Python)"**, canal James Briggs, cerca de 35 minutos, em inglês. Explica e implementa HNSW com Faiss em Python. Para ver os parâmetros em código. https://www.youtube.com/watch?v=QvKMwLjdK-s

## Conecta com

- [Embeddings](../01-fundamentos/08-embeddings.md)
- [Vector database](02-vector-database.md)
- [Busca híbrida (BM25)](06-busca-hibrida-bm25.md)
- [Reranking](03-reranking.md)
- [Métricas de retrieval](../04-evals/04-metricas-de-retrieval.md): como medir recall e outras notas da busca.

## Fontes

1. Pinecone. "Pinecone Learn". https://www.pinecone.io/learn/ (roadmap)
2. Pinecone. "Hierarchical Navigable Small Worlds (HNSW)" (série Faiss). https://www.pinecone.io/learn/series/faiss/hnsw/
3. pgvector. README do projeto. https://github.com/pgvector/pgvector
4. Facebook Research. "Faiss indexes" (wiki do Faiss). https://github.com/facebookresearch/faiss/wiki/Faiss-indexes
5. Malkov, Yu. A.; Yashunin, D. A. "Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs". https://arxiv.org/abs/1603.09320
6. Claude Docs. "Embeddings" (input_type, normalização, dimensões). https://platform.claude.com/docs/en/build-with-claude/embeddings
7. Qdrant. "Indexing" (documentação). https://qdrant.tech/documentation/concepts/indexing/
8. Cloudflare. "Vectorize" (roadmap): https://developers.cloudflare.com/vectorize/ ; e "Vectorize: Limits": https://developers.cloudflare.com/vectorize/platform/limits/
9. Anthropic. "Introducing Contextual Retrieval". https://www.anthropic.com/research/contextual-retrieval
