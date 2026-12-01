---
titulo: Embeddings
etapa: 01 · Fundamentos
ordem: 8
resumo: Um embedding é o "endereço" de um texto num mapa de significados; textos parecidos ficam vizinhos, e isso permite buscar por sentido.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/01-fundamentos/embeddings.mp4
---

## Em um parágrafo

Embedding é o endereço de um texto num mapa de significados: frases que querem dizer coisas parecidas ficam em endereços próximos, mesmo usando palavras diferentes. <mark>É isso que permite buscar por sentido, e não só por palavra exata</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa dos embeddings: cada texto vira um vetor, uma lista de números; textos de sentido parecido ficam perto no mapa; a pergunta também vira vetor, e a busca devolve os vizinhos mais próximos."><defs><marker id="seta-embeddings" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Texto</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">um trecho</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-embeddings)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Modelo</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">de embedding</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-embeddings)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Vetor</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">[0,12, -0,4, …]</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-embeddings)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">mesmo modelo para</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">texto e pergunta</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Mapa</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">perto = parecido</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-embeddings)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">perto = parecido</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Vizinhos</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">os mais próximos</text></svg></figure>

## Por que isso importa

Seu centro de ajuda tem um artigo chamado "Como encerrar seu plano". Um cliente digita "quero cancelar minha assinatura". Uma busca comum, que compara palavras, tem pouco com o que trabalhar: "encerrar" e "plano" não aparecem na pergunta, e "cancelar" não aparece no título. Se o artigo tivesse outro nome, a busca não acharia nada.

<mark>Uma busca por embeddings encontra, porque os dois textos falam da mesma coisa</mark>. Pense numa cidade: você não precisa saber o nome exato da rua, basta saber que o lugar que procura fica perto de outro que você conhece. Embeddings dão aos textos um "bairro" no mapa, e a busca passa a ser "o que mora perto de quem eu perguntei?".

Essa é a peça que viabiliza o RAG (quando o sistema busca trechos de documentos para ajudar o modelo a responder). Entre milhares de trechos, ela descobre os poucos que valem entrar na [janela de contexto](./05-janela-de-contexto.md). Embeddings também servem para recomendação, agrupamento (juntar textos parecidos), detecção de duplicatas, de anomalias e classificação [1][3].

## Como funciona

### A intuição: um mapa de significados

Imagine que cada texto recebe coordenadas, como um ponto num mapa. Num mapa de papel, duas coordenadas (latitude e longitude) bastam. Para "significado", os modelos usam centenas ou milhares por texto. Você não consegue desenhar um mapa assim, mas a ideia é a mesma: quem está perto tem sentido parecido.

A ideia não é nova. Em 2013, Mikolov e colegas propuseram o word2vec, um modo de aprender vetores para palavras a partir de grandes quantidades de texto, de forma que palavras usadas em contextos parecidos recebam vetores parecidos. Um exemplo famoso: pegar o vetor de "king", subtrair o de "man" e somar o de "woman" resulta num vetor cujo vizinho mais próximo é "queen". Os modelos de hoje embutem frases e parágrafos inteiros, não só palavras, mas o princípio continua o mesmo [6][7].

### Do texto ao vetor, passo a passo

Um *modelo de embedding* é um programa que recebe um texto e devolve uma lista de números de tamanho fixo, chamada *vetor*. O tamanho da lista é a *dimensão*. Veja o caminho completo, com o exemplo do centro de ajuda:

1. **Receber o texto.** Por exemplo, a pergunta `quero cancelar minha assinatura`.
2. **Dividir em tokens.** O modelo primeiro corta o texto em [tokens](./01-tokens.md), os pedaços que ele conhece. É por isso que os limites de entrada são medidos em tokens.
3. **Processar com uma rede neural.** O modelo, treinado para que <mark>textos de sentido próximo gerem números próximos</mark>, transforma os tokens em uma única lista de números.
4. **Devolver o vetor.** Sempre do mesmo tamanho, não importa se o texto tem 3 palavras ou 300.

Veja isso funcionando localmente, com o modelo aberto `paraphrase-multilingual-MiniLM-L12-v2` (que entende português), pela biblioteca `fastembed`. Não é o modelo dos exemplos de API mais adiante, mas mostra o mecanismo. A saída para a pergunta:

```
formato dos vetores dos 4 documentos: (4, 384)
primeiros 5 números do vetor da pergunta: [ 0.111  0.215 -0.139 -0.159 -0.084]
```

São 384 números por texto. Veja que eles, sozinhos, não significam nada que uma pessoa consiga ler: o "0,111" não quer dizer "fala de assinatura". Só a posição do ponto em relação aos outros pontos carrega sentido.

