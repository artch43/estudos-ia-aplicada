---
titulo: Embeddings
etapa: 01 · Fundamentos
ordem: 8
resumo: Um embedding é o "endereço" de um texto num mapa de significados; textos parecidos ficam vizinhos, e isso permite buscar por sentido.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Embedding é o endereço de um texto num mapa de significados: frases que querem dizer coisas parecidas ficam em endereços próximos, mesmo usando palavras diferentes. É isso que permite buscar por sentido, e não só por palavra exata.

## Por que isso importa

Seu centro de ajuda tem um artigo chamado "Como encerrar seu plano". Um cliente digita "cancelar assinatura". Uma busca comum, que compara palavras, não encontra nada, porque nenhuma palavra coincide.

Uma busca por embeddings encontra, porque os dois textos falam da mesma coisa. É como procurar num mapa: você não precisa saber o nome da rua, basta saber que o lugar fica perto de outro que você conhece.

Essa é a peça que viabiliza o RAG (quando o sistema busca trechos de documentos para ajudar o modelo a responder). Entre milhares de trechos, ela descobre os poucos que valem entrar na [janela de contexto](./05-janela-de-contexto.md). Embeddings também servem para recomendação, agrupamento, detecção de duplicatas e de anomalias [1].

## Como funciona

### Texto vira lista de números

Um *modelo de embedding* é um programa que recebe um texto e devolve uma lista de números de tamanho fixo, chamada *vetor*. O tamanho da lista é a *dimensão*. Cada texto vira um ponto num espaço com centenas ou milhares de dimensões, como um mapa com muito mais do que duas direções.

O modelo é treinado para que textos de sentido próximo caiam perto um do outro.

```
"cancelar assinatura"  ->  [0.02, -0.11, 0.07, ...]  (1024 números)
"encerrar plano"       ->  [0.03, -0.10, 0.06, ...]  (perto)
"receita de bolo"      ->  [-0.09, 0.04, 0.12, ...]  (longe)
```

Os números, sozinhos, não significam nada que uma pessoa consiga ler. O que importa é a distância entre os pontos.

### Medindo "quão perto"

Existem três formas comuns de medir a proximidade entre dois vetores [2]:

| Medida | Em palavras simples | Observação |
|---|---|---|
| Similaridade de cosseno | Compara a direção para a qual os dois vetores apontam (vai de -1 a 1) | A mais usada em busca semântica |
| Produto escalar (dot product) | Multiplica os números um a um e soma | Dá o mesmo resultado do cosseno se os vetores tiverem tamanho 1 |
| Distância euclidiana | A distância em linha reta entre os dois pontos | Quanto menor, mais perto |

A regra prática do Pinecone é usar a mesma medida com a qual o modelo foi treinado [2]. A documentação da Claude informa que os embeddings da Voyage AI são normalizados, ou seja, têm tamanho 1. Nesse caso, cosseno e produto escalar dão o mesmo resultado (o produto escalar é mais rápido), e cosseno e distância euclidiana geram o mesmo ranking [1].

### Quem fornece os modelos

A Anthropic não tem modelo de embedding próprio. A documentação indica a Voyage AI como um provedor com vários modelos e recomenda avaliar outros fornecedores [1]. Em nov/2026, a página lista, por exemplo, `voyage-4-large` (melhor qualidade), `voyage-4` (equilíbrio) e `voyage-4-lite` (menor latência e custo). Todos aceitam até 32.000 tokens por texto e têm dimensão padrão 1024. Há também modelos para código (`voyage-code-4`), finanças e direito [1].

A OpenAI oferece `text-embedding-3-small` (1.536 dimensões) e `text-embedding-3-large` (3.072 dimensões), com entrada máxima de 8.192 tokens e um parâmetro `dimensions` para encurtar o vetor [3]. A Cloudflare Workers AI roda modelos de IA na rede da Cloudflare e se integra ao Vectorize, o banco de vetores deles [4]. Consulte o catálogo da plataforma para ver quais modelos de embedding estão disponíveis.

Para comparar modelos existe o benchmark MTEB, que cobre 8 tarefas, 58 conjuntos de dados e 112 idiomas. A conclusão dos autores é que nenhum método de embedding é o melhor em todas as tarefas [5]. Na prática: teste com os seus dados, em português se for o seu caso.

### Dimensão e armazenamento

Mais dimensões guardam mais detalhe, mas custam mais espaço e tempo de busca. Alguns modelos permitem usar só os primeiros N números do vetor. A Voyage aceita `output_dimension` e a OpenAI, `dimensions`. Se você cortar o vetor manualmente, precisa "renormalizar" (ajustar para voltar a ter tamanho 1) [1][3]. A Voyage também oferece quantização (`output_dtype`, como `int8` ou `binary`), que guarda cada número com menos precisão para reduzir o armazenamento em 4 e 32 vezes, respectivamente [1].

## Na prática

