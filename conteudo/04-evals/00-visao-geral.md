---
titulo: Visão geral de Evals
etapa: 04 · Evals
ordem: 0
resumo: Como medir com números se uma mudança no prompt, no modelo ou na busca melhorou ou piorou o sistema, e como automatizar isso.
tempo_leitura: 10 min
atualizado_em: 2026-11-29
---

## O que esta etapa cobre

Imagine que você ajusta a receita de um bolo. Ficou melhor ou pior? Se você só "sente", pode se enganar: hoje o bolo estava com fome, amanhã com pressa. Se tem uma ficha de notas, vários provadores e a mesma receita-base para comparar, sabe com mais segurança.

Evals ("avaliações") são isso para sistemas de IA. Você mudou o prompt (as instruções dadas ao modelo), o modelo ou o chunking (o jeito de picar os documentos em trechos): melhorou ou piorou? <mark>Evals trocam o palpite por números que dá para repetir.</mark>

Por que isso é necessário? Porque um modelo de linguagem responde com texto livre, e cada resposta pode sair um pouco diferente. Um teste comum de software ("a função devolve 4") não basta: a resposta pode estar certa com palavras diferentes, ou errada de um jeito sutil. Além disso, <mark>uma melhoria num ponto costuma estragar outro, e você só descobre quando um cliente reclama</mark>. Evals são a rede de segurança que avisa antes.

Um fio condutor, vindo de Hamel Husain: a falta de avaliação é o gargalo de muitos produtos de IA que travam, e o valor está tanto em olhar os dados com cuidado quanto nas ferramentas [1].

### Como as peças se encaixam

A etapa percorre cinco peças de um sistema de avaliação, e é bom enxergá-las como um ciclo, não como uma lista:

1. **Golden set:** um conjunto fixo de casos de teste. É a "prova" que você aplica toda vez.
2. **Métricas de retrieval:** réguas baratas, feitas por código, para a busca de um RAG (o sistema que busca trechos de documentos e os entrega ao modelo). Dizem se o trecho certo veio e em que posição.
3. **Rubricas:** critérios sim/não que dizem o que é uma resposta boa. Servem de ficha de correção [7].
4. **LLM-as-judge:** um modelo que aplica a rubrica em escala, nas respostas em texto livre que o código não consegue corrigir. Ele precisa ser conferido contra humanos (TPR e TNR) [8].
5. **Evals no CI:** a execução automática (CI é a "integração contínua", o robô que roda a cada mudança) que barra uma mudança que piora os números.

O ciclo fecha assim: o CI roda o golden set, as métricas e o juiz dizem o que falhou, você corrige, e as falhas reais viram casos novos no golden set. <mark>Quanto mais o sistema falha em produção, mais o conjunto de teste cresce.</mark>

![Ciclo de avaliação em cinco caixas. O golden set (50 perguntas, por exemplo "qual o prazo de reembolso?" com a fonte esperada politica-12) alimenta duas etapas: a busca, medida por recall@5 e MRR, e a resposta. A resposta passa pela rubrica com juiz, que dá critérios sim ou não. As medidas da busca e da rubrica chegam ao CI, que barra o PR se o recall@5 ficar abaixo do limite. Uma seta de volta indica que as falhas reais viram casos novos no golden set.](./img/evals-ciclo.png)

Ligando com um exemplo: a pergunta "qual o prazo de reembolso?" vive no golden set com o trecho `politica-12` como fonte esperada. A métrica de busca diz se `politica-12` veio. A rubrica diz se a resposta citou a fonte e foi fiel ao trecho. O CI repete tudo isso a cada PR.

### O que cada parte aprende do "olhar para os dados"

Todas as peças dependem de uma coisa que nenhuma ferramenta faz por você: ler respostas reais. Hamel insiste que o valor está em olhar os dados com cuidado. O estudo "Who Validates the Validators?" mostra que as pessoas só descobrem boa parte dos critérios depois de ver exemplos (o "criteria drift") [6]. Por isso, a ordem sugerida abaixo começa com casos reais, não com ferramentas.

