---
titulo: Métricas de retrieval
etapa: 04 · Evals
ordem: 4
resumo: Recall@k, precision@k, MRR e nDCG medem se a busca trouxe o trecho certo e em que posição, separando o erro da busca do erro da geração.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/04-evals/metricas-de-retrieval.mp4
---

## Em um parágrafo

Métricas de retrieval ("recuperação") avaliam só a etapa de busca de um RAG, como se você corrigisse separadamente a pesquisa na biblioteca e a redação do trabalho: <mark>elas contam quantos trechos certos vieram e em que posição</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa das métricas de retrieval: a busca é medida separada da geração; o recall@k diz se o trecho certo veio; a precision@k diz quanto lixo veio junto; o MRR e o nDCG olham a ordem."><defs><marker id="seta-metricas-de-retrieval" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pergunta</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">com gabarito</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-metricas-de-retrieval)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Busca</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">top k</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-metricas-de-retrieval)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Recall@k</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">o certo veio?</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-metricas-de-retrieval)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">k = o que vai</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">ao modelo</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Precision@k</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">quanto lixo</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-metricas-de-retrieval)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">MRR · nDCG</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">a ordem</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="657.6" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">1º, 1/2, 1/3…</text></svg></figure>

## Por que isso importa

Num RAG (a técnica de buscar trechos de documentos e entregá-los ao modelo junto com a pergunta), a IA primeiro busca e depois escreve a resposta usando o que achou. Quando a resposta sai errada, há duas suspeitas: a busca não trouxe o trecho certo, ou trouxe e o modelo respondeu mal.

Se você avalia só a resposta final, as duas se misturam. <mark>E se o trecho certo nem chegou ao modelo, nenhum prompt vai consertar.</mark> <mark>Medir a busca à parte mostra onde investir</mark>: no chunking (o jeito de picar os documentos), no embedding, na busca híbrida ou no reranker.

Pense num aluno que entrega um trabalho ruim. Ele foi à biblioteca e voltou com os livros errados, ou voltou com os livros certos e escreveu mal? Você só sabe se conferir a pilha de livros separadamente do texto. Métricas de retrieval são essa conferência da pilha.

Exemplo: a pergunta "qual o prazo de reembolso?" tem a resposta no trecho `politica-12`. A busca devolve cinco trechos, e `politica-12` aparece em quarto lugar. O modelo dá mais atenção ao primeiro e erra. O recall@5 diz "achou" (1,0), mas a posição importa, e é isso que MRR e nDCG capturam.

![A busca e a geração de um RAG, cada uma com a sua régua. Na caixa Busca entra a pergunta "qual o prazo de reembolso?" e saem 5 trechos, com politica-12 em 4º lugar; sobre ela, a régua recall@5 = 1,0 e MRR = 0,25. Na caixa Geração entram os 5 trechos e a pergunta e sai a resposta do modelo; sobre ela, a régua "correta? sim ou não". Uma seta liga a busca à geração.](./img/retrieval-vs-geracao.png)

## Como funciona

### O que você precisa

Para cada pergunta do [golden set](01-golden-set.md), os IDs dos trechos (ou documentos) que contêm a resposta: o gabarito. Depois você roda só a busca e compara os IDs devolvidos com o gabarito. Não precisa de IA para corrigir, nem de gastar chamadas ao modelo de linguagem: é a parte mais barata de toda a avaliação.

### Vocabulário

- **k:** quantos resultados você considera (o "top k", os k primeiros).
- **Relevante:** um trecho que ajuda a responder a pergunta, segundo o gabarito.
- **Binária ou graduada:** relevância binária é "ajuda" ou "não ajuda". Relevância graduada dá notas (por exemplo 0 a 3: "essencial", "ajuda", "pouco", "nada").

### Recall@k: "achei o que precisava?"

É a fração dos trechos relevantes que apareceram nos k primeiros resultados [1]:

```
Recall@k = (relevantes nos top k) / (total de relevantes)
```

Não liga para a ordem dentro do top k: um relevante em 1º ou em 4º conta igual. Tem também uma armadilha: <mark>dá para chegar a 100% de recall simplesmente devolvendo tudo, então um recall alto com k enorme não prova nada</mark>.

### Precision@k: "quanto lixo veio junto?"

É a fração dos k resultados que são relevantes:

```
Precision@k = (relevantes nos top k) / k
```

