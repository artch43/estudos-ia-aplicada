---
titulo: Visão geral de RAG
etapa: 02 · RAG
ordem: 0
resumo: "Como fazer a IA responder com base nos seus documentos: dividir, indexar, buscar, reordenar e citar a fonte."
tempo_leitura: 10 min
atualizado_em: 2026-11-29
---

## O que é RAG, em palavras simples

RAG significa "geração aumentada por recuperação" (Retrieval-Augmented Generation). A ideia cabe numa cena do dia a dia: uma prova com consulta. Em vez de decorar tudo, você folheia o material, acha as páginas certas e responde com base nelas. Quem vai bem nessa prova não é quem sabe mais, e sim quem acha rápido a página certa e lê com atenção.

Com IA é igual. O modelo não conhece os dados da sua empresa, e esses dados não cabem todos de uma vez na janela de contexto (o espaço de texto que o modelo lê em cada chamada). Então, antes de responder, o sistema busca só os trechos relevantes e os entrega ao modelo junto com a pergunta.

Repare que isso muda onde está o problema. Se a resposta saiu errada, <mark>a pergunta útil quase nunca é "o modelo é ruim?", e sim "o trecho certo chegou até ele?"</mark>. Esta etapa inteira existe para você controlar essa chegada: cortar bem, guardar bem, buscar bem, reordenar e provar de onde veio.

Um exemplo que vai reaparecer nos tópicos: um cliente pergunta "Qual o prazo de reembolso do plano anual?". O sistema busca na base de documentos o trecho "O reembolso do plano anual pode ser pedido em até 7 dias corridos", entrega esse trecho ao modelo e a resposta sai com a fonte: "7 dias corridos [Política de reembolso, p. 3]".

## O que esta etapa cobre

O caminho completo de um RAG tem duas fases.

```
INDEXAÇÃO (feita antes, uma vez ou quando o conteúdo muda)
  documentos -> chunking -> embeddings -> vector database

CONSULTA (feita a cada pergunta)
  pergunta -> busca (vetorial + BM25) -> reranking -> IA gera a resposta -> citações
```

Cada tópico é uma peça desse caminho:

1. [Chunking](01-chunking.md): dividir documentos em pedaços do tamanho certo.
2. [Vector database](02-vector-database.md): onde guardar os vetores e os metadados.
3. [Reranking](03-reranking.md): reordenar os candidatos para entregar só os melhores.
4. [RAG multimodal](04-rag-multimodal.md): incluir áudio, vídeo e imagem.
5. [Busca vetorial](05-busca-vetorial.md): achar pedaços pelo significado.
6. [Busca híbrida (BM25)](06-busca-hibrida-bm25.md): somar a busca por palavras exatas.
7. [Citações](07-citacoes.md): mostrar de onde veio cada afirmação.

Pré-requisito: os tópicos de [Embeddings](../01-fundamentos/08-embeddings.md) e [Alucinação](../01-fundamentos/06-alucinacao.md), da etapa de Fundamentos.

## Ordem sugerida de estudo

A ordem do roadmap agrupa por tema. Para aprender, funciona melhor seguir o caminho que o dado percorre, e deixar por último o que depende do resto:

1. **Chunking:** é o começo do pipeline e a decisão que mais pesa na qualidade.
2. **Busca vetorial:** entender como o pedaço é encontrado dá sentido a todas as outras escolhas.
3. **Vector database:** agora que você sabe o que será buscado, vê onde e como guardar.
4. **Busca híbrida (BM25):** corrige o ponto cego da busca vetorial, então faz sentido logo depois dela.
5. **Reranking:** refina o que a busca trouxe. Só vale a pena depois que você enxerga como a busca erra.
6. **Citações:** fecha o ciclo, usando o que foi recuperado para uma resposta verificável.
7. **RAG multimodal:** é uma extensão (trazer outros tipos de mídia para o mesmo pipeline), então fica para quando o básico funciona com texto.

## Como as peças se encaixam

![Diagrama do caminho completo do RAG. Fase 1, preparar: documentos, chunking, embedding e banco vetorial. Fase 2, responder: pergunta, embedding, busca dos k trechos mais próximos no banco, reranking opcional, prompt com pergunta e trechos, e o modelo respondendo com citação da fonte.](./img/rag-caminho-completo.png)

- <mark>O chunking decide o que pode ser encontrado</mark>. Se o pedaço está mal cortado, nenhuma etapa seguinte o conserta.
- A busca vetorial e a BM25 trazem muitos candidatos (por exemplo, 50). O reranking reduz a poucos (por exemplo, 5).
- Os metadados guardados no banco (documento, página, minuto) são o que permite citar a fonte no final.
- Cada etapa pode ser medida separadamente. Isso será tema da etapa de Evals: <mark>quando o RAG erra, quase sempre é na busca, e não na geração</mark>.