## Ordem sugerida de estudo

A ordem do roadmap funciona bem, porque cada tópico usa o anterior:

1. [Golden set](01-golden-set.md): sem casos de teste, não há o que medir.
2. [LLM-as-judge](02-llm-as-judge.md): como corrigir texto livre em escala.
3. [Evals no CI](03-evals-no-ci.md): como tornar a medição obrigatória.
4. [Métricas de retrieval](04-metricas-de-retrieval.md): como separar o erro da busca do erro da resposta.
5. [Rubricas](05-rubricas.md): como escrever critérios que juiz e humano entendam igual.

Se você tem pressa, leia 1, 4 e 3 primeiro. <mark>Casos de teste, recall@k e CI já pegam a maioria das regressões usando só código</mark>, sem juiz LLM. O juiz e as rubricas entram para as respostas que o código não consegue avaliar.

Pré-requisito: ter passado pela etapa 02. Os exemplos avaliam um RAG, e fica mais fácil se você tiver o seu funcionando para testar.

## Tópicos

- [01 · Golden set](01-golden-set.md): casos reais fixos com resposta ou fonte esperada.
- [02 · LLM-as-judge](02-llm-as-judge.md): modelo como corretor, conferido com TPR e TNR.
- [03 · Evals no CI](03-evals-no-ci.md): Promptfoo e GitHub Actions barrando regressões.
- [04 · Métricas de retrieval](04-metricas-de-retrieval.md): recall@k, precision@k, MRR e nDCG, com exemplo calculado.
- [05 · Rubricas](05-rubricas.md): critérios sim/não e objetivos.

## Ferramentas que aparecem

| Ferramenta | Para que serve aqui |
|---|---|
| Promptfoo | Casos e verificações num arquivo YAML, juiz `llm-rubric`, GitHub Action |
| Braintrust | Datasets (conjuntos de casos), função `Eval()` e painel de experimentos |
| Ragas | Métricas prontas para RAG, como context precision e context recall |
| DeepEval | Métricas como `GEval`, rodando junto com o pytest |

São alternativas para o mesmo ciclo. Escolha uma e aprenda os conceitos, que valem em qualquer uma; um script próprio de 50 linhas também funciona. As APIs mudam, então confirme a sintaxe na documentação da versão que instalar.

## Quiz: Evals

Pense na resposta antes de abrir. Cada pergunta aplica um tópico da etapa a um caso novo; se errar, o link leva ao tópico.

<details class="quiz">
<summary><span class="quiz-n">1</span> Você mudou o prompt do seu RAG e, lendo cinco respostas, achou que "ficou melhor". Por que isso não basta para publicar?</summary>

Cinco leituras são impressão, não medida. Monte um golden set: 30 a 50 casos reais com gabarito, incluindo falhas conhecidas, casos extremos e perguntas que o sistema deve recusar, e rode a cada mudança. Compare caso por caso para ver o que melhorou e o que quebrou.

