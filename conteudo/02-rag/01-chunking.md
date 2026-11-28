---
titulo: Chunking
etapa: 02 · RAG
ordem: 1
resumo: Chunking é dividir documentos em pedaços do tamanho certo para a busca achar o trecho exato que responde a pergunta.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Chunking é cortar um documento grande em pedaços menores (chamados de chunks, que em inglês quer dizer "pedaço") para que cada um possa ser guardado e encontrado separadamente.

Pense num livro de receitas. Se você quer saber como fazer brigadeiro, não quer ler o livro todo: quer ir direto à página certa. O chunking é o que cria essas "páginas" para o computador.

## Por que isso importa

Num sistema de RAG (a técnica que busca trechos de documentos para ajudar a IA a responder), cada pedaço de texto é transformado em um embedding: uma lista de números que representa o significado do texto, como se fosse o endereço dele num mapa de significados. Textos parecidos ficam em endereços próximos.

Agora imagine guardar um manual de 80 páginas como um único endereço. Esse endereço seria uma mistura de tudo: preços, cancelamento, nota fiscal. Quando alguém perguntar "qual o prazo de reembolso?", nenhum endereço "mistura" estará perto da pergunta.

O oposto também dá problema. Se você corta em pedaços minúsculos, uma frase como "o prazo é de 7 dias" fica separada da frase "para reembolso de plano anual". Sozinha, ela não diz de que prazo se trata.

Por isso o roadmap diz que o chunking é a decisão que mais afeta a qualidade da busca. O Pinecone resume o equilíbrio: pedaços menores (128 ou 256 tokens) capturam detalhes finos; pedaços maiores (512 ou 1024 tokens) guardam mais contexto. Token é o pedacinho de texto que o modelo lê, mais ou menos uma sílaba ou palavra curta.

## Como funciona

Primeiro a intuição: você quer pedaços que façam sentido sozinhos, como parágrafos ou seções, e não cortes no meio de uma ideia.

O fluxo todo é assim:

```
documento -> texto limpo -> chunker (corta) -> chunks -> embedding -> índice
```

### As estratégias, da mais simples à mais elaborada

| Estratégia | Como corta | Quando usar |
|---|---|---|
| Tamanho fixo | A cada N tokens | Ponto de partida. O Pinecone diz que na maioria dos casos é o melhor caminho para começar |
| Recursiva | Tenta cortar em parágrafo; se ainda ficar grande, em frase; depois em palavra | Texto corrido. É o padrão dos "splitters" (cortadores) do LangChain |
| Por estrutura | Segue títulos e seções de HTML, Markdown, etc. | Documentação, artigos, wikis |
| Semântica | Corta onde o assunto muda, medido por embeddings das frases | Experimental; mais cara |
| Contextual | Um modelo de IA escreve uma frase explicando de onde o pedaço veio | Quando o pedaço perde sentido isolado |

### Sobreposição (overlap)

Sobreposição é repetir o final de um pedaço no começo do seguinte. É como tirar uma foto panorâmica: as fotos se sobrepõem um pouco para nada ficar no corte. O Pinecone não fixa um valor; um começo comum é algo entre 10% e 20% do tamanho do pedaço, mas isso é uma hipótese a testar.

### Contextual Retrieval

Veja o pedaço "A receita cresceu 3% em relação ao trimestre anterior". De qual empresa? Qual trimestre? Sozinho, ele é inútil.

A técnica da Anthropic resolve isso pedindo a um modelo pequeno que escreva um contexto curto (em geral 50 a 100 tokens) e o cole na frente do pedaço antes de indexar. Nos testes da Anthropic, a taxa de falha ao buscar os 20 melhores pedaços caiu 35% só com embeddings contextuais e 49% somando a busca por palavras (BM25, assunto de outro tópico). Com reranking, a queda chegou a 67% (de 5,7% para 1,9%). São números do benchmark deles: meça nos seus dados.

Custa uma chamada de modelo por pedaço. Com prompt caching (o documento fica guardado e só o pedaço muda), a Anthropic estimou US$ 1,02 por milhão de tokens de documento num cenário específico (pedaços de 800 tokens, documentos de 8 mil). Confira o preço atual antes de planejar.

### Expansão de chunk

Uma ideia complementar: achar pelo pedaço pequeno (fácil de encontrar) e entregar ao modelo o pedaço mais os vizinhos (fácil de entender).

## Na prática

O código abaixo corta um texto em pedaços de cerca de 400 tokens com 60 de sobreposição e guarda de onde cada pedaço veio. Você verá uma lista de dicionários, cada um com id, documento, posição e texto.