![Mapa 2D, versão simplificada de um espaço de 384 dimensões, com a pergunta "quero cancelar minha assinatura" ligada a quatro textos. "Como encerrar seu plano..." fica bem junto, com cosseno 0,496; "Para trocar a senha..." um pouco afastado, 0,338; "Nossa política de reembolso..." mais longe, 0,228; e "Receita de bolo de cenoura..." isolado, 0,136. Quanto maior o cosseno, mais parecido o significado.](./img/mapa-de-significados.png)

### Medindo "quão perto": cosseno, produto escalar e distância

Para saber qual documento está mais perto da pergunta, é preciso uma régua. Existem três comuns [2]:

| Medida | Em palavras simples | Observação |
|---|---|---|
| Similaridade de cosseno | Compara a direção para a qual os dois vetores apontam; vai de -1 a 1 | A mais usada em busca semântica |
| Produto escalar (dot product) | Multiplica os números um a um e soma | Dá o mesmo resultado do cosseno se os vetores tiverem tamanho 1 |
| Distância euclidiana | A distância em linha reta entre os dois pontos | Quanto menor, mais perto |

Um exemplo pequeno, com vetores de só duas dimensões, para você conferir na calculadora. Sejam `a = (3, 4)`, `b = (4, 3)` e `c = (-4, 3)`:

- O produto escalar de `a` e `b` é 3x4 + 4x3 = 24. O tamanho de cada um é 5 (raiz de 9 + 16). O cosseno é 24 / (5 x 5) = **0,96**: apontam quase para o mesmo lado.
- O produto escalar de `a` e `c` é 3x(-4) + 4x3 = 0. O cosseno é **0**: apontam em direções sem relação, como duas ruas perpendiculares.

Em um modelo real, a mesma conta é feita com centenas de números. Comparando a pergunta com os quatro documentos:

```
cosseno pergunta x documento:
  0.496  Como encerrar seu plano: acesse Configurações > Assinat
  0.338  Para trocar a senha, acesse Configurações > Segurança.
  0.228  Nossa política de reembolso cobre pedidos feitos em até
  0.136  Receita de bolo de cenoura com cobertura de chocolate.
```

O documento certo ficou em primeiro, e o da receita de bolo, em último. Duas observações honestas. Primeiro, o corpo do artigo "Como encerrar seu plano" tem a palavra "Assinatura" (no caminho do menu), então uma busca por palavras também o acharia neste exemplo; os outros três não têm nenhuma palavra em comum com a pergunta. Segundo, os valores absolutos dependem do modelo e não têm "corte mágico": o que vale é a ordem.

A regra prática do Pinecone é <mark>usar a mesma medida com a qual o modelo foi treinado</mark>. E um detalhe que costuma confundir: se os vetores já têm tamanho 1 (são *normalizados*), cosseno e produto escalar dão o mesmo número, e o produto escalar é mais rápido. A documentação da Claude informa que os embeddings da Voyage AI são normalizados [1]. Nem todo modelo é assim: no modelo local deste exemplo, o vetor do primeiro documento tinha tamanho 3,107, então usar o produto escalar direto, sem dividir pelos tamanhos, daria um ranking diferente do cosseno em outros casos.

### Mas e se eu cortar o vetor?

Alguns modelos produzem vetores em que as primeiras posições guardam o essencial e as seguintes acrescentam detalhe (a documentação chama de *Matryoshka*, como as bonecas russas). Nesses modelos você pode pedir um vetor menor ao próprio provedor. Se você cortar o vetor por conta própria, precisa *renormalizar* (dividir pelo tamanho para voltar a ter tamanho 1), como as documentações mandam [1][3].

Como demonstração, cortando o vetor do modelo local para 64 dos 384 números, a norma caiu para 1,468 e, depois de renormalizar, o ranking dos quatro documentos ficou idêntico. Esse modelo não foi feito para ser cortado assim; em modelos feitos para isso, use o parâmetro oficial.

### Quantização: guardar com menos precisão

Cada número do vetor costuma ocupar 4 bytes (um *float* de 32 bits). Dá para guardá-lo com menos precisão (quantização), o que reduz armazenamento e custo em 4 a 32 vezes na Voyage [1]. É um trade-off clássico: menos espaço, um pouco menos de precisão.

### Quem fornece os modelos

A Anthropic não tem modelo de embedding próprio. A documentação indica a Voyage AI como um provedor com vários modelos e recomenda avaliar outros fornecedores. Em nov/2026, a página lista modelos de uso geral (do mais preciso ao mais barato), para código, e um de pesos abertos que você baixa e roda por conta própria [1]. Para preços, a página manda consultar a documentação da MongoDB.

