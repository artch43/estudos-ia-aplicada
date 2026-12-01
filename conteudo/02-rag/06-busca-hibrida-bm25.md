---
titulo: Busca híbrida (BM25)
etapa: 02 · RAG
ordem: 6
resumo: Busca híbrida combina a busca por palavras exatas (BM25) com a busca por significado (vetorial), cobrindo o ponto cego de cada uma.
tempo_leitura: 12 min
atualizado_em: 2026-11-29
video: videos/02-rag/busca-hibrida-bm25.mp4
---

## Em um parágrafo

<mark>Busca híbrida roda duas buscas ao mesmo tempo, uma por palavras exatas (BM25) e outra por significado (vetorial), e funde os dois rankings numa lista só</mark>. Pense em dois assistentes de biblioteca. Um é ótimo em achar o livro quando você diz o título ou o código exato, mas não entende sinônimos. O outro entende o que você quer dizer, mas se atrapalha com nomes e códigos. Perguntar aos dois e juntar as respostas funciona melhor que escolher um.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa da busca híbrida: a pergunta vai à busca vetorial, que acha significado, e ao BM25, que acha palavras exatas; as duas listas são fundidas por posição com RRF, porque as notas não são comparáveis."><defs><marker id="seta-busca-hibrida-bm25" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pergunta</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">FX-2210 trava</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-busca-hibrida-bm25)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Vetorial</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">significado</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-busca-hibrida-bm25)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">BM25</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">palavra exata</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-busca-hibrida-bm25)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">siglas, códigos,</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">nomes</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">RRF</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">funde por posição</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-busca-hibrida-bm25)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">1/(k + posição)</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Lista final</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">o melhor dos dois</text></svg></figure>

## Por que isso importa

A [busca vetorial](05-busca-vetorial.md) entende que "encerrar plano" e "cancelar assinatura" são a mesma coisa. Mas ela tende a tropeçar em:

- códigos e identificadores ("erro E-4021", "SKU 88-ABX");
- siglas e nomes próprios ("CLT", "LGPD");
- números e termos raros.

Nesses casos, o embedding (a lista de números que representa o significado) fica "genérico": <mark>para o modelo, "E-4021" e "E-4022" são quase a mesma coisa</mark>, porque ambos são "um código de erro". Já a busca por palavras acerta exatamente esses casos. Em compensação, ela erra quando a pergunta usa palavras diferentes das do documento.

A Elastic resume assim: a busca léxica (por palavras) é rápida, transparente e boa com filtros, mas perde textos escritos com outras palavras; a busca semântica lida bem com perguntas vagas ou longas, mas pode trazer ruído quando o contexto é ambíguo. Cada uma cobre o ponto fraco da outra. A Anthropic dá um exemplo parecido: uma pergunta por "Error code TS-999" pode ser atendida, nos embeddings, por conteúdo genérico sobre códigos de erro, enquanto o BM25 acha a string exata [1][4].

## Como funciona

### BM25 em termos simples

BM25 é uma fórmula clássica de ranqueamento por palavras: dada uma pergunta, dá uma nota para cada texto. A intuição tem três ideias:

1. **Palavra rara vale mais.** "reembolso" diz mais sobre um texto que "de". Isso é o IDF (inverse document frequency): quanto menos textos contêm a palavra, mais ela pesa.
2. **Repetir ajuda, mas com limite.** Citar o termo cinco vezes pesa mais que uma, mas não cinco vezes mais. Isso é a saturação do termo, controlada pelo parâmetro `k1`.
3. **Texto curto e focado ganha de texto longo.** O mesmo termo num parágrafo curto é mais significativo que num capítulo enorme. Isso é a normalização por tamanho, controlada pelo parâmetro `b`.

Para quem gosta da fórmula, ela é (com `f` = quantas vezes o termo aparece no texto, `|D|` = tamanho do texto e `avgdl` = tamanho médio dos textos):

```
nota(D, pergunta) = soma, para cada palavra q da pergunta, de:
    IDF(q) * f * (k1 + 1) / ( f + k1 * (1 - b + b * |D| / avgdl) )
```

Valores típicos: `k1` entre 1,2 e 2,0 e `b` = 0,75. O Elasticsearch usa `k1` = 1,2 e `b` = 0,75 por padrão [2][3]. Para ver as duas ideias de "limite" funcionando, veja só a parte que depende de `f` e do tamanho, com esses padrões:

