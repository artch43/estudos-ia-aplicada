---
titulo: Visão geral de RAG
etapa: 02 · RAG
ordem: 0
resumo: "Como fazer a IA responder com base nos seus documentos: dividir, indexar, buscar, reordenar e citar a fonte."
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## O que é RAG, em palavras simples

RAG significa "geração aumentada por recuperação" (Retrieval-Augmented Generation). A ideia cabe numa cena do dia a dia: uma prova com consulta. Em vez de decorar tudo, você folheia o material, acha as páginas certas e responde com base nelas. Quem vai bem nessa prova não é quem sabe mais, e sim quem acha rápido a página certa e lê com atenção.

Com IA é igual. O modelo não conhece os dados da sua empresa, e esses dados não cabem todos de uma vez na janela de contexto (o espaço de texto que o modelo lê em cada chamada). Então, antes de responder, o sistema busca só os trechos relevantes e os entrega ao modelo junto com a pergunta.

Repare que isso muda onde está o problema. Se a resposta saiu errada, a pergunta útil quase nunca é "o modelo é ruim?", e sim "o trecho certo chegou até ele?". Esta etapa inteira existe para você controlar essa chegada: cortar bem, guardar bem, buscar bem, reordenar e provar de onde veio.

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

- O chunking decide o que pode ser encontrado. Se o pedaço está mal cortado, nenhuma etapa seguinte o conserta.
- A busca vetorial e a BM25 trazem muitos candidatos (por exemplo, 50). O reranking reduz a poucos (por exemplo, 5).
- Os metadados guardados no banco (documento, página, minuto) são o que permite citar a fonte no final.
- Cada etapa pode ser medida separadamente. Isso será tema da etapa de Evals: quando o RAG erra, quase sempre é na busca, e não na geração.

## Projeto prático: RAG de uma base de conhecimento

### Objetivo

Construir um sistema que responde perguntas sobre um conteúdo real que você conhece, citando de onde tirou cada resposta. O projeto percorre todos os tópicos da etapa, e a regra de ouro é mudar **uma coisa por vez** e medir.

### Escolha o conteúdo

Algo que você domine, para saber se as respostas estão certas: documentação de um produto, PDFs, artigos, ou transcrições de vídeos e podcasts. Comece pequeno: entre 20 e 100 páginas (ou 2 a 5 horas de áudio) já bastam. Evite conteúdo que você não conhece: sem isso, você não consegue dizer se a resposta está certa.

### Passos sugeridos

1. **Prepare o conteúdo.** Reúna os arquivos e converta tudo para texto limpo. Para áudio, use o Whisper e guarde os minutos ([RAG multimodal](04-rag-multimodal.md)). Confira alguns textos à mão: PDF mal extraído (colunas misturadas, rodapés no meio das frases) estraga tudo adiante.
2. **Escolha 15 a 20 perguntas de teste.** Escreva a pergunta e onde está a resposta (documento e página ou minuto). Inclua 3 ou 4 perguntas cuja resposta não existe no conteúdo. Misture tipos: umas com palavras do próprio texto, outras com sinônimos, e pelo menos duas com um código ou sigla exata. Você vai usá-las ao longo de todo o projeto.
3. **Faça o chunking.** Comece com pedaços de 256 a 512 tokens e guarde documento, página ou minuto em cada um ([Chunking](01-chunking.md)).
4. **Gere os embeddings e indexe.** Pode ser Postgres com pgvector, que costuma bastar ([Vector database](02-vector-database.md)). Use o mesmo modelo de embedding na indexação e na consulta.
5. **Implemente a busca vetorial.** Para cada pergunta de teste, veja se o pedaço certo está entre os 20 primeiros ([Busca vetorial](05-busca-vetorial.md)). Anote o resultado: é a sua linha de base.
6. **Gere a resposta com citações.** Envie os melhores pedaços à Claude API com citações ligadas, e instrua o modelo a dizer "não sei" quando não houver base ([Citações](07-citacoes.md)).
7. **Melhore a busca, uma mudança por vez.** Acrescente BM25 com fusão por RRF ([Busca híbrida](06-busca-hibrida-bm25.md)). Depois, um reranker ([Reranking](03-reranking.md)). Depois, teste outros tamanhos de pedaço. Após cada mudança, rode as perguntas de teste e anote o resultado numa tabela.
8. **Interface simples.** Pode ser um script de terminal ou uma página que mostre a resposta e, ao lado, os trechos citados com documento e página (ou minuto).

### Critérios de pronto

- [ ] O conteúdo está indexado, com origem (documento e página ou minuto) guardada em cada pedaço.
- [ ] Para pelo menos 80% das suas perguntas de teste, o pedaço correto aparece entre os 5 primeiros recuperados. Se não chegar lá, investigue chunking e busca antes de mexer no prompt.
- [ ] Toda resposta mostra as fontes, e ao conferir 10 respostas por amostragem, as citações de fato sustentam o que foi dito.
- [ ] Nas perguntas sem resposta no conteúdo, o sistema diz que não sabe em vez de inventar.
- [ ] Você tem uma tabelinha antes/depois comparando busca só vetorial, híbrida e híbrida com reranking nas suas perguntas de teste.
- [ ] Você consegue explicar, em 2 minutos, por que escolheu o tamanho de pedaço e o banco que usou.

O número de 80% é uma meta de partida sugerida, não um padrão da indústria; ajuste ao seu caso.

### Armadilhas comuns

- **Mexer no prompt quando o problema é a busca.** Antes de reescrever o prompt, olhe os pedaços que voltaram. Se o trecho certo não está entre eles, o modelo não tem como acertar.
- **Mudar várias coisas de uma vez.** Se você troca o tamanho do pedaço e o banco juntos, não sabe qual dos dois ajudou.
- **Perguntas de teste fáceis demais.** Se todas usam as palavras do texto, a busca vetorial parecerá perfeita e você só descobrirá o problema em produção. Inclua sinônimos, siglas e perguntas sem resposta.
- **Perder a origem dos pedaços.** Sem documento e página em cada chunk, não há citação possível depois.
- **Trocar o modelo de embedding sem reindexar tudo.**
- **Confiar na citação sem conferir.** Citação mostra a base da resposta; não prova que o trecho sustenta a frase. Amostre.
- **Começar pela mídia difícil.** Deixe áudio e imagem para quando o texto já funcionar.

### Dica final

Este projeto é a base das próximas etapas: servir a busca como ferramenta de um agente, medir com evals e colocar em produção. Guarde suas perguntas de teste: elas viram o golden set da etapa de Evals.

## Vídeos para estudar

Título e canal foram confirmados pelo oEmbed do YouTube em 28/11/2026; as durações vêm da página do vídeo. As descrições se baseiam só em título e duração.

- **"RAG explicado em 10 minutos"**, canal Edu - AI Engineer Brasil, cerca de 10 minutos, em português. Explica o RAG em formato curto. Para ter o panorama antes de começar a etapa. https://www.youtube.com/watch?v=SDWS2e4Bdvk
- **"RAG (Retrieval-Augmented Generation) // Dicionário do Programador"**, canal Código Fonte TV, cerca de 15 minutos, em português. Apresenta o conceito de RAG no formato "dicionário". Para quem prefere uma explicação conceitual. https://www.youtube.com/watch?v=CuPKOGdA46Q
- **"What is Retrieval-Augmented Generation (RAG)?"**, canal IBM Technology, cerca de 7 minutos, em inglês. Introdução curta ao RAG. Para reforçar a ideia central. https://www.youtube.com/watch?v=T-D1OfcDW1M