O código abaixo é uma mini busca semântica. Ele transforma três textos em vetores, transforma a pergunta do cliente em vetor e mostra qual texto está mais perto. Você deve ver o artigo sobre encerrar plano, mesmo sem a palavra "cancelar" aparecer nele. O exemplo segue a documentação da Claude [1].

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

# Gera um vetor por documento; input_type="document" avisa o modelo do papel do texto
emb_docs = vo.embed(documentos, model="voyage-4", input_type="document").embeddings

# Gera o vetor da pergunta; input_type="query" melhora a busca
emb_query = vo.embed(
    ["quero cancelar minha assinatura"], model="voyage-4", input_type="query"
).embeddings[0]

# Como os vetores da Voyage têm tamanho 1, produto escalar == cosseno
scores = np.dot(emb_docs, emb_query)

# Pega o documento com a maior pontuação (o mais próximo)
melhor = int(np.argmax(scores))
print(documentos[melhor], scores[melhor])
```

Com a OpenAI, gerar o vetor é `client.embeddings.create(input=texto, model="text-embedding-3-small")`, e o vetor está em `response.data[0].embedding` [3]. Se os vetores não forem normalizados, calcule o cosseno: produto escalar dividido pelo produto dos tamanhos dos dois vetores.

Com milhares de textos você não compara um por um na mão: usa um banco de vetores (veja [Busca vetorial](../02-rag/05-busca-vetorial.md)).

## Decisões e trade-offs

- **Embedding ou palavra-chave?** Embeddings acham sinônimos e paráfrases, mas tropeçam em nomes próprios, códigos e siglas, onde a busca por palavras (como o BM25) acerta. Em produção, combinar as duas costuma ser o melhor (busca híbrida).
- **Qualidade, custo e velocidade.** Modelos "lite" ou "small" são mais baratos e rápidos. Os "large" costumam render mais. A documentação da Claude resume essa escolha assim para a Voyage [1]. Decida com um conjunto de testes seu.
- **Dimensão menor** economiza espaço e acelera a busca, com perda pequena de qualidade em muitos casos. Meça no seu caso.
- **Use sempre o mesmo modelo.** Documentos e perguntas precisam ser transformados pelo mesmo modelo (e mesma versão). Trocar de modelo exige refazer todos os vetores.
- **Cada modelo tem limite de entrada.** São 8.192 tokens na OpenAI e 32.000 na Voyage, segundo as páginas citadas [1][3]. Textos longos precisam ser divididos em pedaços (veja [Chunking](../02-rag/01-chunking.md)). Um vetor só para um documento enorme dilui o significado.
- **Privacidade.** O texto vai para o provedor de embeddings. Verifique a política de dados dele.

## Erros comuns

- Misturar modelos de embedding diferentes no mesmo índice.
- Omitir o `input_type` na Voyage: a documentação manda usá-lo em tarefas de busca, sem deixá-lo vazio [1].
- Comparar vetores com uma medida diferente da usada no treino do modelo.
- Cortar vetores sem renormalizar [1][3].
- Achar que embeddings entendem tudo. Números, negações e termos raros do seu domínio costumam ser pontos fracos.
- Escolher o modelo pelo ranking geral, sem testar em português e no seu assunto [5].
- Esquecer de refazer os vetores depois de trocar de modelo.

## Como estudar

1. Leia a página Embeddings da documentação da Claude [1] e o guia de embeddings da OpenAI [3].
2. Leia o guia de similaridade vetorial do Pinecone [2] para entender cosseno, produto escalar e distância euclidiana com figuras.
3. Exercício: escreva 20 frases suas, formando 10 pares de paráfrases. Gere os embeddings e calcule a similaridade entre todas. Confira se a vizinha mais próxima de cada frase é a sua paráfrase. Depois repita com um modelo menor e compare.

## Conecta com

- [Janela de contexto](./05-janela-de-contexto.md): a busca por embeddings decide o que entra na janela.
- [Alucinação](./06-alucinacao.md): trazer a fonte certa reduz as invenções.
- [Tokens](./01-tokens.md): o limite de entrada dos modelos de embedding é medido em tokens.
- [RAG](../02-rag/00-visao-geral.md): o uso principal de embeddings.
- [Chunking](../02-rag/01-chunking.md): como dividir documentos antes de gerar vetores.
- [Busca vetorial](../02-rag/05-busca-vetorial.md): como encontrar os vizinhos mais próximos em escala.

## Fontes

1. Claude Docs, Embeddings. Anthropic. https://platform.claude.com/docs/en/build-with-claude/embeddings (roadmap)
2. Pinecone Learn, Vector similarity explained. https://www.pinecone.io/learn/vector-similarity/
3. OpenAI, Embeddings guide. https://developers.openai.com/api/docs/guides/embeddings (roadmap)
4. Cloudflare, Workers AI. https://developers.cloudflare.com/workers-ai/ (roadmap)
5. Muennighoff, N. et al. MTEB: Massive Text Embedding Benchmark. arXiv:2210.07316. https://arxiv.org/abs/2210.07316