```
repetições f:        1     2     3     5     10    50
contribuição:       1.00  1.38  1.57  1.77  1.96  2.15   (satura perto de k1+1 = 2,2)

tamanho / médio:    0.5   1     2     4
contribuição (f=1): 1.26  1.00  0.71  0.45                (texto maior que a média perde nota)
```

Repare que 50 repetições valem pouco mais que o dobro de uma. E um texto 4 vezes maior que a média fica com menos da metade da nota do mesmo termo num texto médio.

Para funcionar, o texto passa antes por uma **análise**: separar em palavras, passar para minúsculas, tirar palavras comuns ("de", "o", "que") e reduzir variações à raiz (por exemplo, "bancos" e "banco" viram a mesma raiz). Essa análise é por idioma.

### Um exemplo trabalhado: os dois assistentes

Vamos montar uma mini-base de 5 pedaços (conteúdo inventado) e ver as duas buscas em ação:

| Id | Texto |
|---|---|
| A | Erro E-4021: falha ao gerar a nota fiscal. Reinicie o módulo fiscal. |
| B | Como encerrar o plano e cancelar a assinatura sem multa. |
| C | Erro E-4022: o pagamento foi recusado pelo banco emissor. |
| D | Guia de problemas comuns: quando a nota fiscal não é emitida, confira o cadastro da empresa. |
| E | Política de reembolso: o pedido pode ser feito em até 7 dias corridos. |

O BM25 é real (a biblioteca `rank_bm25`, em Python). A busca vetorial é de brinquedo: as coordenadas de 2 dimensões de cada texto são inventadas, como no tópico anterior, só para ilustrar o ranking. Não vêm de modelo de embedding algum.

**Pergunta 1: "erro E-4021 nota fiscal"** (tem um código exato). Saída:

```
BM25    : A 2.08 | D 0.56 | C 0.39
vetorial: C 1.00 | A 0.998 | D 0.996 | E 0.689 | B 0.593
RRF k=60: A 0.0325 | C 0.0323 | D 0.0320 | E 0.0156 | B 0.0154
```

O BM25 coloca A em primeiro, porque só A contém "E-4021" (a palavra rara). A busca vetorial coloca C (o erro E-4022, outro código) em primeiro: no mapa, os dois são vizinhos. A fusão devolve A em primeiro, com C logo atrás. O texto certo ganhou, mesmo com o vetor errando a ordem.

**Pergunta 2: "quero desistir do serviço"** (nenhuma palavra em comum com B). O BM25 não acha ninguém, e a lista dele fica vazia. A busca vetorial coloca B ("encerrar o plano e cancelar a assinatura") em primeiro. A fusão herda a lista vetorial e B vence. Cada busca cobriu o ponto cego da outra.

![A pergunta "erro E-4021 nota fiscal" entra em dois caminhos paralelos. A lista do BM25 (palavras) é A, D, C; a da busca vetorial (significado) é C, A, D. As duas entram no RRF, que soma 1/(60 + posição): A = 1/61 + 1/62 = 0,0325; C = 1/63 + 1/61 = 0,0323; D = 1/62 + 1/63 = 0,0320. A lista final é A, C, D.](./img/hibrida-rrf.png)

### O problema de juntar as duas listas

A nota do BM25 não tem limite superior (no exemplo, 2,08); a similaridade vetorial fica numa faixa fixa (de -1 a 1). <mark>Somar as duas diretamente é como somar metros e quilos</mark>. A Elastic descreve duas saídas [1]:

- **Reciprocal Rank Fusion (RRF):** ignora as notas e usa só a posição de cada texto em cada lista. Um texto no topo de qualquer lista pontua bem, e quem aparece nas duas ganha pontos das duas. Quase não precisa de ajuste e não exige dados rotulados.
- **Combinação linear:** normaliza as notas (por exemplo, para a faixa de 0 a 1) e soma com pesos. Permite controle fino, mas exige experimentação e é sensível aos dados.

A recomendação da Elastic: <mark>comece com RRF e só migre para combinação linear se precisar de controle fino e puder ajustar</mark>.

### A conta do RRF, passo a passo