```python
# pip install langchain-text-splitters tiktoken
from langchain_text_splitters import RecursiveCharacterTextSplitter

# Cria o cortador. O tiktoken só serve para MEDIR o tamanho em tokens.
splitter = RecursiveCharacterTextSplitter.from_tiktoken_encoder(
    encoding_name="cl100k_base",
    chunk_size=400,      # tamanho alvo de cada pedaço, em tokens
    chunk_overlap=60,    # quantos tokens se repetem entre pedaços vizinhos
    separators=["\n\n", "\n", ". ", " ", ""],  # onde preferir cortar: parágrafo, linha, frase...
)

def fazer_chunks(doc_id: str, titulo: str, texto: str) -> list[dict]:
    pedacos = splitter.split_text(texto)   # corta o texto
    return [
        {
            "id": f"{doc_id}#{i}",   # identificador único do pedaço
            "doc_id": doc_id,        # de qual documento veio (útil para citar)
            "titulo": titulo,
            "posicao": i,            # posição no documento (útil para pegar vizinhos)
            "texto": p,
        }
        for i, p in enumerate(pedacos)
    ]
```

Agora, o Contextual Retrieval. O código pede ao `claude-haiku-5-5` um contexto curto para um pedaço. O documento inteiro vai marcado com `cache_control` para ser reaproveitado entre os pedaços. Você recebe um texto curto, que deve ser colado antes do pedaço.

```python
import anthropic
client = anthropic.Anthropic()

def contexto_do_chunk(documento: str, chunk: str) -> str:
    r = client.messages.create(
        model="claude-haiku-5-5",   # modelo pequeno e barato, suficiente para esta tarefa
        max_tokens=150,
        messages=[{"role": "user", "content": [
            # o documento é igual para todos os pedaços, então fica em cache
            {"type": "text", "text": f"<documento>\n{documento}\n</documento>",
             "cache_control": {"type": "ephemeral"}},
            {"type": "text", "text":
             f"<chunk>\n{chunk}\n</chunk>\n"
             "Escreva um contexto curto que situe este trecho dentro do documento, "
             "para melhorar a busca. Responda só com o contexto."},
        ]}],
    )
    return r.content[0].text   # texto gerado pelo modelo

# O que será indexado: contexto + pedaço
# texto_final = contexto_do_chunk(doc, c["texto"]) + "\n\n" + c["texto"]
```

## Decisões e trade-offs

- **Tamanho:** comece entre 256 e 512 tokens e teste. O Pinecone recomenda criar índices com tamanhos diferentes e comparar usando perguntas reais.
- **Limite do modelo de embedding:** o pedaço não pode ser maior do que o modelo aceita.
- **Texto curto não precisa de chunking:** um FAQ com uma pergunta por item já está "cortado".
- **Estrutura vence contagem:** se o documento tem títulos, cortar por seção costuma ser melhor que cortar a cada N tokens.
- **Técnicas caras (semântica, contextual):** só valem se a medição mostrar ganho.
- **Quantos pedaços entregar:** no teste da Anthropic, 20 foram melhores que 5 ou 10. Com reranking, você busca muitos e entrega poucos.

## Erros comuns

- Cortar no meio de tabelas, listas, código ou frases.
- Indexar texto sujo de PDF (cabeçalhos e rodapés repetidos) sem limpar.
- Perder os metadados (documento, página, seção) e depois não conseguir citar a fonte.
- Escolher o tamanho "no olho" sem comparar variantes.
- Mudar o chunking e não reindexar tudo.
- Sobreposição exagerada, que gera pedaços quase duplicados nos resultados.

## Como estudar

1. Leia o artigo de chunking do Pinecone e o de Contextual Retrieval da Anthropic.
2. Pegue um documento seu de 20 a 30 páginas e escreva 10 perguntas cuja resposta você sabe onde está.
3. Gere pedaços de 128, 256 e 512 tokens, indexe cada versão separadamente e veja, para cada pergunta, em que posição o pedaço certo aparece. Anote qual tamanho vence.

## Conecta com

- [Embeddings](../01-fundamentos/08-embeddings.md)
- [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md)
- [Vector database](02-vector-database.md)
- [Busca híbrida (BM25)](06-busca-hibrida-bm25.md)
- [Citações](07-citacoes.md)

## Fontes

1. Pinecone. "Chunking strategies". https://www.pinecone.io/learn/chunking-strategies/ (roadmap)
2. Anthropic. "Introducing Contextual Retrieval". https://www.anthropic.com/research/contextual-retrieval (roadmap)
3. Pinecone. "What is Retrieval Augmented Generation (RAG)?". https://www.pinecone.io/learn/retrieval-augmented-generation/
4. Claude Docs. "Citations" (chunking de documentos e RAG chunks). https://platform.claude.com/docs/en/build-with-claude/citations