Reveja: [Golden set](01-golden-set.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">2</span> No seu golden set de 40 casos, a versão A passou em 36 e a B em 38. B é melhor?</summary>

Não dá para afirmar. Com poucos casos, os intervalos são largos, e 36/40 e 38/40 não se distinguem. Para diferenças pequenas, você precisa de centenas de casos. Olhe também quais casos mudaram, e em que área.

Reveja: [Golden set](01-golden-set.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">3</span> Seu juiz LLM concorda com o especialista em 90% dos casos. Ele está pronto?</summary>

Não necessariamente. Se 90% das respostas são boas, um juiz que aprova tudo também "acerta 90%". Meça a taxa de verdadeiros positivos e a de verdadeiros negativos (ou o kappa), num conjunto de teste separado dos exemplos usados no prompt.

Reveja: [LLM-as-judge](02-llm-as-judge.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">4</span> O juiz LLM dá notas mais altas às respostas mais longas, mesmo quando dizem menos. Que vício é esse, e o que fazer?</summary>

Viés de verbosidade. Vigie o comprimento, prefira veredictos binários com crítica escrita a notas de 1 a 5, e troque a ordem das respostas nas comparações (viés de posição). Considere um juiz de outro modelo, contra a autopreferência.

Reveja: [LLM-as-judge](02-llm-as-judge.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">5</span> Você colocou os evals no CI, mas um PR que derrubou a taxa de aprovação foi mesclado mesmo com o job vermelho. O que faltou?</summary>

Marcar o job como obrigatório na proteção de branch. Sem isso, o bloqueio é só visual. E o CI só olha o código de saída: configure o limite (por exemplo, com PROMPTFOO_PASS_RATE_THRESHOLD) para o comando falhar de verdade.

Reveja: [Evals no CI](03-evals-no-ci.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">6</span> Seu RAG responde errado. O recall@5 da busca está em 95%. Onde procurar o problema primeiro?</summary>

Na geração. Se o trecho certo vem em 95% das vezes entre os 5 enviados ao modelo, a busca está fazendo o seu trabalho. Por isso se mede a busca separada da geração. E confirme que o k da avaliação é o mesmo k que vai ao modelo.

Reveja: [Métricas de retrieval](04-metricas-de-retrieval.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">7</span> Dois sistemas trazem o trecho certo entre os 10 primeiros, mas um o coloca em 1º e o outro em 9º. Que métrica mostra a diferença?</summary>

O MRR, que mede a posição do primeiro relevante (1, 1/2, 1/3...). O recall@10 é igual nos dois, porque não enxerga a ordem. Com vários relevantes de importâncias diferentes, use o nDCG.

Reveja: [Métricas de retrieval](04-metricas-de-retrieval.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">8</span> Sua rubrica tem um critério "qualidade da resposta, de 1 a 5". Os avaliadores discordam o tempo todo. Como melhorar?</summary>

Quebre em critérios pequenos, cada um sim ou não, com uma definição de uma frase (cita a fonte? responde o que foi perguntado?). Descubra os critérios rotulando uns 30 casos reais e agrupando as falhas. Segurança entra como critério eliminatório.

Reveja: [Rubricas](05-rubricas.md)

</details>

## Vídeos para estudar

- **"Avaliações de LLM e LLM como Juiz: Fundamentos"**, canal Arize AI, cerca de 10 minutos, em português. Apresenta os fundamentos de avaliar sistemas com LLM, incluindo o juiz. Uma visão curta para abrir a etapa. https://www.youtube.com/watch?v=8QhBknQ3wbc
- **"Como Avaliar IA Sem Achismo: LLM como Juiz na Prática"**, canal Fabricio Veronez, cerca de 40 minutos, em português. Sobre avaliar IA usando LLM como juiz na prática. Para quem quer ver o assunto desenvolvido com calma. https://www.youtube.com/watch?v=32NpGOnQuQM
- **"[Evals Workshop] Mastering AI Evaluation: From Playground to Production"**, canal AI Engineer, em inglês. Workshop sobre avaliação de IA do protótipo à produção. Para um panorama mais longo da etapa. https://www.youtube.com/watch?v=9iN-cPnp7xg

## Fontes

1. Hamel Husain. "Your AI Product Needs Evals". https://hamel.dev/blog/posts/evals/ (roadmap)
2. Promptfoo. Documentação. https://www.promptfoo.dev/docs/intro/ (roadmap)
3. Braintrust. Documentação. https://docs.braintrust.dev/ (roadmap)
4. Ragas. Documentação. https://docs.ragas.io/en/stable/ (roadmap)
5. DeepEval. "Getting started". https://deepeval.com/docs/getting-started (roadmap)
6. Shreya Shankar et al. "Who Validates the Validators?" (arXiv, 2024). https://arxiv.org/abs/2404.12272
7. Anthropic. "Define success criteria and build evaluations" (Claude Docs). https://platform.claude.com/docs/en/test-and-evaluate/develop-tests
8. Hamel Husain. "Creating a LLM-as-a-Judge That Drives Business Results". https://hamel.dev/blog/posts/llm-judge/
