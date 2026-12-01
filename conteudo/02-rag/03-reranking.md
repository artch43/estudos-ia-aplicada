---
titulo: Reranking
etapa: 02 · RAG
ordem: 3
resumo: "Reranking é a segunda triagem: um modelo mais cuidadoso reordena os candidatos da busca para que só os melhores cheguem à IA."
tempo_leitura: 13 min
atualizado_em: 2026-11-29
video: videos/02-rag/reranking.mp4
---

## Em um parágrafo

Reranking (reordenação) é uma segunda passada: <mark>a busca rápida traz dezenas de candidatos, e um modelo mais preciso lê cada um junto com a pergunta e reordena</mark>, para que só os melhores sejam usados. Pense numa seleção de emprego. Primeiro, um filtro automático separa 50 currículos que parecem adequados (rápido, mas grosseiro). Depois, uma pessoa lê com atenção cada um desses 50 e escolhe os 5 melhores (lento, mas cuidadoso). O reranker é essa pessoa.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do reranking: a busca rápida traz de 30 a 100 candidatos; o cross-encoder lê pergunta e trecho juntos e dá uma nova nota; só os 3 a 10 melhores vão ao modelo."><defs><marker id="seta-reranking" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pergunta</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">do usuário</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-reranking)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Busca rápida</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">bi-encoder</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-reranking)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Candidatos</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">30 a 100</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-reranking)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">busque muitos</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Cross-encoder</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">lê os dois juntos</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-reranking)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">preciso, mas caro</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">para o corpus todo</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Melhores</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">3 a 10 ao modelo</text></svg></figure>

## Por que isso importa

A busca vetorial calcula o vetor da pergunta e o de cada trecho separadamente, e compara os dois. <mark>Resumir um texto inteiro em um vetor perde nuances</mark>. O resultado comum: o trecho certo está entre os 30 primeiros, mas não entre os 5 primeiros.

<mark>Se você entregar só 5 à IA, ela responde sem a informação</mark>. Se entregar 30, gasta mais tokens (mais dinheiro) e a IA se perde em texto irrelevante.

Exemplo: a pergunta é "Posso cancelar depois de 30 dias?". A busca devolve no topo trechos sobre cancelamento em geral e, mais abaixo, o trecho que fala do "prazo de 30 dias". Um reranker, que lê pergunta e trecho juntos, sobe esse trecho para o primeiro lugar. Mais adiante você vai ver isso acontecer num teste real.

## Como funciona

A documentação do Sentence-Transformers descreve o padrão "retrieve and re-rank" ("buscar e reordenar") em duas etapas [3]: um recuperador eficiente, que tem de lidar com coleções de milhões de textos, e um reranker mais lento e mais preciso, que só olha a lista curta que o primeiro devolveu.

### Etapa 1: bi-encoder (a triagem rápida)

Um bi-encoder transforma pergunta e documentos em vetores **separadamente**, e depois compara os vetores. Os vetores dos documentos são calculados uma vez, na indexação. Por isso é rápido, mesmo com milhões de textos. É o que acontece na [Busca vetorial](05-busca-vetorial.md). O Sentence-Transformers observa que a primeira etapa também pode ser uma busca lexical (como o Elasticsearch), que porém não pega sinônimos e siglas como a semântica pega. Na prática, você pode usar as duas: veja [Busca híbrida (BM25)](06-busca-hibrida-bm25.md).

### Etapa 2: cross-encoder (a leitura cuidadosa)

Um cross-encoder passa pergunta e candidato **juntos**, como um único texto, pelo modelo e devolve uma nota de relevância. Como a atenção do modelo enxerga os dois textos ao mesmo tempo, ele percebe detalhes que o vetor perdeu. O preço: precisa rodar uma vez para cada par (pergunta, candidato), e não dá para guardar nada pronto de antemão. Por isso serve só para a lista curta.

A Voyage diz o mesmo: <mark>rerankers são cross-encoders caros demais para rodar no corpus inteiro</mark>, e devem ser aplicados sobre candidatos vindos de uma busca por embedding, BM25 ou TF-IDF [2].

![Duas colunas para a pergunta "Posso cancelar depois de 30 dias?". No bi-encoder, pergunta e trechos viram vetores separados e são comparados: "O cancelamento pode ser feito a qualquer momento, sem multa." fica em 1º (0,55) e "Reembolso integral só é possível em até 30 dias..." em 3º (0,495). No cross-encoder, pergunta e trecho entram juntos num único modelo, que dá uma nota por par: o trecho dos 30 dias sobe para 1º (0,913) e o do cancelamento cai para 2º (-2,809).](./img/rerank-bi-vs-cross.png)

### O funil completo, passo a passo

