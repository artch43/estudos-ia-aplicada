---
titulo: Chunking
etapa: 02 · RAG
ordem: 1
resumo: Chunking é dividir documentos em pedaços do tamanho certo para a busca achar o trecho exato que responde a pergunta.
tempo_leitura: 14 min
atualizado_em: 2026-11-28
---

## Em uma frase

Chunking é cortar um documento grande em pedaços menores (chamados de chunks, que em inglês quer dizer "pedaço") para que cada um possa ser guardado e encontrado separadamente.

Pense num livro de receitas. Se você quer saber como fazer brigadeiro, não quer ler o livro todo: quer ir direto à página certa. O chunking é o que cria essas "páginas" para o computador. E, como numa página de livro, o corte precisa fazer sentido: uma receita cortada ao meio, com os ingredientes numa página e o modo de preparo na outra, atrapalha mais do que ajuda.

## Por que isso importa

Num sistema de RAG (a técnica que busca trechos de documentos para ajudar a IA a responder), cada pedaço de texto é transformado em um embedding: uma lista de números que representa o significado do texto, como se fosse o endereço dele num mapa de significados. Textos parecidos ficam em endereços próximos. A busca então compara o endereço da pergunta com os endereços dos pedaços.

Agora imagine guardar um manual de 80 páginas como um único endereço. Esse endereço seria uma mistura de tudo: preços, cancelamento, nota fiscal. Quando alguém perguntar "qual o prazo de reembolso?", nenhum endereço "misturado" estará perto da pergunta.

O oposto também dá problema. Se você corta em pedaços minúsculos, uma frase como "o prazo é de 7 dias" fica separada de "para reembolso de plano anual". Sozinha, ela não diz de que prazo se trata.

O Pinecone resume o equilíbrio: pedaços menores (128 ou 256 tokens) guardam informação mais granular, e pedaços maiores (512 ou 1024 tokens) guardam mais contexto [1]. Token é o pedacinho de texto que o modelo lê, mais ou menos uma sílaba ou palavra curta (veja [Tokens](../01-fundamentos/01-tokens.md)).

Uma regra prática do mesmo artigo: um bom chunk faz sentido para um humano mesmo sem o texto ao redor [1].

"Mas hoje os modelos aceitam textos enormes. Por que não mandar o documento inteiro?" Em alguns casos você pode. A Anthropic diz que, se a base de conhecimento tem menos de 200 mil tokens (cerca de 500 páginas), dá para colocar tudo no prompt e pular o RAG, com prompt caching para ficar mais rápido e barato [2]. Mas o Pinecone lembra que entradas grandes aumentam latência e custo, e que o modelo pode se perder no meio do texto longo (o problema "lost in the middle") [1]. Para bases maiores, o RAG, e portanto o chunking, continua necessário.

## Como funciona

O fluxo completo do chunking dentro do RAG é este:

```
documento -> texto limpo -> chunker (corta) -> chunks + metadados -> embedding -> índice
```

### Passo a passo, com um exemplo

Vamos acompanhar um exemplo pequeno que eu mesmo escrevi: o "Manual do Plano Aurora", um documento inventado de 403 tokens (medidos com o `tiktoken`), com sete seções: assinatura, cancelamento, reembolso, conta, exportação, limites e suporte.

1. **Limpar.** Tire o que não é conteúdo: cabeçalhos e rodapés repetidos de PDF, menus de página web. Texto sujo vira pedaço sujo.
2. **Escolher o tamanho alvo.** Digamos 60 tokens (pequeno de propósito, para o exemplo caber aqui).
3. **Cortar.** O cortador (chunker) divide o texto. A estratégia decide onde fica o corte.
4. **Anexar metadados.** Cada pedaço leva junto de onde veio: documento, seção, página, posição. Sem isso você não consegue citar a fonte depois (veja [Citações](07-citacoes.md)).
5. **Gerar embeddings e indexar.** Cada pedaço vira um vetor e vai para o índice (veja [Vector database](02-vector-database.md)).

A decisão de verdade está no passo 3. Veja o que acontece com duas estratégias no mesmo documento.