Para cada lista em que o texto aparece, soma-se `1 / (k + posição)`. A documentação do Elasticsearch usa `k` = 60 como padrão (`rank_constant`) e posições começando em 1 [5]. Com o exemplo da pergunta 1:

1. **A:** 1º no BM25 e 2º no vetorial: `1/(60+1) + 1/(60+2) = 0,01639 + 0,01613 = 0,0325`.
2. **C:** 3º no BM25 e 1º no vetorial: `1/(60+3) + 1/(60+1) = 0,01587 + 0,01639 = 0,0323`.
3. **D:** 2º no BM25 e 3º no vetorial: `1/62 + 1/63 = 0,0320`.
4. **E e B:** só aparecem na lista vetorial (4º e 5º): `1/64` e `1/65`, bem menos.

Regras de bolso: <mark>quem aparece bem nas duas listas passa à frente de quem aparece em uma só</mark>, e a constante `k` controla o quanto o topo domina (com `k` pequeno, a diferença entre 1º e 2º pesa mais).

**Atenção:** cada ferramenta tem seus detalhes. O Qdrant, por exemplo, conta posições a partir de zero e usa outro `k` padrão. Se você comparar notas entre ferramentas, os números mudam, mas a lógica é a mesma.

### Onde fazer a fusão

- **No próprio banco:** o Qdrant tem consultas com `prefetch` (sub-buscas) e fusão RRF no servidor, combinando vetores densos e esparsos [6].
- **No Postgres:** o texto completo (full-text search) usa `tsvector` e `tsquery`, com índice GIN. Atenção: o `ts_rank` do Postgres não é o BM25 clássico, que usa o IDF (uma informação global da base). Se você precisa de BM25, procure uma extensão: o ParadeDB, por exemplo, anuncia BM25 por meio da extensão `pg_search` [7][9]. Confira licença, versão e disponibilidade no seu provedor antes de adotar.
- **Na sua aplicação:** roda as duas buscas e funde em código. É o mais flexível e o mais fácil de testar.

## Na prática

### Sem código

Faça a fusão no papel. Pegue duas listas inventadas de três textos (A, B, C), uma da "busca por palavras" e outra da "busca por significado", em ordens diferentes. Para cada texto, some `1/(60 + posição)` de cada lista em que ele aparece e ordene pelos totais. Repare que o texto bem colocado nas duas listas passa à frente.

Depois sinta a diferença entre as duas buscas num documento de texto. Use Ctrl+F (ou Cmd+F) para procurar uma palavra exata, como um código de erro: ela acha na hora. Procure agora uma ideia sem repetir as palavras do texto ("quero desistir"): a busca por palavras não acha nada. Se quiser, cole o texto num chat (como o claude.ai) e faça a mesma pergunta: ele acha pelo sentido. Juntar os dois comportamentos é a busca híbrida.

### Com código

#### 1. A fusão em Python

Este é o código que gerou a saída acima. A função `rrf` recebe várias listas ordenadas e devolve a lista fundida. Versões usadas: `rank_bm25` 0.2.2 e Python 3.14.

```python
# pip install rank_bm25
import re
from rank_bm25 import BM25Okapi

STOP = {"do", "de", "o", "a", "e", "que", "para", "em", "pelo", "sem", "quero", "um", "na", "no",
        "é", "como", "ao", "pode", "ser", "foi", "até"}   # lista curta, só para o exemplo
def tok(t):  # minúsculas, separa palavras, tira as comuns (mantém códigos como e-4021)
    return [w for w in re.findall(r"[a-z0-9\-]+", t.lower()) if w not in STOP]

ids = list(docs)                                   # docs = {"A": "...", "B": "..."}
bm = BM25Okapi([tok(docs[i]) for i in ids])

def busca_lexical(pergunta):
    notas = bm.get_scores(tok(pergunta))
    # só entra na lista quem casou pelo menos uma palavra (nota > 0)
    return sorted(((i, n) for i, n in zip(ids, notas) if n > 0), key=lambda x: -x[1])

def rrf(listas, k=60):
    pontos = {}
    for lista in listas:
        for posicao, (id_, _) in enumerate(lista, start=1):   # posição começa em 1
            pontos[id_] = pontos.get(id_, 0) + 1 / (k + posicao)
    return sorted(pontos.items(), key=lambda x: -x[1])

# fundido = rrf([busca_lexical(pergunta), busca_vetorial(pergunta)])
```