1. **Buscar muitos.** A busca (vetorial, BM25 ou as duas) traz, digamos, 50 candidatos. Isso leva milissegundos.
2. **Montar pares.** Para cada candidato, forma-se o par (pergunta, texto do candidato).
3. **Dar nota.** O reranker lê cada par e devolve uma nota de relevância.
4. **Reordenar.** Você ordena os candidatos pela nota, do maior para o menor.
5. **Cortar.** Você fica com os 3 a 10 melhores, que vão para o prompt.

```
pergunta -> busca (vetorial + BM25) -> 50 candidatos -> reranker -> 5 melhores -> IA
             milissegundos                               mais lento
```

### Um exemplo trabalhado

Veja uma lista de 5 trechos de um manual inventado e a pergunta "Posso cancelar depois de 30 dias?". Foram usados o bi-encoder `paraphrase-multilingual-MiniLM-L12-v2` e o cross-encoder `cross-encoder/mmarco-mMiniLMv2-L12-H384-v1`, ambos via `sentence-transformers` 6.3.0. Resultado do bi-encoder (nota de cosseno, de 1 para o mais parecido):

```
BI-ENCODER:
0.55 O cancelamento pode ser feito a qualquer momento, sem multa.
0.515 Para cancelar a assinatura, acesse Configurações e clique em Encerrar
0.495 Reembolso integral só é possível em até 30 dias após a compra do plano
0.386 Cancelamento de pedidos de produtos físicos segue a política de devolu
0.093 A senha pode ser trocada em Configurações > Segurança.
```

O trecho que realmente responde (o prazo de 30 dias para reembolso do plano anual) ficou em **terceiro**. Os dois primeiros falam de cancelamento em geral: têm as mesmas palavras e o mesmo assunto da pergunta, mas não respondem ao prazo. Agora o cross-encoder, sobre os mesmos 5 trechos:

```
CROSS-ENCODER:
0.913 Reembolso integral só é possível em até 30 dias após a compra do plano
-2.809 O cancelamento pode ser feito a qualquer momento, sem multa.
-4.717 Cancelamento de pedidos de produtos físicos segue a política de devolu
-5.173 A senha pode ser trocada em Configurações > Segurança.
-6.323 Para cancelar a assinatura, acesse Configurações e clique em Encerrar
```

O trecho certo subiu para o **primeiro** lugar, com nota bem acima dos outros. O trecho de "como cancelar", que era o segundo no bi-encoder, caiu para o último: ele é sobre o *como*, e a pergunta é sobre o *prazo*. É um exemplo pequeno, escolhido para ilustrar; ele mostra o mecanismo, não quanto o reranking ajuda na média (isso você mede nos seus dados).

Repare em outra coisa: as notas do cross-encoder vão de `0.913` a `-6.323`. Elas não estão entre 0 e 1. A documentação do Sentence-Transformers fala em nota entre 0 e 1 [3], mas neste modelo, rodado com a configuração padrão, a saída veio como um número sem escala fixa. Cada modelo tem a sua escala. Use a nota **para ordenar**, e se for usar como limiar, calibre com dados seus.

### O que o reranker devolve

Nas APIs de reranking comerciais, para cada candidato: o índice (posição dele na lista que você mandou) e uma nota de relevância, em ordem decrescente. As duas devolvem a lista em `results` [1][2]. A nota serve para ordenar. Não trate como probabilidade de estar certo.

### Quanto ajuda?

No estudo da Anthropic sobre Contextual Retrieval, juntar reranking aos embeddings e BM25 contextuais reduziu a taxa de falha dos 20 melhores trechos de 2,9% para 1,9% [4]. É o resultado deles; valide nos seus dados.

![Funil ilustrativo do reranking: 50 candidatos vindos da busca, em milissegundos, entram no reranker, que dá nota a cada par (pergunta, trecho) e deixa passar os 5 melhores para o prompt. Abaixo, o exemplo de 5 trechos: o trecho "Reembolso em até 30 dias" sobe da 3ª posição (ordem do bi-encoder) para a 1ª (ordem do reranker).](./img/rerank-funil.png)

## Na prática

### Sem código

Faça o reranking no papel e depois com um chat. Escreva uma pergunta (por exemplo, "Posso cancelar depois de 30 dias?") e cinco frases curtas de um manual inventado, das quais só uma responde de fato. Primeiro, ordene as frases só pelas palavras que repetem a pergunta, como faria a triagem rápida. Anote a posição da frase que responde.

Depois cole a pergunta e as cinco frases num chat (como o claude.ai) e peça: "Ordene estas frases da que melhor responde à pergunta para a que menos responde". Compare as duas ordens: o trecho que responde sobe? Esse é o papel do reranker.

### Com código

#### 1. Reranker local (open source)

