---
titulo: Reranking
etapa: 02 · RAG
ordem: 3
resumo: "Reranking é a segunda triagem: um modelo mais cuidadoso reordena os candidatos da busca para que só os melhores cheguem à IA."
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

Reranking (reordenação) é uma segunda passada: a busca rápida traz dezenas de candidatos, e um modelo mais preciso lê cada um junto com a pergunta e reordena, para que só os melhores sejam usados.

Pense numa seleção de emprego. Primeiro, um filtro automático separa 50 currículos que parecem adequados (rápido, mas grosseiro). Depois, uma pessoa lê com atenção cada um desses 50 e escolhe os 5 melhores (lento, mas cuidadoso). O reranker é essa pessoa.

## Por que isso importa

A busca vetorial calcula o vetor da pergunta e o de cada trecho separadamente, e compara. Resumir um texto inteiro em um vetor perde nuances. O resultado comum: o trecho certo está entre os 30 primeiros, mas não entre os 5 primeiros.

Se você entregar só 5 à IA, ela responde sem a informação. Se entregar 30, gasta mais tokens (mais dinheiro) e a IA se perde em texto irrelevante.

Exemplo: a pergunta é "Posso cancelar depois de 30 dias?". A busca devolve no topo três trechos sobre cancelamento em geral e, na posição 14, o trecho que fala do "prazo de 30 dias". Um reranker, que lê pergunta e trecho juntos, sobe esse trecho para o primeiro lugar.

## Como funciona

A documentação do Sentence-Transformers descreve o padrão "retrieve and re-rank" ("buscar e reordenar") em duas etapas.

### Etapa 1: bi-encoder (a triagem rápida)

Um bi-encoder transforma pergunta e documentos em vetores separadamente, e depois compara. Os vetores dos documentos são calculados uma vez, na indexação. Por isso é rápido, mesmo com milhões de textos.

### Etapa 2: cross-encoder (a leitura cuidadosa)

Um cross-encoder recebe pergunta e candidato juntos, como um único texto, e devolve uma nota de relevância. Como "enxerga" os dois ao mesmo tempo, percebe detalhes que o vetor perdeu. O preço é que precisa rodar uma vez para cada par (pergunta, candidato), então só serve para a lista curta.

A Voyage diz isso claramente: rerankers são cross-encoders caros demais para rodar no corpus inteiro, e devem ser aplicados sobre candidatos vindos de busca por embedding, BM25 ou TF-IDF.

```
pergunta -> busca (vetorial + BM25) -> 50 candidatos -> reranker -> 5 melhores -> IA
             milissegundos                               centenas de ms
```

### O que o reranker devolve

Normalmente, para cada candidato: o índice (posição dele na lista que você mandou) e uma nota de relevância, em ordem decrescente. A nota serve para ordenar. Não trate como probabilidade de estar certo.

### Quanto ajuda?

No estudo da Anthropic sobre Contextual Retrieval, juntar reranking aos embeddings e BM25 contextuais reduziu a taxa de falha dos 20 melhores trechos de 2,9% para 1,9% (queda total de 67% sobre o ponto de partida de 5,7%). É o resultado deles; valide nos seus dados.

## Na prática

Dois provedores do roadmap. Os nomes de modelo vêm das documentações oficiais em nov/2026; confira antes de usar, pois mudam.

O código da Cohere abaixo recebe a pergunta e uma lista de textos e devolve os 5 melhores, cada um com posição original e nota. O `rerank-v5.0-pro` é um dos mais recentes listados (também existem `rerank-v5.0-fast`, v4.0, v3.5 e v3.0).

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

O da Voyage faz o mesmo. Os modelos são `rerank-3` e `rerank-3-lite`, com contexto de 32 mil tokens e até 1.000 documentos por chamada, segundo a documentação.

```python
# pip install voyageai
import voyageai
vo = voyageai.Client()   # lê VOYAGE_API_KEY

def rerank_voyage(pergunta: str, candidatos: list[str], k: int = 5):
    r = vo.rerank(pergunta, candidatos, model="rerank-3", top_k=k)
    return [(x.index, x.relevance_score, x.document) for x in r.results]
```

Juntando tudo na consulta (aqui `busca_hibrida` é a função que você criou no tópico de busca híbrida):

```python
def recuperar(pergunta):
    candidatos = busca_hibrida(pergunta, k=50)        # 50 candidatos, cada um com seu texto
    textos = [c["texto"] for c in candidatos]
    melhores = rerank_voyage(pergunta, textos, k=5)   # reordena e fica com 5
    return [candidatos[i] for i, _, _ in melhores]    # só estes vão para o prompt
```

Para dados estruturados (por exemplo, produtos com campos), a Cohere recomenda formatar cada documento como texto YAML, para o reranker enxergar os campos.

## Decisões e trade-offs

- **Quando usar:** quando o trecho certo costuma estar no top 20 a 50, mas não no top 5. Meça antes.
- **Quantos candidatos:** a Voyage aceita até 1.000, mas custo e latência crescem. Um começo comum é 30 a 100 candidatos e 3 a 10 finais; ajuste medindo.
- **Custo e latência:** é uma chamada extra por pergunta. Compare com o custo de mandar mais trechos à IA.
- **Versões "lite" e "fast":** mais baratas e rápidas, com precisão um pouco menor.
- **Português:** a Cohere informa que os modelos recentes são multilíngues (mais de 100 idiomas) e que o desempenho varia por idioma. Teste no seu caso.
- **Alternativa local:** um cross-encoder open source (via Sentence-Transformers) evita enviar dados a terceiros, mas você opera o modelo.

## Erros comuns

- Rerankar poucos candidatos (como 5): não há o que reordenar.
- Descartar a ordem original sem comparar antes e depois.
- Usar um limiar fixo de nota sem calibrar.
- Ignorar a latência extra no caminho do usuário.
- Esperar que o reranker conserte uma busca que nem trouxe o trecho certo entre os candidatos: ele só reordena o que recebe.
- Mandar trechos sem título ou seção, que ajudariam a decidir.

## Como estudar

1. Leia a página do Sentence-Transformers sobre retrieve and re-rank e a documentação de um reranker.
2. Pegue 10 perguntas do seu projeto, rode a busca com k=50 e anote a posição do trecho correto.
3. Aplique um reranker e anote a nova posição. Conte quantas vezes o trecho certo entrou no top 5 antes e depois.

## Conecta com

- [Busca vetorial](05-busca-vetorial.md)
- [Busca híbrida (BM25)](06-busca-hibrida-bm25.md)
- [Chunking](01-chunking.md)
- [Citações](07-citacoes.md)

## Fontes

1. Cohere. "Rerank overview". https://docs.cohere.com/docs/rerank-overview (roadmap)
2. Voyage AI. "Rerankers". https://docs.voyageai.com/docs/reranker (roadmap)
3. Sentence-Transformers. "Retrieve & Re-Rank". https://www.sbert.net/examples/applications/retrieve_rerank/README.html
4. Anthropic. "Introducing Contextual Retrieval". https://www.anthropic.com/research/contextual-retrieval
5. Claude Docs. "Embeddings" (lista de rerankers Voyage). https://platform.claude.com/docs/en/build-with-claude/embeddings
6. Pinecone. "What is Retrieval Augmented Generation (RAG)?". https://www.pinecone.io/learn/retrieval-augmented-generation/
