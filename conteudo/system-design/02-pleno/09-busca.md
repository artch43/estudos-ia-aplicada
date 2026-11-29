---
titulo: "Busca e índice invertido"
etapa: 02 · Pleno
ordem: 9
resumo: "Busca em texto funciona com um índice invertido (palavra para documentos) e um ranking como o BM25; o índice vive num motor próprio, como Elasticsearch, e precisa ser mantido em sincronia com o banco."
tempo_leitura: "13 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Um **índice invertido** é o índice remissivo no fim de um livro: em vez de ler o livro inteiro para achar onde se fala de "ferrugem", você abre o índice, vê "ferrugem: páginas 12, 87, 140" e vai direto. Um motor de busca faz o mesmo com milhões de documentos: guarda, para cada palavra, a lista de documentos em que ela aparece. O segundo ingrediente é o **ranking**: quando 5 mil documentos contêm a palavra, qual vem primeiro? Fórmulas como o BM25 dão uma nota de relevância a cada um. Por fim, motores como Elasticsearch e OpenSearch empacotam tudo isso num serviço distribuído, ao lado do banco de dados principal.

## Por que isso importa

Imagine um catálogo com 2 milhões de produtos e o cliente digitando "tênis corrida leve". Com um banco relacional, você poderia escrever `WHERE descricao LIKE '%corrida%'`. Isso faz o banco ler **todas** as 2 milhões de linhas a cada busca, porque um índice B-tree comum (veja [Bancos de dados: SQL, NoSQL e índices](../01-junior/04-bancos-de-dados.md)) não ajuda quando o padrão começa com `%`. Além de lento, o resultado é só "contém ou não contém": sem ordem de relevância, sem tolerância a erros de digitação, sem entender que "correr" e "corrida" são parentes.

Busca de texto é um problema próprio, com estrutura de dados própria. E ela aparece em quase todo produto: loja, rede social, documentação, suporte, logs. Para sistemas de IA, ela é a base do RAG, em que a busca por palavras se mistura à busca por significado (veja [Busca híbrida: BM25 e vetores](../../02-rag/06-busca-hibrida-bm25.md)).

O que se espera de cada nível: o júnior sabe que `LIKE '%x%'` não escala e que existem motores de busca. O pleno explica o índice invertido e o BM25 e planeja a sincronização com o banco. O sênior decide quando o banco já basta (busca de texto embutida), dimensiona shards e trata reindexação sem parada.

## Como funciona

### Passo 1: analisar o texto (tokenização)

Antes de indexar, o texto passa por um **analisador** (analyzer), que o transforma em termos pesquisáveis. Os passos típicos:

1. **Tokenização:** quebrar em palavras ("Tênis de corrida leve" vira `tênis`, `de`, `corrida`, `leve`).
2. **Minúsculas e remoção de acentos** (opcional), para que "Tênis" e "tenis" casem.
3. **Stop words:** descartar palavras muito comuns e pouco úteis ("de", "para").
4. **Stemming ou lematização:** reduzir as palavras à raiz, para "corrida", "correr" e "corredor" se encontrarem (a qualidade depende do idioma).

O Elasticsearch trata essa etapa como parte central do modelo: o mesmo analisador deve ser aplicado ao texto indexado e à consulta, ou as palavras não vão se encontrar [1]. Nos exemplos abaixo, para manter o foco, só usaremos tokenização e minúsculas.

### Passo 2: construir o índice invertido

Vamos indexar cinco "documentos" (descrições de produtos):

| Doc | Texto |
| --- | --- |
| 1 | tênis de corrida leve para corrida de rua |
| 2 | tênis casual branco |
| 3 | chinelo de praia leve |
| 4 | bota de couro para trilha e corrida de montanha |
| 5 | tênis de corrida de corrida de corrida |

O índice invertido guarda, para cada termo, a lista de documentos onde ele aparece e quantas vezes (a "lista de postagens", posting list):

```
corrida -> {doc 1: 2 vezes, doc 4: 1, doc 5: 3}
tênis   -> {doc 1: 1, doc 2: 1, doc 5: 1}
leve    -> {doc 1: 1, doc 3: 1}
trilha  -> {doc 4: 1}
```

