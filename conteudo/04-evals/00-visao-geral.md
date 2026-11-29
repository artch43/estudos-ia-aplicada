---
titulo: Visão geral de Evals
etapa: 04 · Evals
ordem: 0
resumo: Como medir com números se uma mudança no prompt, no modelo ou na busca melhorou ou piorou o sistema, e como automatizar isso.
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## O que esta etapa cobre

Imagine que você ajusta a receita de um bolo. Ficou melhor ou pior? Se você só "sente", pode se enganar: hoje o bolo estava com fome, amanhã com pressa. Se tem uma ficha de notas, vários provadores e a mesma receita-base para comparar, sabe com mais segurança.

Evals ("avaliações") são isso para sistemas de IA. Você mudou o prompt (as instruções dadas ao modelo), o modelo ou o chunking (o jeito de picar os documentos em trechos): melhorou ou piorou? Evals trocam o palpite por números que dá para repetir.

Por que isso é necessário? Porque um modelo de linguagem responde com texto livre, e cada resposta pode sair um pouco diferente. Um teste comum de software ("a função devolve 4") não basta: a resposta pode estar certa com palavras diferentes, ou errada de um jeito sutil. Além disso, uma melhoria num ponto costuma estragar outro, e você só descobre quando um cliente reclama. Evals são a rede de segurança que avisa antes.

Um fio condutor, vindo de Hamel Husain: a falta de avaliação é o gargalo de muitos produtos de IA que travam, e o valor está tanto em olhar os dados com cuidado quanto nas ferramentas [1].

### Como as peças se encaixam

A etapa percorre cinco peças de um sistema de avaliação, e é bom enxergá-las como um ciclo, não como uma lista:

1. **Golden set:** um conjunto fixo de casos de teste. É a "prova" que você aplica toda vez.
2. **Métricas de retrieval:** réguas baratas, feitas por código, para a busca de um RAG (o sistema que busca trechos de documentos e os entrega ao modelo). Dizem se o trecho certo veio e em que posição.
3. **Rubricas:** critérios sim/não que dizem o que é uma resposta boa. Servem de ficha de correção [7].
4. **LLM-as-judge:** um modelo que aplica a rubrica em escala, nas respostas em texto livre que o código não consegue corrigir. Ele precisa ser conferido contra humanos (TPR e TNR) [8].
5. **Evals no CI:** a execução automática (CI é a "integração contínua", o robô que roda a cada mudança) que barra uma mudança que piora os números.

O ciclo fecha assim: o CI roda o golden set, as métricas e o juiz dizem o que falhou, você corrige, e as falhas reais viram casos novos no golden set. Quanto mais o sistema falha em produção, mais o conjunto de teste cresce.

![Ciclo de avaliação em cinco caixas. O golden set (50 perguntas, por exemplo "qual o prazo de reembolso?" com a fonte esperada politica-12) alimenta duas etapas: a busca, medida por recall@5 e MRR, e a resposta. A resposta passa pela rubrica com juiz, que dá critérios sim ou não. As medidas da busca e da rubrica chegam ao CI, que barra o PR se o recall@5 ficar abaixo do limite. Uma seta de volta indica que as falhas reais viram casos novos no golden set.](./img/evals-ciclo.png)

Ligando com um exemplo: a pergunta "qual o prazo de reembolso?" vive no golden set com o trecho `politica-12` como fonte esperada. A métrica de busca diz se `politica-12` veio. A rubrica diz se a resposta citou a fonte e foi fiel ao trecho. O CI repete tudo isso a cada PR.

### O que cada parte aprende do "olhar para os dados"

Todas as peças dependem de uma coisa que nenhuma ferramenta faz por você: ler respostas reais. Hamel insiste que o valor está em olhar os dados com cuidado [1]. O estudo "Who Validates the Validators?" mostra que as pessoas só descobrem boa parte dos critérios depois de ver exemplos (o "criteria drift") [6]. Por isso, a ordem sugerida abaixo começa com casos reais, não com ferramentas.

## Ordem sugerida de estudo

A ordem do roadmap funciona bem, porque cada tópico usa o anterior:

1. [Golden set](01-golden-set.md): sem casos de teste, não há o que medir.
2. [LLM-as-judge](02-llm-as-judge.md): como corrigir texto livre em escala.
3. [Evals no CI](03-evals-no-ci.md): como tornar a medição obrigatória.
4. [Métricas de retrieval](04-metricas-de-retrieval.md): como separar o erro da busca do erro da resposta.
5. [Rubricas](05-rubricas.md): como escrever critérios que juiz e humano entendam igual.

Se você tem pressa, leia 1, 4 e 3 primeiro. Casos de teste, recall@k e CI já pegam a maioria das regressões usando só código, sem juiz LLM. O juiz e as rubricas entram para as respostas que o código não consegue avaliar.

Pré-requisito: ter o RAG da etapa 02 funcionando, porque ele é o objeto do projeto prático.

## Tópicos

- [01 · Golden set](01-golden-set.md): casos reais fixos com resposta ou fonte esperada.
- [02 · LLM-as-judge](02-llm-as-judge.md): modelo como corretor, conferido com TPR e TNR.
- [03 · Evals no CI](03-evals-no-ci.md): Promptfoo e GitHub Actions barrando regressões.
- [04 · Métricas de retrieval](04-metricas-de-retrieval.md): recall@k, precision@k, MRR e nDCG, com exemplo calculado.
- [05 · Rubricas](05-rubricas.md): critérios sim/não e objetivos.