![Dois cortes do trecho "Reembolso" do Manual do Plano Aurora, lado a lado. À esquerda, tamanho fixo de 60 tokens: o corte cai no meio da frase "O plano mensal nunca | tem reembolso", e o segundo pedaço mistura o fim do reembolso com a seção "Conta e segurança". À direita, corte por estrutura: cada seção ("## Reembolso", "## Cancelamento") vira um chunk inteiro, com a seção como metadado.](./img/chunking-cortes.png)

### As estratégias, da mais simples à mais elaborada

| Estratégia | Como corta | Quando usar |
|---|---|---|
| Tamanho fixo | A cada N tokens, sem olhar o texto | Ponto de partida. O Pinecone recomenda começar por aqui e a chama de abordagem mais comum [1] |
| Recursiva | Tenta cortar em parágrafo; se ainda ficar grande, em linha, depois em frase e palavra | Texto corrido. É o `RecursiveCharacterTextSplitter` do LangChain [1] |
| Por estrutura | Segue títulos e seções de HTML, Markdown, PDF, LaTeX | Documentação, artigos, wikis [1] |
| Semântica | Agrupa frases vizinhas, gera embeddings e corta onde a distância de significado muda | Experimental e mais cara [1] |
| Contextual | Um modelo escreve um resumo de situação e o cola na frente de cada pedaço | Quando o pedaço perde sentido isolado [1][2] |

#### Tamanho fixo: o que dá errado

Rodei no Manual do Plano Aurora um corte fixo a cada 60 tokens. Dois dos pedaços que saíram (mostro o texto como o Python o imprime):

```
' Reembolso\nO reembolso integral só é possível em até 7 dias após a compra do plano anual. Depois desse prazo, o plano anual não é reembolsável, mas pode ser cancelado para não renovar. O plano mensal nunca'

' tem reembolso.\n\n## Conta e segurança\nPara trocar a senha, acesse Configurações e depois Segurança. Recomendamos ativar a verificação em duas etapas. Se você perder o acesso ao celular, use os códigos de recup'
```

A frase "O plano mensal nunca tem reembolso" foi partida ao meio, e o segundo pedaço mistura o fim da seção de reembolso com o começo da seção de segurança. O corte fixo é simples e rápido, mas cego.

#### Recursiva: respeitar parágrafos e frases

A estratégia recursiva tem uma lista de separadores por ordem de preferência: primeiro quebra dupla de linha (parágrafo), depois quebra simples, depois ponto final, depois espaço. Ela tenta o primeiro; só desce para o próximo se o pedaço ainda estiver grande demais [1]. Resultado no mesmo documento, tamanho alvo 60 (12 pedaços):

```
 6 tok | '# Manual do Plano Aurora'
 8 tok | '## Assinatura e cobrança'
59 tok | 'O Plano Aurora é cobrado mensalmente no cartão de crédito cadastrado. A cobrança acontece sempre no mesmo dia ...'
44 tok | '## Cancelamento\nVocê pode cancelar a qualquer momento em Configurações, no botão Encerrar plano. O acesso cont...'
 5 tok | '## Reembolso'
49 tok | 'O reembolso integral só é possível em até 7 dias após a compra do plano anual. Depois desse prazo, o plano anu...'
```

Nenhuma frase foi partida, mas apareceu um problema novo e muito comum: títulos soltos. O pedaço `## Reembolso` tem 5 tokens e ficou separado do texto que ele explica, enquanto `## Cancelamento` ficou colado ao seu texto. Isso aconteceu porque, naquele ponto, o título e o parágrafo juntos passavam do tamanho alvo. Pedaços assim (5 a 8 tokens) são ruins para busca: têm pouquíssimo significado. A correção é cortar por estrutura, ou garantir que o título vá como metadado do pedaço seguinte.

#### Por estrutura: seções como chunks

Cortando pelos cabeçalhos do Markdown, cada seção vira um chunk e o título vira metadado. Com o `MarkdownHeaderTextSplitter` do LangChain, o primeiro resultado foi:

```
{'titulo': 'Manual do Plano Aurora', 'secao': 'Assinatura e cobrança'} | O Plano Aurora é cobrado mensalmente no cartão de crédito ca...
{'titulo': 'Manual do Plano Aurora', 'secao': 'Cancelamento'} | Você pode cancelar a qualquer momento em Configurações, no b...
{'titulo': 'Manual do Plano Aurora', 'secao': 'Reembolso'} | O reembolso integral só é possível em até 7 dias após a comp...
```