Buscar "trilha" vira um acesso direto: só o doc 4. Buscar "tênis corrida" vira uma **interseção** (para documentos que têm as duas) ou **união** (para documentos que têm qualquer uma) de listas, operações rápidas porque as listas ficam ordenadas. Ao contrário do `LIKE`, o custo depende do tamanho das listas dos termos buscados, não do número total de documentos. É a ideia clássica descrita em livros de recuperação de informação [2].

<!-- diagrama: indice-invertido — à esquerda, 5 caixas pequenas (Doc 1 a Doc 5) com seus textos; à direita, uma tabela de termos (corrida, tênis, leve, trilha) com setas para os documentos, cada seta rotulada com a contagem (corrida→doc 1 "2x", doc 4 "1x", doc 5 "3x"). A consulta "tênis corrida" em dourado, cruzando as listas de "tênis" e "corrida" e destacando os docs 1 e 5. -->

### Passo 3: ranking com TF-IDF e BM25

Casar não basta: é preciso **ordenar**. Duas intuições simples guiam a nota:

- **TF (term frequency, frequência do termo):** se a palavra aparece mais vezes no documento, ele provavelmente trata do assunto.
- **IDF (inverse document frequency, frequência inversa nos documentos):** palavras raras valem mais que comuns. "Trilha" aparece em 1 de 5 documentos; "de" aparece em quase todos e não ajuda a distinguir nada.

O **TF-IDF** multiplica as duas. O **BM25** (Best Match 25) é a evolução usada por padrão no Lucene, a biblioteca por baixo do Elasticsearch e do OpenSearch, e corrige dois defeitos do TF-IDF [3]:

1. **Saturação do TF.** O documento 5 repete "corrida" três vezes, mas isso não o torna três vezes mais relevante. No BM25, os primeiros acertos pesam muito, e os seguintes pesam cada vez menos. Um parâmetro, `k1`, controla essa curva (padrão 1,2).
2. **Normalização pelo tamanho.** Um documento curto que contém o termo é, em geral, mais focado do que um longo que o menciona de passagem. Um parâmetro, `b`, controla o quanto o tamanho do documento pesa (padrão 0,75) [4].

Em termos aproximados, a nota de um documento para uma consulta é a soma, sobre cada termo, de: IDF do termo × uma fração que cresce com o TF, mas satura, e encolhe quando o documento é maior que a média.

Veja a busca "tênis corrida leve" nos cinco documentos (valores calculados pelo código da seção seguinte):

```
doc 1 nota 1.95  | tênis de corrida leve para corrida de rua
doc 5 nota 1.34  | tênis de corrida de corrida de corrida
doc 3 nota 1.02  | chinelo de praia leve
doc 2 nota 0.68  | tênis casual branco
doc 4 nota 0.45  | bota de couro para trilha e corrida de montanha
```

Leia o resultado: o doc 1 vence por conter os **três** termos. O doc 5 repete "corrida" mais vezes, mas só tem dois termos da consulta e, por causa da saturação, as repetições valem pouco. O doc 3 ganha do doc 2 porque "leve" é mais rara que "tênis" (2 documentos contra 3), então tem IDF maior.

### Passo 4: o motor de busca (Elasticsearch e OpenSearch)

Na prática, você não implementa isso. Usa um motor: **Elasticsearch** ou **OpenSearch** (uma derivação de código aberto do Elasticsearch, mantida pela comunidade), ambos baseados no Lucene. Ele acrescenta o que falta para produção:

- **Documentos JSON** e um **mapeamento** (schema) que diz como cada campo é analisado.
- **Shards:** o índice é dividido em pedaços (veja [Particionamento e consistent hashing](02-particionamento.md)), cada um num nó, para escalar o volume e paralelizar a busca.
- **Réplicas:** cópias de cada shard, para tolerar falhas e atender leituras (veja [Replicação](01-replicacao.md)).
- **Consultas ricas:** filtros, faceta (contagem por categoria), busca por frase, tolerância a erros de digitação (`fuzzy`), destaque do trecho achado, sugestões.

Uma característica importante: a busca é **quase em tempo real** (near real-time). Quando você indexa um documento, ele fica visível só depois de um **refresh**, que cria um novo "segmento" pesquisável. Por padrão, o Elasticsearch faz um refresh a cada segundo, nos índices que receberam buscas recentemente [5]. Ou seja, uma busca feita 200 ms depois de gravar pode não achar o documento novo. Isso é consistência eventual, a mesma ideia de [CAP, PACELC e modelos de consistência](03-cap-e-consistencia.md).