O denominador é sempre k. Se a pergunta tem só um trecho relevante e você olha k = 5, a precision@5 máxima possível é 0,2, mesmo com busca perfeita. Por isso ela é mais útil para comparar duas buscas do que para dar uma "nota de aprovação".

### MRR: "o primeiro bom resultado está no topo?"

MRR (Mean Reciprocal Rank, ou posição recíproca média) olha, para cada pergunta, a posição do primeiro resultado relevante e usa o inverso dela: posição 1 vale 1, posição 2 vale 1/2, posição 5 vale 1/5. Depois tira a média entre as perguntas:

```
MRR = média de ( 1 / posição do primeiro relevante )
```

É útil quando basta um bom trecho (perguntas com uma resposta só). O ponto fraco: só o primeiro relevante conta. Se a pergunta precisa de três trechos, o MRR não diz se os outros dois vieram. Se nenhum relevante aparece no top k, a pergunta vale 0 (convenção usual).

### nDCG@k: "os mais relevantes estão mais acima?"

Aqui os trechos têm graus de relevância, e os melhores precisam aparecer primeiro. Cada ganho é dividido por um desconto que cresce com a posição, então acertar lá embaixo vale menos:

```
DCG@k  = soma, de i=1 até k, de  relevância_i / log2(1 + i)
nDCG@k = DCG@k / IDCG@k
```

Leia assim: a posição 1 divide por log2(2) = 1 (sem desconto), a posição 2 divide por log2(3) = 1,585, a posição 3 por 2, e assim por diante. `IDCG` é o DCG da ordem ideal (maiores relevâncias primeiro). Dividir por ele deixa o resultado entre 0 e 1, e 1,0 é um ranking perfeito. O nDCG exige notas graduadas, o que dá mais trabalho de rotulagem [1][5].

![Cálculo do nDCG@3 com desconto por posição. Os divisores das posições 1, 2 e 3 são 1,00, 1,58 e 2,00. Ordem ideal, com notas 3, 2 e 1: 3÷1,00 = 3,00, 2÷1,58 = 1,26 e 1÷2,00 = 0,50, somando DCG = 4,76. Ordem devolvida pela busca, com notas 1, 3 e 2: 1÷1,00 = 1,00, 3÷1,58 = 1,89 e 2÷2,00 = 1,00, somando DCG = 3,89. Resultado: nDCG@3 = 3,89 / 4,76 = 0,82.](./img/ndcg-desconto.png)

### E o MAP?

Você vai ver também o MAP (Mean Average Precision). Para cada pergunta, ele tira a média das precision@k medidas nas posições em que aparecem relevantes, e depois faz a média entre as perguntas. Ele considera a ordem e serve a perguntas com vários relevantes, mas só aceita relevância binária.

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
- nDCG@3 = 3,893 / 4,762 = **0,817**

Leitura do exemplo: recall médio de 0,5 significa que metade dos trechos certos nem chega ao modelo. É o primeiro problema a atacar. Já o MRR de 0,5 diz que, quando acerta, o acerto está em média na 2ª posição.

### Voltando ao exemplo do reembolso

Com `politica-12` em 4º lugar entre 5 resultados, o código abaixo dá: recall@5 = 1,0, precision@5 = 0,2, MRR = 0,25 e nDCG@5 = 0,431. Quando um reranker sobe o trecho certo para 1º, o recall continua 1,0, mas MRR e nDCG passam a 1,0. <mark>Repare que o recall nem se mexeu: ele não enxerga posição.</mark> É por isso que olhar uma métrica só engana.

### Mas e se a pergunta não tem resposta nos documentos?

Essas perguntas não têm "relevante" para achar, então recall e MRR ficam indefinidos (divisão por zero). Separe-as do cálculo e avalie à parte se o sistema responde "não sei" em vez de inventar. Esse é um caso para o [golden set](01-golden-set.md) e para a rubrica, não para a métrica de busca.

### Mas e o que vale como "bom"?

Não existe número mágico. O que vale é a comparação com a sua linha de base: recall@5 de 0,62 antes e 0,78 depois de trocar o chunking é um fato; "0,78 é bom" depende da tarefa. Para dar contexto, o benchmark público BEIR mostra que modelos de busca não vão igualmente bem em todos os conjuntos de dados [6]. Por isso, meça no seu corpus, com as suas perguntas.

## Na prática

### Sem código

Você pode medir a posição do primeiro acerto usando um buscador comum (o do navegador, por exemplo). Escolha 5 perguntas cuja página certa você já conhece (a documentação de uma ferramenta, uma página de uma loja). Digite cada pergunta e anote em que posição aparece o primeiro resultado que serve. Se foi o 1º, vale 1; o 2º, 1/2; o 4º, 1/4; se não apareceu nos 5 primeiros, vale 0.