Aqui o título virou etiqueta, não um pedaço órfão. Se uma seção for grande demais, você aplica a estratégia recursiva dentro dela. Essa combinação (estrutura primeiro, recursiva depois) é um padrão muito usado.

### Sobreposição (overlap)

Sobreposição é repetir o final de um pedaço no começo do seguinte. É como uma foto panorâmica: as fotos se sobrepõem um pouco para nada ficar exatamente no corte.

Mas ela tem custo, e a evidência é mista. O estudo da Chroma "Evaluating Chunking Strategies for Retrieval" testou vários cortadores em cerca de 328 mil tokens de texto (cinco corpora, 472 perguntas sintéticas) [6]. Com o modelo de embedding `text-embedding-3-large`, o recursivo com 800 tokens e 400 de sobreposição teve recall de 85,4 e IoU de 1,5. O recursivo com 200 tokens e sem sobreposição teve recall de 88,1 e IoU de 6,9. IoU é uma métrica que penaliza tokens repetidos ou irrelevantes, então a sobreposição pesada derrubou esse indicador. Já com um modelo pequeno (MiniLM), cortar a sobreposição derrubou o recall de 82,4 para 77,1 num teste com pedaços de 250 tokens [6]. Os próprios autores avisam que o conjunto é pequeno e sintético e que os desvios-padrão são grandes (muitas vezes 30 a 40 pontos de recall), então diferenças pequenas podem não significar nada [6].

Uma observação do meu teste: com o recursivo e sobreposição de 15 tokens no manual, os pedaços ficaram idênticos aos sem sobreposição. A sobreposição só aparece quando o cortador precisa partir um bloco comprido; quando cada parágrafo já cabe num pedaço, não há o que repetir.

### Contextual Retrieval

Veja o pedaço "A receita cresceu 3% em relação ao trimestre anterior". De qual empresa? Qual trimestre? Sozinho, ele é inútil, e o embedding dele não carrega essa informação.

A técnica da Anthropic resolve isso pedindo a um modelo pequeno que escreva um contexto curto (em geral 50 a 100 tokens) e o cole na frente do pedaço antes de indexar. O prompt pede algo como "um contexto curto e sucinto para situar este chunk no documento" e "responda apenas com o contexto" [2]. Nos testes da Anthropic, a taxa de falha ao buscar os 20 melhores pedaços (1 menos o recall@20) foi:

| Configuração | Taxa de falha | Redução |
|---|---|---|
| RAG tradicional (ponto de partida) | 5,7% | n/a |
| Embeddings contextuais | 3,7% | 35% |
| Embeddings + BM25 contextuais | 2,9% | 49% |
| Mais reranking | 1,9% | 67% |

Tabela baseada em [2]. São números do benchmark deles: meça nos seus dados. BM25 e reranking são assuntos de [Busca híbrida (BM25)](06-busca-hibrida-bm25.md) e [Reranking](03-reranking.md).

O custo é uma chamada de modelo por pedaço, feita uma vez na indexação. A Anthropic estimou cerca de US$ 1,02 por milhão de tokens de documento, num cenário específico (pedaços de 800 tokens, documentos de 8 mil tokens, 50 tokens de instrução e 100 tokens de contexto por pedaço) e com prompt caching [2]. Esse valor vem do artigo original; confira o preço atual antes de planejar. Sobre o caching, veja [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md).

### Expansão de chunk

Uma ideia complementar: achar pelo pedaço pequeno (fácil de encontrar, porque tem um assunto só) e entregar ao modelo o pedaço mais os vizinhos (fácil de entender). O Pinecone cita a possibilidade de expandir para vizinhos, parágrafos, páginas ou documentos inteiros depois da busca [1]. Para isso, guarde a posição do pedaço no documento, como no código abaixo.

## Na prática

### 1. Cortar e guardar de onde veio

O código abaixo corta um texto em pedaços de cerca de 400 tokens com 60 de sobreposição e guarda de onde cada pedaço veio. Você verá uma lista de dicionários, cada um com id, documento, posição e texto. Rodei a mesma biblioteca (`langchain-text-splitters` 1.2.0 e `tiktoken` 0.14.0) com tamanhos menores nos exemplos acima.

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