### Passo 5: sincronizar o banco com o índice

O índice de busca raramente é a fonte da verdade. A fonte é o banco de dados (PostgreSQL, por exemplo), e o índice é uma **cópia derivada**, otimizada para busca. O problema: como manter as duas em sintonia? Quatro abordagens, da mais simples à mais robusta:

1. **Escrita dupla na aplicação.** O código grava no banco e depois chama o motor de busca. É simples, mas se a segunda chamada falhar, as duas bases divergem, e não há transação que cubra as duas (veja [Transações e níveis de isolamento](06-transacoes-e-isolamento.md)).
2. **Reindexação periódica.** Um job lê tudo (ou o que mudou desde a última vez, com uma coluna `atualizado_em`) e recarrega o índice. Barato e robusto, mas com atraso de minutos a horas.
3. **Fila de eventos.** Cada mudança no banco publica um evento numa fila, e um consumidor atualiza o índice. Para não perder eventos, se usa o padrão **outbox**: o evento é gravado no próprio banco, na mesma transação da mudança, e um processo o repassa para a fila [6]. O consumidor deve ser **idempotente** (aplicar o mesmo evento duas vezes dá o mesmo resultado), porque a entrega pode se repetir (veja [Filas, pub/sub e eventos](04-filas-e-eventos.md)).
4. **CDC (Change Data Capture, captura de mudanças).** Uma ferramenta como o Debezium lê o log de transações do banco e transforma cada mudança em evento, sem mexer no código da aplicação [7].

<!-- diagrama: banco-para-indice — fluxo da esquerda para a direita: "API grava pedido no PostgreSQL" → "log de transações / tabela outbox" → "Debezium (CDC)" → "tópico/fila de eventos" → "consumidor idempotente" → "índice no Elasticsearch (3 shards, 1 réplica)". Em dourado, o atraso total estimado "~1 a 3 s" até o documento aparecer na busca. Embaixo, uma seta tracejada de volta: "reindexação completa noturna corrige divergências". -->

Kleppmann trata a manutenção de índices derivados, como o de busca, a partir de um fluxo de mudanças do banco [8]. Uma boa prática é combinar métodos: eventos para o fluxo normal e uma reindexação completa ocasional (ou **reconciliação**) para corrigir qualquer divergência que escapou. Ao reindexar, crie um índice novo e troque um **alias** quando ele estiver pronto, em vez de apagar o antigo; assim não há tempo fora do ar.

### Quando o banco já basta

Muitos bancos têm busca de texto embutida. O PostgreSQL tem `tsvector` e índices GIN, que são índices invertidos. Para buscas simples em dezenas de milhares de linhas, isso evita operar um cluster novo e elimina a sincronização. Um motor dedicado compensa com ranking refinado, facetas, volume grande ou muito tráfego.

## Na prática

### Sem código

Abra a busca de um site que você usa (uma loja, o Google Drive, a documentação de uma ferramenta). Teste: digite uma palavra com erro de digitação ("tênsi"); a busca ainda acha? Digite uma palavra no plural e no singular; os resultados são parecidos? Digite uma frase longa; o primeiro resultado contém todas as palavras? Você está vendo o analisador, o fuzzy e o ranking.

### Com código

O programa abaixo monta o índice invertido dos cinco documentos e implementa o BM25 com `k1 = 1,2` e `b = 0,75`. Você vai ver as listas de postagens e o ranking para "tênis corrida leve".