Some os cinco valores e divida por 5: esse é o MRR da sua mini-busca. Agora reescreva as mesmas perguntas de outro jeito (mais curtas, ou só com palavras-chave) e refaça a conta. Observe quais formulações empurram o resultado certo para o topo. É o mesmo raciocínio que você aplica ao medir a busca de um RAG.

### Com código

O código abaixo calcula as quatro métricas em Python puro, sem bibliotecas. No final, roda o exemplo da tabela e imprime recall@3 e MRR. A saída está logo abaixo.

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
media = lambda f: sum(f(r, x, k) for r, x in casos) / len(casos)
print("recall@3   ", round(media(recall_at_k), 3))
print("precision@3", round(media(precision_at_k), 3))
print("MRR        ", round(media(reciprocal_rank), 3))
print("nDCG@3 Q1  ", round(ndcg_at_k({"A": 1, "B": 1}, ["C", "A", "D"], 3), 3))
```

Saída:

```
recall@3    0.5
precision@3 0.222
MRR         0.5
nDCG@3 Q1   0.387
```

Bate com a conta à mão. O caso graduado (`{"X": 3, "Y": 2, "Z": 1}` com a busca devolvendo `["Z", "X", "Y"]`) dá 0.817, e o exemplo do reembolso dá os números da seção anterior. Veja também o efeito de aumentar k numa lista de 10 resultados com dois relevantes nas posições 8 e 10: o recall é 0,0 com k = 3 e 5, 0,5 com k = 8 e 1,0 com k = 10, enquanto a precision fica entre 0 e 0,2. <mark>Um k grande "melhora" o recall, mas manda mais lixo ao modelo.</mark>

### Bibliotecas prontas: Ragas

O Ragas, biblioteca de avaliação de RAG, oferece versões prontas.

> ⚠ Precisa instalar o Ragas (e, para as métricas com LLM, de chave de API). Código conferido com a documentação oficial, mas não executado.

Sem LLM, comparando IDs (`IDBasedContextRecall`; a documentação mostra o valor 0,25 para 1 de 4 IDs achados) [3]:

```python
from ragas.dataset_schema import SingleTurnSample
from ragas.metrics import IDBasedContextRecall