Um aviso: o `cl100k_base` é um tokenizador da OpenAI. Aqui ele só mede tamanho, e a contagem de um modelo de embedding diferente pode variar um pouco. O Pinecone também alerta que a contagem de tokens muda de modelo para modelo [1].

### 2. Medir o efeito do tamanho (experimento de brinquedo)

Para sentir a diferença, fiz um teste no Manual do Plano Aurora: 6 perguntas cuja resposta eu sei onde está (por exemplo, "Qual o prazo de reembolso do plano anual?"), cortei o manual em tamanhos alvo diferentes com o cortador recursivo, gerei embeddings com o modelo `paraphrase-multilingual-MiniLM-L12-v2` e olhei em que posição do ranking aparece o pedaço que contém a resposta (1 é o ideal):

```
tamanho  30: 26 chunks | posição do chunk certo por pergunta: [2, 1, 1, 1, 1, 1]
tamanho  60: 12 chunks | posição do chunk certo por pergunta: [1, 1, 1, 1, 1, 1]
tamanho 120:  5 chunks | posição do chunk certo por pergunta: [1, 1, 2, 1, 1, 1]
tamanho 250:  2 chunks | posição do chunk certo por pergunta: [1, 1, 1, 1, 1, 2]
```

Leia com cuidado: o documento tem só 403 tokens e 6 perguntas, então isso ilustra o método, não prova nada sobre tamanho ideal. Com 250 tokens só existem 2 pedaços, e "posição 2" é o pior caso possível. Note que o menor tamanho (30) errou uma, e os maiores também tropeçaram. O ponto é o procedimento: perguntas conhecidas, vários tamanhos, medir a posição. Faça o mesmo no seu documento real.

### 3. Contextual Retrieval com Claude

O código pede ao `claude-haiku-5-5` um contexto curto para um pedaço. O documento inteiro vai marcado com `cache_control` para ser reaproveitado entre os pedaços. Você recebe um texto curto, que deve ser colado antes do pedaço. **Este trecho não foi executado** (exige chave de API); a estrutura (`messages.create`, blocos de conteúdo com `cache_control: {"type": "ephemeral"}`) segue a documentação da Anthropic, e o modelo `claude-haiku-5-5` não recebe `temperature`, por isso ela não aparece.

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

Um detalhe da API de citações do Claude: documentos de texto simples e PDFs são divididos automaticamente em frases, e se você quer controlar a granularidade, usa o tipo "custom content", em que cada bloco de texto que você envia é um chunk e a API não corta mais nada [5]. Ou seja, o seu chunking e o da API conversam (veja [Citações](07-citacoes.md)).

## Decisões e trade-offs

- **Tamanho:** comece entre 256 e 512 tokens e teste. O Pinecone recomenda criar índices separados com tamanhos diferentes e comparar com perguntas representativas [1]. A Anthropic diz que os pedaços costumam ter no máximo algumas centenas de tokens (o exemplo deles usa 800) [2].
- **Limite do modelo de embedding:** o pedaço não pode ser maior do que o modelo aceita. O Pinecone dá exemplos de limites bem diferentes entre modelos [1]; os modelos Voyage atuais listam contexto de 32 mil tokens [4].
- **Texto curto não precisa de chunking:** um FAQ com uma pergunta por item já está "cortado".
- **Estrutura vence contagem:** se o documento tem títulos, cortar por seção costuma ser melhor que cortar a cada N tokens. Sempre guarde o título como metadado.
- **Técnicas caras (semântica, LLM, contextual):** só valem se a medição mostrar ganho. No estudo da Chroma, um cortador baseado em LLM (GPT-4o) teve o maior recall (91,9), mas o tempo de execução podia ir de quase instantâneo a dezenas de minutos [6].
- **Quantos pedaços entregar:** no teste da Anthropic, passar 20 pedaços ao modelo foi melhor que 10 ou 5 [2]. Com reranking, você busca muitos e entrega poucos.

## Erros comuns