```python
import math, re
from collections import defaultdict, Counter

docs = {
 1: "tênis de corrida leve para corrida de rua",
 2: "tênis casual branco",
 3: "chinelo de praia leve",
 4: "bota de couro para trilha e corrida de montanha",
 5: "tênis de corrida de corrida de corrida",   # repete muito a palavra
}
def tokens(t): return re.findall(r"\w+", t.lower())     # tokenização simples

# Índice invertido: palavra -> {doc: quantas vezes aparece}
indice = defaultdict(dict)
for d, t in docs.items():
    for palavra, n in Counter(tokens(t)).items():
        indice[palavra][d] = n
print("índice invertido (trecho):")
for p in ("corrida", "tênis", "leve", "trilha"):
    print(f"  {p!r:10} -> {indice[p]}")

# BM25 (k1=1,2; b=0,75)
N = len(docs)
tam = {d: len(tokens(t)) for d, t in docs.items()}      # tamanho de cada documento
med = sum(tam.values()) / N                              # tamanho médio
def idf(p):
    n = len(indice[p])                                   # em quantos docs o termo aparece
    return math.log(1 + (N - n + 0.5) / (n + 0.5))       # termo raro vale mais
def bm25(consulta, k1=1.2, b=0.75):
    nota = defaultdict(float)
    for p in tokens(consulta):
        for d, f in indice.get(p, {}).items():           # só visita docs que têm o termo
            nota[d] += idf(p) * f * (k1 + 1) / (f + k1 * (1 - b + b * tam[d] / med))
    return sorted(nota.items(), key=lambda x: -x[1])

print("\nbusca: 'tênis corrida leve'")
for d, s in bm25("tênis corrida leve"):
    print(f"  doc {d} nota {s:.2f}  | {docs[d]}")
```

Saída:

```
índice invertido (trecho):
  'corrida'  -> {1: 2, 4: 1, 5: 3}
  'tênis'    -> {1: 1, 2: 1, 5: 1}
  'leve'     -> {1: 1, 3: 1}
  'trilha'   -> {4: 1}

busca: 'tênis corrida leve'
  doc 1 nota 1.95  | tênis de corrida leve para corrida de rua
  doc 5 nota 1.34  | tênis de corrida de corrida de corrida
  doc 3 nota 1.02  | chinelo de praia leve
  doc 2 nota 0.68  | tênis casual branco
  doc 4 nota 0.45  | bota de couro para trilha e corrida de montanha
```

Note a linha `for d, f in indice.get(p, {}).items()`: o código só olha os documentos que contêm o termo, e esse é o ganho do índice invertido sobre ler tudo. Esta é uma versão didática da fórmula do BM25; o Lucene usa uma variante equivalente em essência, com detalhes de arredondamento diferentes [3][4].

> ⚠ Precisa de Elasticsearch ou OpenSearch rodando. Consulta conferida com a documentação oficial, mas não executada.

No Elasticsearch, a mesma busca é uma requisição JSON (`GET produtos/_search`):

```json
{
  "query": {
    "match": { "descricao": "tênis corrida leve" }
  }
}
```

O `match` aplica o analisador do campo à consulta e ordena por BM25.

## Decisões e trade-offs

- **Busca no banco ou motor dedicado?** Comece pela busca de texto embutida no banco quando o volume e a qualidade exigida forem modestos. Migre quando precisar de ranking refinado, facetas, escala ou latência baixa sob alto tráfego.
- **Frescor ou custo.** Refresh mais frequente deixa o documento visível mais rápido, mas gera mais segmentos pequenos e mais trabalho de mesclagem. Para cargas pesadas de indexação, aumentar o intervalo de refresh é uma otimização comum.
- **Número de shards.** Poucos limitam o paralelismo; muitos pequenos gastam memória e atrapalham. Mudar o número de shards depois exige reindexar, então planeje com folga.
- **Palavras ou significado.** BM25 casa palavras exatas, e "sapato esportivo" pode não achar "tênis". Busca vetorial (embeddings) encontra significado semelhante, mas é mais cara e pior em termos raros e códigos. Muitos sistemas combinam as duas (veja o tópico de RAG sobre busca híbrida).

## Erros comuns

- Usar `LIKE '%termo%'` em tabelas grandes e esperar que o banco aguente.
- Tratar o índice como fonte da verdade. Se ele for perdido ou corrompido, você precisa poder reconstruí-lo a partir do banco.
- Escrever no banco e no índice em dois passos, sem tratar a falha do segundo.
- Esquecer o atraso de refresh e fazer testes automáticos que gravam e buscam de imediato, falhando de forma intermitente.
- Aplicar analisadores diferentes na indexação e na consulta.
- Apagar o índice antigo antes de o novo estar pronto, em vez de trocar por alias.

## Resumo para fixar

- Índice invertido mapeia cada termo à lista de documentos que o contêm; por isso a busca não lê tudo.
- O analisador (tokenização, minúsculas, stemming) precisa ser o mesmo na indexação e na consulta.
- BM25 ordena por relevância: termos raros pesam mais, as repetições saturam e documentos longos são normalizados.
- Elasticsearch e OpenSearch, baseados em Lucene, dividem o índice em shards e réplicas, e a busca é quase em tempo real.
- O índice é uma cópia derivada: sincronize com eventos, outbox ou CDC, e reconcilie de vez em quando.
- Nem toda busca precisa de um motor: a busca de texto do banco resolve muitos casos.