#### 2. A mesma ideia no Postgres, numa consulta só

O SQL abaixo usa só Postgres (sem extensão de BM25): texto completo em português com `ts_rank_cd` mais vetores do pgvector, fundidos por RRF. Você recebe os 10 melhores pedaços, ordenados pela pontuação RRF. O `$1` é a pergunta em texto e `$2` o vetor da pergunta. A sintaxe segue a documentação do Postgres e do pgvector [7][8][10].

> ⚠ Precisa de Postgres com pgvector. Código conferido com a documentação oficial, mas não executado.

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

Notas sobre o SQL: `websearch_to_tsquery` aceita texto de caixa de busca (aspas para frases, `-` para excluir, `OR`) sem dar erro de sintaxe; a configuração `'portuguese'` aplica a raiz das palavras e remove palavras comuns; e o mesmo `'portuguese'` precisa ser usado na indexação e na consulta.

#### 3. No Qdrant

No Qdrant, a mesma ideia vira um `query_points` com dois `Prefetch` (um esparso, um denso, 20 resultados cada) e `query=models.RrfQuery(rrf=models.Rrf())`, com `limit=10`. Confira os nomes na documentação da versão que usar [6]. Se você tiver um conjunto de avaliação, os pesos do RRF podem ser ajustados; sem ele, a própria documentação aconselha deixar os padrões.

Um aviso sobre o SQLite (que tem busca de texto completo com função `bm25()` nativa): códigos com hífen precisam de aspas na consulta. `E-4021` sem aspas dá erro (`no such column: 4021`), porque o hífen foi lido como operador; com `"E-4021"` funciona. Moral: sempre teste a sua ferramenta com os códigos reais da sua base, e confira como o analisador de texto trata hífens, pontos e barras.

## Decisões e trade-offs

- **Quando usar:** <mark>quando seus textos têm nomes, códigos, siglas e números que as pessoas pesquisam</mark>. Documentação técnica, jurídica, suporte, catálogos.
- **Quando pode dispensar:** base pequena com linguagem natural uniforme, em que a busca vetorial já acerta nos testes.
- **RRF contra pesos:** RRF primeiro. Pesos só com um golden set (conjunto de perguntas de teste, veja [Golden set](../04-evals/01-golden-set.md)) para ajustar.
- **Quantos candidatos por lista:** 20 a 100 de cada é comum, seguidos de [reranking](03-reranking.md) para reduzir a poucos.
- **Idioma:** a análise do texto (raízes, palavras comuns) é por idioma. Use `portuguese` no Postgres.
- **O que a híbrida ganha:** no benchmark da Anthropic, juntar BM25 aos embeddings reduziu a taxa de falha nos 20 melhores trechos, e o reranking por cima reduziu mais. É um experimento específico: a lição é a direção, e você deve medir nos seus dados [4].
- **Quando a lista lexical vem vazia:** é normal (veja a pergunta 2). A fusão simplesmente herda a lista vetorial.

## Erros comuns

- Somar notas de BM25 e vetorial sem normalizar.
- Esquecer o índice GIN e deixar a busca lexical lenta.
- Passar a pergunta crua para `to_tsquery`, que pode dar erro de sintaxe; prefira `websearch_to_tsquery`.
- Misturar convenções: contar posições a partir de 0 numa ferramenta e de 1 em outra ao reimplementar o RRF.
- Não medir: <mark>híbrida não é sempre melhor</mark>. Compare recall@k com e sem ([Métricas de retrieval](../04-evals/04-metricas-de-retrieval.md)).

## Resumo para fixar

- BM25 acha palavras exatas (códigos, siglas, nomes); a busca vetorial acha significado. Cada uma cobre o ponto cego da outra.
- BM25 se apoia em três ideias: palavra rara pesa mais, repetir satura e texto curto ganha de texto longo.
- As notas das duas buscas não são comparáveis, então se funde por posição (RRF) ou se normaliza e soma com pesos.
- RRF: some `1/(k + posição)` de cada lista; `k` = 60 é o padrão do Elasticsearch, mas outras ferramentas usam outros valores.
- `ts_rank` do Postgres não é BM25; para BM25 de verdade use uma extensão ou outro motor.
- Meça: compare só vetorial, só lexical e híbrida nas suas perguntas.

