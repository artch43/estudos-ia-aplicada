---
titulo: Métricas de retrieval
etapa: 04 · Evals
ordem: 4
resumo: Recall@k, precision@k, MRR e nDCG medem se a busca trouxe o trecho certo e em que posição, separando o erro da busca do erro da geração.
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## Em uma frase

Métricas de retrieval ("recuperação") avaliam só a etapa de busca de um RAG, como se você corrigisse separadamente a pesquisa na biblioteca e a redação do trabalho: elas contam quantos trechos certos vieram e em que posição.

## Por que isso importa

Num RAG, a IA primeiro busca trechos de documentos e depois escreve a resposta usando esses trechos. Quando a resposta sai errada, há duas suspeitas: a busca não trouxe o trecho certo, ou trouxe e o modelo respondeu mal.

Se você avalia só a resposta final, as duas se misturam. E se o trecho certo nem chegou ao modelo, nenhum prompt vai consertar. Medir a busca à parte mostra onde investir: no chunking (o jeito de picar os documentos), no embedding, na busca híbrida ou no reranker.

Exemplo: a pergunta "qual o prazo de reembolso?" tem a resposta no trecho `politica-12`. A busca devolve cinco trechos, e `politica-12` aparece em quarto lugar. O modelo dá mais atenção ao primeiro e erra. O recall@5 diz "achou" (1,0), mas a posição importa, e é isso que MRR e nDCG capturam.

## Como funciona

### O que você precisa

Para cada pergunta do [golden set](01-golden-set.md), os IDs dos trechos (ou documentos) que contêm a resposta: o gabarito. Depois você roda só a busca e compara os IDs devolvidos com o gabarito. Não precisa de IA para corrigir.

### Vocabulário

- **k:** quantos resultados você considera (o "top k", os k primeiros).
- **Relevante:** um trecho que ajuda a responder a pergunta, segundo o gabarito.

### Recall@k: "achei o que precisava?"

É a fração dos trechos relevantes que apareceram nos k primeiros resultados [1]:

```
Recall@k = (relevantes nos top k) / (total de relevantes)
```

Não liga para a ordem dentro do top k.

### Precision@k: "quanto lixo veio junto?"

É a fração dos k resultados que são relevantes [1]:

```
Precision@k = (relevantes nos top k) / k
```

### MRR: "o primeiro bom resultado está no topo?"

MRR (Mean Reciprocal Rank, ou posição recíproca média) olha, para cada pergunta, a posição do primeiro resultado relevante e usa o inverso dela: posição 1 vale 1, posição 2 vale 1/2, posição 5 vale 1/5. Depois tira a média entre as perguntas [1]:

```
MRR = média de ( 1 / posição do primeiro relevante )
```

É útil quando basta um bom trecho. Se nenhum relevante aparece no top k, conta 0 (convenção usual).

### nDCG@k: "os mais relevantes estão mais acima?"

Aqui os trechos têm graus de relevância (por exemplo, 0 a 3), e os melhores precisam aparecer primeiro. Cada ganho é dividido por um desconto que cresce com a posição, então acertar lá embaixo vale menos [1]:

```
DCG@k  = soma, de i=1 até k, de  relevância_i / log2(1 + i)
nDCG@k = DCG@k / IDCG@k
```

`IDCG` é o DCG da ordem ideal (maiores relevâncias primeiro). Por isso, o nDCG vai de 0 a 1, e 1,0 é um ranking perfeito.

### Exemplo calculado à mão

Três perguntas, k = 3. As letras são IDs de trechos; os relevantes que a busca acertou estão em negrito.

| Pergunta | Relevantes (gabarito) | Devolvidos (top 3) |
|---|---|---|
| Q1 | A, B | C, **A**, D |
| Q2 | E | **E**, F, G |
| Q3 | H, I | J, K, L |

**Recall@3**
- Q1: achou 1 de 2 relevantes = 0,5
- Q2: achou 1 de 1 = 1,0
- Q3: achou 0 de 2 = 0
- Média: (0,5 + 1,0 + 0) / 3 = **0,50**

**Precision@3**
- Q1: 1/3 = 0,333; Q2: 1/3 = 0,333; Q3: 0/3 = 0
- Média: (0,333 + 0,333 + 0) / 3 = **0,222**

**MRR**
- Q1: primeiro relevante na posição 2, então 1/2 = 0,5
- Q2: posição 1, então 1/1 = 1,0
- Q3: nenhum, então 0
- MRR = (0,5 + 1,0 + 0) / 3 = **0,50**

**nDCG@3 da Q1** (relevância sim/não: só o trecho na posição 2 é relevante)
- DCG = 1 / log2(3) = 1 / 1,585 = 0,631
- Ordem ideal: relevantes nas posições 1 e 2, então IDCG = 1/log2(2) + 1/log2(3) = 1 + 0,631 = 1,631
- nDCG@3 = 0,631 / 1,631 = **0,387**

**Um caso com graus.** O gabarito dá notas 3, 2 e 1 a três trechos, e a busca os devolve na ordem de notas 1, 3, 2.
- DCG = 1/1 + 3/1,585 + 2/2 = 1 + 1,893 + 1 = 3,893
- IDCG (ordem 3, 2, 1) = 3/1 + 2/1,585 + 1/2 = 3 + 1,262 + 0,5 = 4,762
- nDCG@3 = 3,893 / 4,762 = **0,818**