## Para ir além

- **Segmentos e mesclagem.** O Lucene grava segmentos imutáveis e os mescla em segundo plano; apagar um documento só o marca como removido até a mesclagem.
- **Parâmetros do BM25.** `k1 = 1,2` e `b = 0,75` valem para a maioria dos casos; ajustar exige consultas de teste e uma métrica de relevância [4].
- **Fuzzy e n-gramas.** Tolerância a erros usa distância de edição; autocompletar costuma usar edge n-grams (prefixos indexados).
- **Paginação profunda.** Pedir a página 10.000 é caro em índices distribuídos; prefira `search_after` a um `from/size` grande.

## Como estudar

1. Leia o capítulo sobre índice invertido num livro de recuperação de informação [2], ou o artigo do Elastic sobre o BM25 [3].
2. Leia a página de análise de texto da documentação do Elasticsearch [1].
3. Exercício: rode o código deste tópico e adicione dois documentos seus. Antes de rodar, preveja o ranking. Resultado esperado: documentos com mais termos da consulta e termos mais raros no topo; repetições do mesmo termo ajudando cada vez menos.

## Vídeos para estudar

- **"Inverted Index - The Data Structure Behind Search Engines"**, canal Arpit Bhayani, cerca de 15 minutos, em inglês. Explica o índice invertido e como ele sustenta os motores de busca. Serve a quem quer entender a estrutura com calma. https://www.youtube.com/watch?v=iHHqnyThrqE
- **"Elasticsearch: Entendendo o ecossistema e o inverted index"**, canal Waldemar Neto - Dev Lab, cerca de 15 minutos, em português. Apresenta o ecossistema do Elasticsearch e o índice invertido. Serve a quem prefere português. https://www.youtube.com/watch?v=TMxO2cNeOe8
- **"Elasticsearch in 10 minutes: The Ultimate Search & Analytics Engine?"**, canal ByteMonk, cerca de 9 minutos, em inglês. Visão geral rápida do Elasticsearch. Serve como panorama antes da documentação. https://www.youtube.com/watch?v=6k6-OeWZTYY

## Conecta com

- [Bancos de dados: SQL, NoSQL e índices](../01-junior/04-bancos-de-dados.md): o índice B-tree e por que ele não resolve busca de texto.
- [Particionamento e consistent hashing](02-particionamento.md): como os shards dividem um índice.
- [Replicação](01-replicacao.md): réplicas dos shards.
- [CAP, PACELC e modelos de consistência](03-cap-e-consistencia.md): o atraso entre gravar e buscar é consistência eventual.
- [Filas, pub/sub e eventos](04-filas-e-eventos.md): o canal que leva as mudanças do banco ao índice.
- [Busca híbrida: BM25 e vetores](../../02-rag/06-busca-hibrida-bm25.md): BM25 ao lado de embeddings em sistemas de IA.
- [Vector database](../../02-rag/02-vector-database.md): a outra metade da busca moderna.

## Fontes

1. "Text analysis", documentação do Elasticsearch, Elastic. https://www.elastic.co/guide/en/elasticsearch/reference/current/analysis.html
2. Manning, Raghavan e Schütze, *Introduction to Information Retrieval*, cap. 1 (índice invertido), Stanford. https://nlp.stanford.edu/IR-book/
3. "Practical BM25, Part 2: The BM25 Algorithm and its Variables", Elastic. https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables
4. "Similarity module" (parâmetros `k1` e `b` do BM25), documentação do Elasticsearch, Elastic. https://www.elastic.co/guide/en/elasticsearch/reference/current/index-modules-similarity.html
5. "Near real-time search", documentação do Elasticsearch, Elastic. https://www.elastic.co/guide/en/elasticsearch/reference/current/near-real-time.html
6. Chris Richardson, "Pattern: Transactional outbox", microservices.io. https://microservices.io/patterns/data/transactional-outbox.html
7. Debezium, tutorial (captura de mudanças a partir do log do banco). https://debezium.io/documentation/reference/stable/tutorial.html
8. Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 (stream processing e manutenção de sistemas derivados). https://dataintensive.net/