sample = SingleTurnSample(
    retrieved_context_ids=["doc_1", "doc_2", "doc_3"],
    reference_context_ids=["doc_1", "doc_4", "doc_5", "doc_6"],
)
print(await IDBasedContextRecall().single_turn_ascore(sample))  # 0.25 (exemplo da doc)
```

Com LLM, `ContextRecall` quebra a resposta de referência em afirmações e confere quantas são sustentadas pelo contexto recuperado. `ContextPrecision` mede se os trechos relevantes vêm antes dos irrelevantes. Confira a versão instalada antes de copiar exemplos.

## Decisões e trade-offs

- **Qual k usar.** <mark>O k da avaliação deve ser o k que você realmente manda ao modelo.</mark> Se o contexto leva 5 trechos, olhe recall@5. É comum medir também um k maior (20 a 50) para avaliar a busca antes do reranker.
- **Qual métrica olhar primeiro.** Recall@k para saber se a informação chegou; MRR e nDCG para ver se está bem posicionada. Recall alto com MRR baixo sugere que um [reranker](../02-rag/03-reranking.md) (modelo que reordena os resultados) ajuda. Os benchmarks de busca costumam reportar nDCG como métrica principal da tarefa de retrieval [5], e o recall@k continua útil para saber se a informação chegou.
- **Gabarito por ID ou por LLM.** <mark>IDs são baratos, determinísticos e cabem no CI</mark>. Métricas com LLM não exigem gabarito de trechos, mas são ruidosas e custam chamadas. Prefira IDs quando der.
- **Sim/não ou graus.** O nDCG só compensa se você tem graus de relevância; com sim/não, MRR e MAP bastam.
- **Limites do recall@k.** Ele e o precision@k ignoram a ordem dentro do top k, e um k grande pode inflar o recall.
- **Do trecho ao documento.** Se o chunking muda, IDs de trechos quebram. Rotular o documento de origem (não só o trecho) mantém o gabarito válido; a métrica fica mais "frouxa", mas sobrevive a mudanças.
- **Quantas perguntas.** Com poucos casos o número oscila muito. Para decidir entre duas versões, compare as duas nas mesmas perguntas e olhe por pergunta quais melhoraram e quais pioraram, não só a média.

## Erros comuns

- Montar o gabarito a partir da própria busca atual: você mede se ela concorda consigo mesma.
- Contar o mesmo trecho duas vezes quando ele aparece repetido no top k. Remova duplicatas antes de calcular.
- Penalizar a busca por um trecho útil que você esqueceu de marcar no gabarito. Quando uma falha parecer injusta, revise o gabarito antes de culpar a busca.

## Resumo para fixar

- Meça a busca separada da geração: assim você sabe onde está o erro.
- Recall@k diz se o trecho certo veio; precision@k diz quanto lixo veio junto; nenhum dos dois enxerga a ordem.
- MRR mede a posição do primeiro relevante (1, 1/2, 1/3...); nDCG mede a ordem de vários relevantes com notas.
- O k da avaliação deve ser o k que vai ao modelo.
- Gabarito por IDs é barato e determinístico: ótimo para o CI.
- Compare sempre com uma linha de base sua: não existe nota "boa" universal.

## Para ir além

- **MAP no Ragas.** O `ContextPrecision` do Ragas usa uma fórmula parecida com a do MAP (média de precisões), e o `IDBasedContextPrecision` divide os IDs recuperados que estão no gabarito pelo total recuperado [4].
- **BEIR.** É um benchmark que compara modelos de busca em 18 conjuntos de dados públicos [6].
- **API atual do Ragas.** `ContextRecall` vem de `ragas.metrics.collections` e recebe um `llm` criado com `llm_factory`; a versão antiga (`LLMContextRecall` em `ragas.metrics`) está marcada como descontinuada na documentação. `IDBasedContextRecall` recebe `retrieved_context_ids` e `reference_context_ids` [3].

## Como estudar

1. Leia o artigo da Pinecone sobre medidas offline [1] e refaça as contas acima.
2. Pegue 20 perguntas do seu RAG, marque à mão os trechos relevantes e rode o código.
3. Mude o tamanho do chunk ou ative a busca híbrida e veja recall@5 e MRR mudarem.
4. Resultado esperado: o recall dirá se a informação chega; se ele subir e o MRR não, acrescente um reranker e veja o MRR subir.

## Vídeos para estudar

- **"Every Ranking Metric : MRR, MAP, NDCG"**, canal ritvikmath, cerca de 21 minutos, em inglês. Trata das métricas de ranking MRR, MAP e nDCG. Para quem quer entender as três a fundo. https://www.youtube.com/watch?v=2XegvMul_mE
- **"RAG Retrieval Metrics Explained: Recall, Precision, MRR & NDCG"**, canal KodeKloud, em inglês. Apresenta as quatro métricas no contexto de RAG. Porta de entrada direta ao assunto desta página. https://www.youtube.com/watch?v=1M24UHWL41A
- **"How to debug Retrieval for RAG"**, canal Hamel Husain, cerca de 41 minutos, em inglês. Sobre como depurar a etapa de busca de um RAG. Para ligar métricas à prática de diagnóstico. https://www.youtube.com/watch?v=N9SZ9o2gReE

## Conecta com

- [Golden set](01-golden-set.md): as fontes esperadas viram o gabarito.
- [Chunking](../02-rag/01-chunking.md): a decisão que mais mexe no recall.
- [Reranking](../02-rag/03-reranking.md): melhora MRR e nDCG.
- [Evals no CI](03-evals-no-ci.md): recall@k é uma métrica barata para bloquear PR.
- [Busca vetorial](../02-rag/05-busca-vetorial.md): a etapa que estas métricas avaliam.
- [Busca híbrida (BM25)](../02-rag/06-busca-hibrida-bm25.md): costuma subir o recall em perguntas com siglas e códigos.

## Fontes

1. Pinecone. "Evaluation Measures in Information Retrieval". https://www.pinecone.io/learn/offline-evaluation/ (roadmap)
2. Ragas. Documentação. https://docs.ragas.io/en/stable/ (roadmap)
3. Ragas. "Context Recall". https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_recall/
4. Ragas. "Context Precision". https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_precision/
5. Leonie Monigatti (Weaviate). "Evaluation Metrics for Search and Recommendation Systems". https://weaviate.io/blog/retrieval-evaluation-metrics
6. Thakur et al. "BEIR: A Heterogenous Benchmark for Zero-shot Evaluation of Information Retrieval Models". https://arxiv.org/abs/2104.08663