O código abaixo roda o exemplo de cima. A função recebe a pergunta e uma lista de textos e devolve os melhores com suas notas. O `CrossEncoder` baixa o modelo do Hugging Face na primeira vez. Você verá uma lista de pares (texto, nota), do mais para o menos relevante. A saída é a mostrada acima.

```python
# pip install sentence-transformers
from sentence_transformers import CrossEncoder

# modelo multilíngue pequeno, treinado em MS MARCO traduzido
ce = CrossEncoder("cross-encoder/mmarco-mMiniLMv2-L12-H384-v1")

def rerank_local(pergunta: str, candidatos: list[str], n: int = 5):
    # cada par (pergunta, candidato) entra junto no modelo
    notas = ce.predict([(pergunta, c) for c in candidatos])
    # ordena do maior para o menor e fica com os n melhores
    ordem = sorted(range(len(candidatos)), key=lambda i: -notas[i])[:n]
    return [(candidatos[i], float(notas[i])) for i in ordem]
```

Como referência de tempo: com este modelo pequeno, num Mac e documentos de cerca de 40 tokens, 100 pares levaram cerca de 0,13 s. É um modelo pequeno e textos curtos: com modelos maiores e trechos longos o tempo cresce. Meça no seu ambiente.

#### 2. Cohere Rerank (API)

A sintaxe dos dois códigos de API desta seção vem da documentação da Cohere e da Voyage [1][2]. O código da Cohere recebe a pergunta e uma lista de textos e devolve os `n` melhores, cada um com posição original e nota.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
# pip install cohere
import cohere
co = cohere.ClientV2()   # lê a chave CO_API_KEY do ambiente

def rerank_cohere(pergunta: str, candidatos: list[str], n: int = 5):
    r = co.rerank(
        model="rerank-v5.0-pro",
        query=pergunta,
        documents=candidatos,   # lista de textos
        top_n=n,                # quantos manter
    )
    # item.index = posição do texto na sua lista; item.relevance_score = nota
    return [(item.index, item.relevance_score) for item in r.results]
```

Para dados estruturados (por exemplo, produtos com campos), a Cohere recomenda formatar cada documento como texto YAML, para o reranker enxergar os campos [1].

#### 3. Voyage rerank (API)

Segundo a documentação, a Voyage tem os modelos `rerank-3` (maior precisão, recomendado para a maioria das aplicações) e `rerank-3-lite` (mais rápido e barato) [2].

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
# pip install voyageai
import voyageai
vo = voyageai.Client()   # lê VOYAGE_API_KEY

def rerank_voyage(pergunta: str, candidatos: list[str], k: int = 5):
    r = vo.rerank(pergunta, candidatos, model="rerank-3", top_k=k)
    return [(x.index, x.relevance_score, x.document) for x in r.results]
```

A Voyage também publica um limite de tokens por requisição. Perguntas longas com muitos candidatos estouram esse teto mais rápido do que parece. Preços mudam: consulte as páginas oficiais.

#### 4. Juntando tudo na consulta

Aqui `busca_hibrida` é a função que você criou no tópico de busca híbrida (não definida aqui):

```python
def recuperar(pergunta):
    candidatos = busca_hibrida(pergunta, k=50)        # 50 candidatos, cada um com seu texto
    textos = [c["texto"] for c in candidatos]
    melhores = rerank_voyage(pergunta, textos, k=5)   # reordena e fica com 5
    return [candidatos[i] for i, _, _ in melhores]    # só estes vão para o prompt
```

## Decisões e trade-offs

- **Quando usar:** <mark>quando o trecho certo costuma estar no top 20 a 50, mas não no top 5</mark>. Meça antes.
- **Quantos candidatos:** a Voyage aceita até 1.000, mas custo e latência crescem. A Anthropic usou 150 candidatos e 20 finais no estudo dela; o Sentence-Transformers usa cerca de 100 no exemplo [2][3][4]. Um começo comum é 30 a 100 candidatos e 3 a 10 finais, mas isso é uma hipótese a ajustar medindo.
- **Custo e latência:** é uma chamada extra por pergunta, no caminho do usuário. Compare com o custo de mandar mais trechos à IA.
- **Versões "lite" e "fast":** mais baratas e rápidas; a Voyage descreve a `rerank-3-lite` como otimizada para latência e custo.
- **Português:** a Cohere informa que os modelos são treinados para mais de 100 idiomas e que o desempenho pode variar por idioma [1]. Teste no seu caso. O modelo local do exemplo é multilíngue.
- **Alternativa local:** um cross-encoder open source (via Sentence-Transformers) evita enviar dados a terceiros, mas você opera o modelo.
- **Alternativa em SQL:** o README do pgvector sugere, para juntar busca por palavras e vetorial, Reciprocal Rank Fusion ou um cross-encoder [5]. RRF é mais simples; o reranker é mais preciso e mais caro.
- **Reranking não conserta recall:** <mark>ele só reordena o que recebe</mark>. Se o trecho certo nem veio entre os candidatos, não há o que subir.