- Cortar no meio de tabelas, listas, código ou frases.
- Deixar títulos órfãos como pedaços de poucos tokens, como o `## Reembolso` do exemplo.
- Indexar texto sujo de PDF (cabeçalhos e rodapés repetidos) sem limpar.
- Perder os metadados (documento, página, seção) e depois não conseguir citar a fonte.
- Escolher o tamanho "no olho" sem comparar variantes.
- Mudar o chunking e não reindexar tudo.
- Sobreposição exagerada, que gera pedaços quase duplicados nos resultados.

## Resumo para fixar

- Chunking corta documentos em pedaços que fazem sentido sozinhos, porque cada pedaço vira um embedding e é buscado separadamente.
- Pequeno demais perde contexto; grande demais dilui o significado. Comece com 256 a 512 tokens e meça.
- Cortar por estrutura (seções, títulos) e guardar metadados costuma render mais do que cortar a cada N tokens.
- Cuidado com títulos órfãos e frases partidas: olhe os pedaços que o cortador gerou.
- Contextual Retrieval cola um contexto curto (50 a 100 tokens) antes do pedaço, e na avaliação da Anthropic reduziu a taxa de falha em 35% sozinho e em 67% com BM25 e reranking.
- Mudou o chunking, reindexe tudo e compare antes e depois com perguntas reais.

## Como estudar

1. Leia o artigo de chunking do Pinecone [1] e o de Contextual Retrieval da Anthropic [2]. Depois dê uma olhada no estudo da Chroma [6] para ver como se mede qualidade de chunking.
2. Assista a um dos vídeos abaixo.
3. Pegue um documento seu de 20 a 30 páginas e escreva 10 perguntas cuja resposta você sabe onde está.
4. Gere pedaços de 128, 256 e 512 tokens, indexe cada versão separadamente e veja, para cada pergunta, em que posição o pedaço certo aparece. Resultado esperado: um tamanho vence na maioria das perguntas, mas algumas perguntas preferem outro. Anote qual vence e por quê.
5. Imprima 10 pedaços aleatórios e leia: tem frase cortada? título solto? lixo de PDF?

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026; as durações vêm da busca do YouTube. As descrições se baseiam em título e duração.

- **"Explicando Indexação e geração de Chunks para RAG"**, canal Anwar Hermuche | Engenheiro de IA, cerca de 20 minutos, em português. Trata de indexação e geração de chunks para RAG. Boa porta de entrada em português. https://www.youtube.com/watch?v=PN1brgfR7_Q
- **"Chunking Strategies Explained"**, canal Redis, cerca de 8 minutos, em inglês. Apresenta estratégias de chunking. Para uma visão rápida das opções. https://www.youtube.com/watch?v=ZTOtxiWb2bE
- **"The BEST Way to Chunk Text for RAG"**, canal Adam Lucek, cerca de 33 minutos, em inglês. Compara formas de dividir texto para RAG. Para quem quer ver as estratégias comparadas com calma. https://www.youtube.com/watch?v=Pk2BeaGbcTE

## Conecta com

- [Tokens](../01-fundamentos/01-tokens.md)
- [Embeddings](../01-fundamentos/08-embeddings.md)
- [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md)
- [Vector database](02-vector-database.md)
- [Busca vetorial](05-busca-vetorial.md)
- [Busca híbrida (BM25)](06-busca-hibrida-bm25.md)
- [Citações](07-citacoes.md)
- [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md)

## Fontes

1. Pinecone. "Chunking strategies". https://www.pinecone.io/learn/chunking-strategies/ (roadmap)
2. Anthropic. "Introducing Contextual Retrieval". https://www.anthropic.com/research/contextual-retrieval (roadmap)
3. Pinecone. "What is Retrieval Augmented Generation (RAG)?". https://www.pinecone.io/learn/retrieval-augmented-generation/ (visão geral do RAG, leitura de apoio)
4. Claude Docs. "Embeddings" (modelos Voyage, contexto de 32 mil tokens, modelos de embedding contextualizado). https://platform.claude.com/docs/en/build-with-claude/embeddings
5. Claude Docs. "Citations" (chunking automático por frases e documentos de conteúdo customizado). https://platform.claude.com/docs/en/build-with-claude/citations
6. Chroma Research. "Evaluating Chunking Strategies for Retrieval" (jul/2024). https://www.trychroma.com/research/evaluating-chunking