## Para ir além

- **RRF no Qdrant.** A documentação conta posições a partir de zero (o primeiro tem posição 0), usa `k` = 2 por padrão e permite configurar `k` desde a versão 1.16.0; desde a 1.17.0 aceita pesos por busca [6].
- **DBSF.** O Qdrant também oferece o Distribution-Based Score Fusion (desde a 1.11.0), que normaliza as notas de cada busca pela média e pelo desvio padrão e depois soma; fica entre RRF e combinação linear [6].
- **Ranking do Postgres.** O `ts_rank` ordena pela frequência dos termos e o `ts_rank_cd` também pela proximidade entre eles; a documentação afirma que essas funções não usam informação global [8].
- **Números do benchmark da Anthropic.** A taxa de falha nos 20 melhores trechos foi de 5,7% (embeddings sozinhos), 3,7% (com contexto nos trechos), 2,9% (somando BM25 contextual) e 1,9% (com reranking); a busca inicial puxou 150 trechos e o reranker ficou com 20 [4].

## Como estudar

1. Leia o artigo "What is hybrid search" da Elastic e a seção de full-text search do manual do PostgreSQL [1][7].
2. Assista a um dos vídeos abaixo.
3. Exercício: rode o código de `rrf` acima com a mini-base e troque o `k` (1, 10, 60). Resultado esperado: com `k` pequeno o topo de cada lista domina; com `k` grande as posições se aproximam.
4. Escolha 10 perguntas com códigos ou siglas no seu conteúdo. Rode a busca só vetorial, só lexical e híbrida e anote em quantas o trecho certo ficou no top 5 de cada método.

## Vídeos para estudar

- **"RAG com Busca Hibrida e RRF"**, canal Leonardo Palis, cerca de 30 minutos, em português. Trata de RAG com busca híbrida e RRF. Para quem quer o assunto desta página em português. https://www.youtube.com/watch?v=_VM-VmuXUyU
- **"Busca Híbrida (BM25 + Vetor + RRF) e Estratégias de Chunking: Quando Usar Cada Uma no RAG"**, canal Roan Brasil Monteiro, cerca de 3 minutos, em português. Resumo curto sobre quando usar busca híbrida e como pensar em chunking. Para uma revisão rápida. https://www.youtube.com/watch?v=aMPIPocbrSA
- **"The Complete Guide to Hybrid Search in RAG (BM25 + Embeddings + Reranker)"**, canal Dave Ebbelaar, cerca de 59 minutos, em inglês. Guia completo que junta BM25, embeddings e reranker. Para quem quer ver o pipeline inteiro montado. https://www.youtube.com/watch?v=XvKiTfd6Xvo

## Conecta com

- [Busca vetorial](05-busca-vetorial.md)
- [Reranking](03-reranking.md)
- [Vector database](02-vector-database.md)
- [Chunking](01-chunking.md)
- [Métricas de retrieval](../04-evals/04-metricas-de-retrieval.md): para medir se a híbrida de fato melhorou.

## Fontes

1. Elastic. "What is hybrid search?". https://www.elastic.co/what-is/hybrid-search (roadmap)
2. Wikipedia. "Okapi BM25" (fórmula, IDF, valores típicos de k1 e b). https://en.wikipedia.org/wiki/Okapi_BM25
3. Elastic. "Practical BM25 - Part 2: The BM25 Algorithm and its Variables" (padrões k1 = 1,2 e b = 0,75). https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables
4. Anthropic. "Introducing Contextual Retrieval". https://www.anthropic.com/research/contextual-retrieval
5. Elastic. "Reciprocal rank fusion" (documentação do Elasticsearch; `rank_constant` = 60). https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion
6. Qdrant. "Hybrid Queries". https://qdrant.tech/documentation/concepts/hybrid-queries/
7. PostgreSQL. "Full Text Search". https://www.postgresql.org/docs/current/textsearch.html (roadmap)
8. PostgreSQL. "Controlling Text Search" (ranking e `websearch_to_tsquery`). https://www.postgresql.org/docs/current/textsearch-controls.html
9. ParadeDB. Repositório do projeto (extensão `pg_search`). https://github.com/paradedb/paradedb
10. pgvector. README do projeto. https://github.com/pgvector/pgvector