A OpenAI oferece `text-embedding-3-small` e `text-embedding-3-large`. A Cloudflare Workers AI roda modelos de IA na rede da Cloudflare e se integra ao Vectorize, o banco de vetores deles. Consulte o catálogo da plataforma para ver quais modelos de embedding estão disponíveis.

Para comparar modelos existe o benchmark MTEB. A conclusão dos autores é que <mark>nenhum método de embedding é o melhor em todas as tarefas</mark> [5]. Na prática: teste com os seus dados, em português se for o seu caso.

### Documento e pergunta: dois papéis

O vetor do documento é calculado uma vez e guardado; o da pergunta, a cada pergunta. Na Voyage, o parâmetro `input_type` aceita `"query"` ou `"document"`, para avisar o modelo do papel do texto. A documentação manda usar `input_type` em tarefas de busca e não omiti-lo [1].

![Dois trilhos. Em cima, indexar uma vez: três documentos do centro de ajuda passam pelo modelo de embedding com input_type=document e viram três vetores guardados. Embaixo, a cada pergunta: "quero cancelar minha assinatura" passa pelo mesmo modelo com input_type=query e vira um vetor, que é comparado por cosseno com os três vetores guardados; o vencedor, "Como encerrar seu plano", fica destacado.](./img/fluxo-busca-semantica.png)

## Na prática

### Sem código

Monte a sua mini busca semântica num chat, como o claude.ai. Escreva quatro títulos de artigos de ajuda (por exemplo: "Como encerrar seu plano", "Como trocar a senha", "Política de reembolso", "Receita de bolo") e pergunte: "Qual destes títulos tem o sentido mais próximo de 'quero cancelar minha assinatura'? Ordene do mais perto ao mais longe". Repare que o modelo acerta mesmo sem palavras em comum.

Compare com a busca por palavras: cole os quatro títulos num documento e use Ctrl+F (ou Cmd+F) para procurar "cancelar". Ela só acha o texto que contém a palavra exata. Essa diferença entre buscar por sentido e buscar por palavra é o que os embeddings entregam.

### Com código

O código abaixo é uma mini busca semântica com a API da Voyage, seguindo o exemplo da documentação da Claude [1]. Ele transforma os textos em vetores, transforma a pergunta do cliente em vetor e mostra qual texto está mais perto. Você deve ver o artigo sobre encerrar plano. A chave de modelo é criada no MongoDB Atlas e fica em `VOYAGE_API_KEY`.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
import numpy as np
import voyageai

# Cria o cliente; a chave vem da variável de ambiente VOYAGE_API_KEY
vo = voyageai.Client()

# Os textos onde vamos buscar
documentos = [
    "Como encerrar seu plano: acesse Configurações > Assinatura e clique em Encerrar.",
    "Para trocar a senha, acesse Configurações > Segurança.",
    "Nossa política de reembolso cobre pedidos feitos em até 7 dias.",
]

# Um vetor por documento; input_type="document" avisa o modelo do papel do texto
emb_docs = vo.embed(documentos, model="voyage-4", input_type="document").embeddings

# O vetor da pergunta; input_type="query" melhora a busca
emb_query = vo.embed(
    ["quero cancelar minha assinatura"], model="voyage-4", input_type="query"
).embeddings[0]

# Vetores da Voyage têm tamanho 1, então produto escalar == cosseno
scores = np.dot(emb_docs, emb_query)

# O documento com a maior pontuação é o mais próximo
melhor = int(np.argmax(scores))
print(documentos[melhor], scores[melhor])
```

Com a OpenAI, gerar o vetor é `client.embeddings.create(input=texto, model="text-embedding-3-small")`, e o vetor fica em `response.data[0].embedding` [3]. Também precisa de chave de API.

### Versão que você roda de graça, no seu computador

Se não tem chave, dá para fazer a mesma coisa com um modelo aberto rodando local. Este código gera os números acima (Python 3.14, `fastembed` 0.9.1; o primeiro uso baixa o modelo, que o catálogo do `fastembed` lista com 0,22 GB):

```python
import numpy as np
from fastembed import TextEmbedding

# Modelo multilíngue pequeno (384 dimensões); baixa na primeira execução
modelo = TextEmbedding("sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2")

docs = [
    "Como encerrar seu plano: acesse Configurações > Assinatura e clique em Encerrar.",
    "Para trocar a senha, acesse Configurações > Segurança.",
    "Nossa política de reembolso cobre pedidos feitos em até 7 dias.",
    "Receita de bolo de cenoura com cobertura de chocolate.",
]
pergunta = "quero cancelar minha assinatura"