## Quiz: RAG

Pense na resposta antes de abrir. Cada pergunta aplica um tópico da etapa a um caso novo; se errar, o link leva ao tópico.

<details class="quiz">
<summary><span class="quiz-n">1</span> Seu RAG de manuais técnicos acerta perguntas como "como trocar o filtro?", mas erra feio quando o usuário digita só o código da peça, "FX-2210". O que está faltando?</summary>

Busca lexical. A busca vetorial compara significado e tem um ponto cego em termos exatos, como códigos, siglas e nomes. Acrescente BM25 e funda as duas listas por posição (RRF), em vez de somar as notas, que não são comparáveis.

Reveja: [Busca híbrida (BM25)](06-busca-hibrida-bm25.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">2</span> Você cortou os documentos a cada 200 caracteres. As buscas trazem pedaços como "Ele deve ser feito antes do prazo.", sem dizer o que é "ele". O que mudar?</summary>

O chunking. Pedaço pequeno demais perde o contexto. Corte pela estrutura (seções, títulos), comece com 256 a 512 tokens e guarde metadados. O Contextual Retrieval vai além: cola um contexto curto antes de cada pedaço. Depois de mudar, reindexe tudo e compare com perguntas reais.

Reveja: [Chunking](01-chunking.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">3</span> Num RAG com vários clientes no mesmo banco vetorial, um teste mostra o documento da empresa B como primeiro resultado para uma pergunta da empresa A. É um problema de relevância?</summary>

Não, é de segurança. O filtro por cliente (multitenancy) precisa estar em toda consulta. E com índice aproximado, o filtro pode rodar depois da busca e devolver menos resultados que o pedido: use scan iterativo, índice parcial ou particionamento.

Reveja: [Vector database](02-vector-database.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">4</span> O trecho certo aparece em 15º lugar na busca, e você só manda os 5 primeiros para o modelo. Mexer no prompt resolve?</summary>

Não: o modelo nunca vê o trecho. Busque mais candidatos (30 a 100) e use um reranker, um cross-encoder que lê pergunta e trecho juntos e reordena. Mas o reranker só ajuda se o trecho certo estiver entre os candidatos.

Reveja: [Reranking](03-reranking.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">5</span> Você trocou o modelo de embedding para um mais novo, mas só para as perguntas. Os documentos continuam indexados com o modelo antigo. O que acontece?</summary>

A busca quebra. Os vetores de modelos diferentes vivem em espaços diferentes, e a distância entre eles não significa nada. Use o mesmo modelo (e a mesma dimensão) na indexação e na consulta; trocou o modelo, reindexe tudo.

Reveja: [Busca vetorial](05-busca-vetorial.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">6</span> Ao aumentar a base para milhões de pedaços, a busca ficou rápida com HNSW, mas às vezes deixa de trazer um resultado que a busca exata traria. Isso é um bug?</summary>

Não, é a troca da busca aproximada: velocidade em troca de recall. Meça o recall contra a busca exata numa amostra e ajuste o ef_search, que define recall e velocidade de cada consulta.

Reveja: [Busca vetorial](05-busca-vetorial.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">7</span> A empresa quer pôr no RAG 200 horas de gravações de reuniões. Qual é o caminho mais simples?</summary>

Converter para texto. Transcreva com o Whisper, guarde o minuto de cada trecho e siga o pipeline normal de chunking e busca. Guardar a origem (arquivo e minuto) é o que permite citar depois.

Reveja: [RAG multimodal](04-rag-multimodal.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">8</span> O cliente pede respostas com fontes "para não haver alucinação". As citações garantem isso?</summary>

Não. Citações tornam a alucinação detectável, não impossível: o usuário pode conferir. Confira por amostragem se o trecho citado sustenta a frase, use a função nativa de citações da Claude API, que devolve ponteiros válidos, e instrua o modelo a dizer "não sei" quando não houver base.

Reveja: [Citações](07-citacoes.md)

</details>

## Vídeos para estudar

- **"RAG explicado em 10 minutos"**, canal Edu - AI Engineer Brasil, cerca de 10 minutos, em português. Explica o RAG em formato curto. Para ter o panorama antes de começar a etapa. https://www.youtube.com/watch?v=SDWS2e4Bdvk
- **"RAG (Retrieval-Augmented Generation) // Dicionário do Programador"**, canal Código Fonte TV, cerca de 15 minutos, em português. Apresenta o conceito de RAG no formato "dicionário". Para quem prefere uma explicação conceitual. https://www.youtube.com/watch?v=CuPKOGdA46Q
- **"What is Retrieval-Augmented Generation (RAG)?"**, canal IBM Technology, cerca de 7 minutos, em inglês. Introdução curta ao RAG. Para reforçar a ideia central. https://www.youtube.com/watch?v=T-D1OfcDW1M