## Ferramentas que aparecem

| Ferramenta | Para que serve aqui |
|---|---|
| Promptfoo | Casos e verificações num arquivo YAML, juiz `llm-rubric`, GitHub Action [2] |
| Braintrust | Datasets (conjuntos de casos), função `Eval()` e painel de experimentos [3] |
| Ragas | Métricas prontas para RAG, como context precision e context recall [4] |
| DeepEval | Métricas como `GEval`, rodando junto com o pytest [5] |

São alternativas para o mesmo ciclo. Escolha uma e aprenda os conceitos, que valem em qualquer uma; um script próprio de 50 linhas também funciona. As APIs mudam, então confirme a sintaxe na documentação da versão que instalar.

## Projeto prático: Evals do seu RAG

### Objetivo

Construir um sistema de avaliação para o RAG da etapa 02 que responda, a cada mudança, a pergunta "a qualidade subiu ou caiu?". Ao final, você terá um golden set versionado, métricas de busca, um juiz LLM conferido contra rótulos humanos e um workflow de CI que bloqueia regressões.

### Passos sugeridos

1. **Monte o golden set (30 a 50 perguntas).** Use perguntas reais (de logs, de colegas, ou geradas por IA a partir dos seus documentos e revisadas por você). Para cada uma, registre a resposta esperada ou os fatos obrigatórios, e os IDs dos trechos ou documentos relevantes. Inclua pelo menos 5 casos difíceis: perguntas sem resposta nos documentos, perguntas ambíguas e perguntas com siglas. Guarde num arquivo versionado (JSONL ou YAML).
2. **Meça a busca.** Escreva um script que roda só a busca e calcula recall@k, precision@k e MRR (veja [Métricas de retrieval](04-metricas-de-retrieval.md)). Use o mesmo k que o seu sistema manda ao modelo. Anote o resultado inicial: é a linha de base.
3. **Defina a rubrica.** Rotule à mão 30 respostas do sistema como passou/falhou, com uma frase de crítica. Agrupe os motivos de falha e escreva de 3 a 5 critérios sim/não (por exemplo: responde à pergunta, cita a fonte, fiel ao contexto). Veja [Rubricas](05-rubricas.md).
4. **Construa e confira o juiz.** Faça um prompt por critério, com exemplos de crítica. Compare com os seus rótulos usando TPR e TNR, em casos que não estão no prompt. Ajuste até concordar de forma aceitável e documente os números.
5. **Junte tudo num só comando.** Ele roda busca, geração, métricas de retrieval, juiz e verificações por código, e imprime um resumo por métrica e por critério.
6. **Coloque no CI.** Crie um workflow que rode o comando em PRs que mexem em prompts, chunking, busca ou modelo. Defina um limite de aprovação e faça o job falhar abaixo dele. Use cache e, se possível, um subconjunto rápido no PR.
7. **Prove que funciona.** Abra um PR que piora algo de propósito (chunks minúsculos, prompt ruim) e confirme que o CI falha e que o resumo mostra qual métrica caiu. Depois abra um PR que melhora algo e compare os números.
8. **Realimente.** Pegue as falhas reais que o eval encontrou e acrescente-as ao golden set.

### Critérios de pronto

- Golden set com 30 a 50 casos em arquivo versionado, incluindo casos difíceis e sem resposta.
- Linha de base registrada de recall@k, MRR e taxa de aprovação por critério.
- Juiz conferido contra rótulos humanos, com TPR e TNR reportados em casos separados dos exemplos do prompt.
- Workflow de CI que falha quando a métrica cai abaixo do limite definido por você, com o motivo visível no log ou no comentário do PR.
- Evidência de que o CI pega regressão: um PR ruim barrado e um PR bom aprovado.
- Um README curto explicando como rodar no seu computador, o custo aproximado de cada execução e como adicionar um caso novo.

### Armadilhas comuns

- **Golden set tirado só da sua cabeça.** Perguntas inventadas por quem construiu o sistema são fáceis demais. Misture com perguntas reais de outras pessoas.
- **Gabarito gerado pela própria busca.** Você mede se ela concorda consigo mesma. O gabarito vem de humano.
- **Juiz que nunca foi conferido.** Um juiz sem TPR e TNR é uma opinião com cara de número.
- **Limite no chute.** Defina o limite a partir da linha de base medida, não de um valor redondo.
- **Rodar tudo em todo PR.** Se a execução leva horas e custa caro, ninguém mais a usa. Use um subconjunto no PR e o conjunto completo à noite.
- **Resultado instável.** Se o CI falha numa rodada e passa na seguinte sem mudança, o limite está apertado demais ou o golden set é pequeno demais para o ruído do juiz.
- **Esquecer os casos sem resposta.** Eles testam se o sistema diz "não sei" em vez de inventar.

### Como saber se está bom

Você deve conseguir trocar o modelo que responde, ver o impacto em minutos e decidir com números. Se o resultado só "parece" melhor, falta caso no golden set ou critério na rubrica.

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026; as durações vêm da busca do YouTube quando indicadas. As descrições se baseiam em título e canal.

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