Leitura do exemplo: recall médio de 0,5 significa que metade dos trechos certos nem chega ao modelo. É o primeiro problema a atacar.

## Na prática

O código abaixo calcula as quatro métricas em Python puro, sem bibliotecas. No final, roda o exemplo da tabela e imprime recall@3 e MRR, que devem dar 0.5 e 0.5, como na conta à mão.

```python
import math

def recall_at_k(relevantes: set, retornados: list, k: int) -> float:
    # Quantos relevantes aparecem nos k primeiros / total de relevantes
    return len(relevantes & set(retornados[:k])) / len(relevantes)

def precision_at_k(relevantes: set, retornados: list, k: int) -> float:
    return len(relevantes & set(retornados[:k])) / k

def reciprocal_rank(relevantes: set, retornados: list, k: int) -> float:
    for pos, doc in enumerate(retornados[:k], start=1):
        if doc in relevantes:
            return 1 / pos       # inverso da posição do primeiro relevante
    return 0.0                    # nenhum relevante no top k

def ndcg_at_k(notas: dict, retornados: list, k: int) -> float:
    # notas: {id_do_trecho: grau de relevância}; ausente = 0
    dcg = sum(notas.get(d, 0) / math.log2(i + 1)
              for i, d in enumerate(retornados[:k], start=1))
    ideal = sorted(notas.values(), reverse=True)[:k]   # melhor ordem possível
    idcg = sum(n / math.log2(i + 1) for i, n in enumerate(ideal, start=1))
    return dcg / idcg if idcg else 0.0

casos = [  # (relevantes, devolvidos): o exemplo da tabela
    ({"A", "B"}, ["C", "A", "D"]),
    ({"E"}, ["E", "F", "G"]),
    ({"H", "I"}, ["J", "K", "L"]),
]
k = 3
print("recall@3", sum(recall_at_k(r, x, k) for r, x in casos) / len(casos))      # 0.5
print("MRR     ", sum(reciprocal_rank(r, x, k) for r, x in casos) / len(casos))  # 0.5
```

O Ragas, biblioteca de avaliação de RAG, oferece versões prontas. `IDBasedContextRecall` compara os IDs recuperados (`retrieved_context_ids`) com os esperados (`reference_context_ids`), sem ler o conteúdo. `ContextRecall` (com LLM) quebra a resposta de referência em afirmações e confere quantas são sustentadas pelo contexto recuperado [2][3]. `ContextPrecision` mede se os trechos relevantes vêm antes dos irrelevantes, com fórmula parecida com a do MAP, uma média de precisões [4]. A API em `ragas.metrics.collections` é a atual; a antiga será descontinuada [4]. Confira a versão instalada antes de copiar exemplos.

## Decisões e trade-offs

- **Qual k usar.** O k da avaliação deve ser o k que você realmente manda ao modelo. Se o contexto leva 5 trechos, olhe recall@5. É comum medir também um k maior (20 a 50) para avaliar a busca antes do reranker.
- **Qual métrica olhar primeiro.** Recall@k para saber se a informação chegou; MRR e nDCG para ver se está bem posicionada. Recall alto com MRR baixo sugere que um [reranker](../02-rag/03-reranking.md) (modelo que reordena os resultados) ajuda.
- **Gabarito por ID ou por LLM.** IDs são baratos, determinísticos e cabem no CI. Métricas com LLM não exigem gabarito de trechos, mas são ruidosas e custam chamadas. Prefira IDs quando der.
- **Sim/não ou graus.** O nDCG só compensa se você tem graus de relevância; com sim/não, MRR e MAP bastam.
- **Limites do recall@k.** Ele e o precision@k ignoram a ordem dentro do top k, e um k grande pode inflar o recall [1].

## Erros comuns

- Medir só a resposta final e concluir que "o modelo é ruim" quando a busca falhou.
- Montar o gabarito a partir da própria busca atual: você mede se ela concorda consigo mesma.
- Mudar o chunking e esquecer que os IDs dos trechos mudaram, invalidando o gabarito. Anote também o documento de origem.
- Comparar métricas calculadas com k diferentes.
- Ignorar perguntas sem resposta no corpus: a busca não "acerta" nelas, trate-as à parte.
- Tirar conclusões de poucas perguntas: com 10 casos, uma única pergunta muda a média em 10 pontos.

## Como estudar

1. Leia o artigo da Pinecone sobre medidas offline [1] e refaça as contas acima.
2. Pegue 20 perguntas do seu RAG, marque à mão os trechos relevantes e rode o código.
3. Mude o tamanho do chunk ou ative a busca híbrida e veja recall@5 e MRR mudarem.

## Conecta com

- [Golden set](01-golden-set.md): as fontes esperadas viram o gabarito.
- [Chunking](../02-rag/01-chunking.md): a decisão que mais mexe no recall.
- [Reranking](../02-rag/03-reranking.md): melhora MRR e nDCG.
- [Evals no CI](03-evals-no-ci.md): recall@k é uma métrica barata para bloquear PR.
- [Busca vetorial](../02-rag/05-busca-vetorial.md): a etapa que estas métricas avaliam.

## Fontes

1. Pinecone. "Evaluation Measures in Information Retrieval". https://www.pinecone.io/learn/offline-evaluation/ (roadmap)
2. Ragas. Documentação. https://docs.ragas.io/en/stable/ (roadmap)
3. Ragas. "Context Recall". https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_recall/
4. Ragas. "Context Precision". https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_precision/