## Erros comuns

- Rerankar poucos candidatos (como 5): não há o que reordenar.
- Descartar a ordem original sem comparar antes e depois.
- Usar um limiar fixo de nota sem calibrar: as notas mudam de escala entre modelos (no exemplo, de 0,9 a -6,3).
- Mandar trechos sem título ou seção, que ajudariam a decidir.
- Estourar o limite de tokens da requisição com perguntas longas e muitos candidatos.

## Resumo para fixar

- Reranking é uma segunda passada: busca rápida (bi-encoder) traz muitos candidatos, e um cross-encoder lê pergunta e trecho juntos e reordena.
- O cross-encoder é mais preciso porque vê os dois textos ao mesmo tempo, mas é caro demais para o corpus inteiro.
- No exemplo, o trecho certo estava em 3º no bi-encoder e foi para 1º no cross-encoder.
- Busque muitos (30 a 100), entregue poucos (3 a 10) e meça o antes e o depois.
- A nota do reranker serve para ordenar, não é probabilidade, e a escala muda de modelo para modelo.
- Reranking não resolve busca que não trouxe o trecho certo entre os candidatos.

## Para ir além

- **Modelos da Cohere.** Os atuais são `rerank-v5.0-pro` e `rerank-v5.0-fast`; também há a v4.0, o `rerank-v3.5` e a linha 3.0, com um modelo só para inglês e um multilíngue [1].
- **Campos da resposta.** A Cohere devolve `results` com `index` e `relevance_score`; a Voyage devolve `results` com `index`, `document` e `relevance_score`, mais `total_tokens` [1][2].
- **Limites da Voyage.** Contexto de 32 mil tokens, até 1.000 documentos por chamada, `top_k` opcional (se omitido, devolve todos) e `truncation` como `True` por padrão, cortando entradas maiores em vez de dar erro [2][6].
- **Limite de tokens por requisição.** É (tokens da pergunta × número de documentos) + soma dos tokens dos documentos, com teto de 600 mil para o `rerank-3` [2].
- **Resultado completo da Anthropic.** O reranking levou a queda total de 67% sobre o ponto de partida de 5,7%; os autores buscaram 150 candidatos e ficaram com 20, para equilibrar precisão, latência e custo [4].

## Como estudar

1. Leia a página do Sentence-Transformers sobre retrieve and re-rank e a documentação de um reranker (Cohere ou Voyage) [1][2][3].
2. Rode o código local da seção "Na prática" no seu computador. Resultado esperado: o trecho dos 30 dias em primeiro, com nota bem acima dos demais.
3. Pegue 10 perguntas do seu projeto, rode a busca com k=50 e anote a posição do trecho correto.
4. Aplique um reranker e anote a nova posição. Conte quantas vezes o trecho certo entrou no top 5 antes e depois.

## Vídeos para estudar

- **"Reranking in RAG Explained: Cross-Encoder Rerankers, Visually"**, canal LeevaExplains, cerca de 3 minutos, em inglês. Explica de forma visual os rerankers cross-encoder em RAG. Para uma primeira visão rápida. https://www.youtube.com/watch?v=69y-4XQZoKA
- **"Do Reranking Models Actually Improve RAG?"**, canal Adam Lucek, cerca de 32 minutos, em inglês. Investiga se modelos de reranking melhoram RAG. Para quem quer ver a pergunta "vale a pena?" tratada com calma. https://www.youtube.com/watch?v=7ZU85v4Kt-Y

## Conecta com

- [Busca vetorial](05-busca-vetorial.md)
- [Busca híbrida (BM25)](06-busca-hibrida-bm25.md)
- [Chunking](01-chunking.md)
- [Vector database](02-vector-database.md)
- [Citações](07-citacoes.md)
- [Métricas de retrieval](../04-evals/04-metricas-de-retrieval.md): como medir se o trecho certo subiu no ranking.

## Fontes

1. Cohere. "Rerank overview". https://docs.cohere.com/docs/rerank-overview (roadmap)
2. Voyage AI. "Rerankers". https://docs.voyageai.com/docs/reranker (roadmap)
3. Sentence-Transformers. "Retrieve & Re-Rank". https://www.sbert.net/examples/applications/retrieve_rerank/README.html
4. Anthropic. "Introducing Contextual Retrieval". https://www.anthropic.com/research/contextual-retrieval
5. pgvector. README do projeto (seção "Hybrid search"). https://github.com/pgvector/pgvector
6. Claude Docs. "Embeddings" (lista de rerankers Voyage). https://platform.claude.com/docs/en/build-with-claude/embeddings