vd = np.array(list(modelo.embed(docs)))                 # matriz 4 x 384
vq = np.array(list(modelo.embed([pergunta])))[0]        # vetor de 384 números

def cos(a, b):
    # produto escalar dividido pelo tamanho dos dois vetores
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))

for d, v in sorted(zip(docs, vd), key=lambda x: -cos(vq, x[1])):
    print(f"{cos(vq, v):.3f}  {d[:55]}")
```

A saída é a lista de cossenos que você viu acima. Um último teste mostra um ponto fraco real. Veja a comparação entre três frases:

```
cos('Eu quero cancelar a assinatura.', 'Eu não quero cancelar a assinatura.') = 0.715
cos('Eu quero cancelar a assinatura.', 'Vou encerrar meu plano.') = 0.591
```

A frase com sentido oposto ("não quero cancelar") ficou mais perto da original do que a paráfrase ("vou encerrar meu plano"). Isso vale para este modelo pequeno, em poucas frases, e não é um benchmark. Mas ilustra que embeddings capturam o assunto bem, e a negação, mal.

Com milhares de textos você não compara um por um na mão: usa um banco de vetores (veja [Busca vetorial](../02-rag/05-busca-vetorial.md)).

## Decisões e trade-offs

- **Embedding ou palavra-chave?** <mark>Embeddings acham sinônimos e paráfrases, mas tropeçam em nomes próprios, códigos e siglas</mark>, onde a busca por palavras (como o BM25) acerta. Em produção, combinar as duas costuma ser o melhor (busca híbrida, em [Busca híbrida](../02-rag/06-busca-hibrida-bm25.md)).
- **Qualidade, custo e velocidade.** Modelos "lite" ou "small" são mais baratos e rápidos. Os "large" costumam render mais. A documentação da Claude resume essa escolha assim para a Voyage. Decida com um conjunto de testes seu.
- **API ou modelo local?** API dá menos trabalho, mas o texto sai da sua infraestrutura. Modelo aberto local dá controle dos dados, mas você cuida do hardware.
- **Dimensão menor** economiza espaço e acelera a busca, geralmente com perda pequena de qualidade. Meça no seu caso. A OpenAI afirma, por exemplo, que o `text-embedding-3-large` reduzido a 256 dimensões ainda supera o `ada-002` de 1.536 no MTEB [3].
- **Use sempre o mesmo modelo.** <mark>Documentos e perguntas precisam ser transformados pelo mesmo modelo</mark> (e a mesma versão). Trocar de modelo exige refazer todos os vetores.
- **Cada modelo tem limite de entrada.** São 8.192 tokens na OpenAI e 32.000 na Voyage, segundo as páginas citadas [1][3]. Textos longos precisam ser divididos em pedaços (veja [Chunking](../02-rag/01-chunking.md)). Um vetor só para um documento enorme dilui o significado.
- **Privacidade.** Com API, o texto vai para o provedor de embeddings. Verifique a política de dados dele.

## Erros comuns

- Omitir o `input_type` na Voyage: a documentação manda usá-lo em tarefas de busca, sem deixá-lo vazio.
- Comparar vetores com uma medida diferente da usada no treino do modelo.
- Usar produto escalar em vetores que não estão normalizados, achando que é cosseno.
- Cortar vetores sem renormalizar.
- Achar que embeddings entendem tudo. Negações, números e termos raros do seu domínio costumam ser pontos fracos.

## Resumo para fixar

- Embedding é uma lista de números de tamanho fixo que representa o sentido de um texto. Textos parecidos ficam perto, e "perto" se mede com cosseno, produto escalar ou distância.
- O texto passa por um modelo de embedding (que começa dividindo em tokens) e sai como vetor; os números em si não são legíveis, só as distâncias importam.
- Documentos e perguntas têm de passar pelo mesmo modelo. Trocou de modelo, refaça todos os vetores.
- Se os vetores têm tamanho 1, cosseno e produto escalar dão o mesmo ranking. Se cortar ou quantizar o vetor, cuide da normalização.
- Embeddings são ótimos para sinônimos e paráfrases, e fracos em nomes exatos, códigos e negação. Por isso a busca híbrida é comum.
- Escolha o modelo testando com os seus textos e o seu idioma, não só pelo ranking geral.

## Para ir além

- **Parâmetros de dimensão.** A Voyage aceita `output_dimension` e a OpenAI aceita `dimensions` para pedir vetores menores [1][3].
- **Quantização na Voyage.** O parâmetro `output_dtype` aceita `int8` e `uint8` (1 byte por número) e `binary`/`ubinary` (1 bit por número), reduzindo armazenamento em 4 e 32 vezes [1].
- **Modelos da Voyage.** Há `voyage-4-large`, `voyage-4`, `voyage-4-lite`, `voyage-code-4` e `voyage-4-nano` (pesos abertos, Apache 2.0); todos aceitam 32.000 tokens e têm vetor de dimensão padrão 1024 (2048 no `nano`) [1].
- **Modelos da OpenAI.** `text-embedding-3-small` (1.536 dimensões) e `text-embedding-3-large` (3.072), ambos com entrada máxima de 8.192 tokens [3].
- **MTEB.** O benchmark cobre 8 tarefas, 58 conjuntos de dados e 112 idiomas [5].
- **Prompts de `input_type`.** Por baixo, a Voyage acrescenta "Represent the query for retrieving supporting documents: " para perguntas e "Represent the document for retrieval: " para documentos [1].

## Como estudar

1. Assista a um dos vídeos em português da seção abaixo e leia a página Embeddings da documentação da Claude e o guia de embeddings da OpenAI [1][3].
2. Leia o guia de similaridade vetorial do Pinecone para entender cosseno, produto escalar e distância euclidiana com figuras, e "The Illustrated Word2vec" para a intuição do mapa de palavras [2][7].
3. Exercício: escreva 20 frases suas, formando 10 pares de paráfrases. Gere os embeddings (o código local acima serve) e calcule a similaridade entre todas. Confira se a vizinha mais próxima de cada frase é a sua paráfrase. Resultado esperado: a maioria dos pares acerta, e os erros costumam envolver negação ou números. Depois repita com um modelo menor e compare.

## Vídeos para estudar

- **"Embeddings e Vector Search para IA Generativa - O que são, como gerar e usar"**, canal DataStax Developers (Samuel Matioli), em português. Cobre o que são embeddings, como gerá-los e usá-los em busca vetorial; serve para quem quer ligar o conceito ao uso em IA generativa. https://www.youtube.com/watch?v=ygRurMXa5uw
- **"Como a IA entende o significado das palavras? (Embeddings)"**, canal Alex Barros - Inteligência Artificial, em português. Introdução ao conceito de embedding para o primeiro contato. https://www.youtube.com/watch?v=SQ8BMisrn3I
- **"What are Word Embeddings?"**, canal IBM Technology, em inglês. Explica embeddings de palavras; serve para quem quer uma visão geral curta em inglês. https://www.youtube.com/watch?v=wgfSDrqYMJ4
- **"The Illustrated Word2vec - A Gentle Intro to Word Embeddings in Machine Learning"**, canal Jay Alammar, em inglês. Apresentação do word2vec e dos embeddings de palavras, pelo mesmo autor do artigo ilustrado [7]; para quem quer a intuição histórica. https://www.youtube.com/watch?v=ISPId9Lhc1g

## Conecta com

- [Tokens](./01-tokens.md): o texto é dividido em tokens antes de virar vetor, e o limite de entrada dos modelos é medido neles.
- [Janela de contexto](./05-janela-de-contexto.md): a busca por embeddings decide o que entra na janela.
- [Alucinação](./06-alucinacao.md): trazer a fonte certa reduz as invenções.
- [RAG](../02-rag/00-visao-geral.md): o uso principal de embeddings.
- [Chunking](../02-rag/01-chunking.md): como dividir documentos antes de gerar vetores.
- [Busca vetorial](../02-rag/05-busca-vetorial.md): como encontrar os vizinhos mais próximos em escala.
- [Busca híbrida (BM25)](../02-rag/06-busca-hibrida-bm25.md): combina embeddings com busca por palavras.

## Fontes

1. Claude Docs, "Embeddings", Anthropic. https://platform.claude.com/docs/en/build-with-claude/embeddings (roadmap)
2. Pinecone Learn, "Vector similarity explained". https://www.pinecone.io/learn/vector-similarity/
3. OpenAI, "Embeddings" (guia da API). https://developers.openai.com/api/docs/guides/embeddings (roadmap)
4. Cloudflare, "Workers AI". https://developers.cloudflare.com/workers-ai/ (roadmap)
5. Muennighoff, N. et al., "MTEB: Massive Text Embedding Benchmark", arXiv:2210.07316. https://arxiv.org/abs/2210.07316
6. Mikolov, T., Chen, K., Corrado, G., Dean, J., "Efficient Estimation of Word Representations in Vector Space" (2013), arXiv:1301.3781. https://arxiv.org/abs/1301.3781
7. Jay Alammar, "The Illustrated Word2vec". https://jalammar.github.io/illustrated-word2vec/
