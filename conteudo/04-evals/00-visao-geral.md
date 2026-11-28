---
titulo: Visão geral de Evals
etapa: 04 · Evals
ordem: 0
resumo: Como medir com números se uma mudança no prompt, no modelo ou na busca melhorou ou piorou o sistema, e como automatizar isso.
---

## O que esta etapa cobre

Imagine que você ajusta a receita de um bolo. Ficou melhor ou pior? Se você só "sente", pode se enganar. Se tem uma ficha de notas e vários provadores, sabe com mais segurança.

Evals ("avaliações") são isso para sistemas de IA. Você mudou o prompt (as instruções dadas ao modelo), o modelo ou o chunking (o jeito de picar os documentos em trechos): melhorou ou piorou? Evals trocam o palpite por números que dá para repetir.

A etapa percorre as peças de um sistema de avaliação:

1. Um conjunto fixo de casos de teste (golden set).
2. Um corretor automático para respostas em texto livre (LLM-as-judge), que precisa ser conferido contra humanos.
3. A execução automática a cada mudança (CI, a "integração contínua").
4. Métricas próprias para a busca de um RAG.
5. Critérios claros e do tipo sim/não, que fazem juiz e humano concordarem (rubricas).

Um fio condutor, vindo de Hamel Husain: a falta de avaliação é o gargalo de muitos produtos de IA que travam, e o valor está tanto em olhar os dados com cuidado quanto nas ferramentas [1].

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

1. **Monte o golden set (30 a 50 perguntas).** Use perguntas reais (de logs, de colegas, ou geradas por IA a partir dos seus documentos e revisadas por você). Para cada uma, registre a resposta esperada ou os fatos obrigatórios, e os IDs dos trechos ou documentos relevantes. Inclua pelo menos 5 casos difíceis: perguntas sem resposta nos documentos, perguntas ambíguas e perguntas com siglas.
2. **Meça a busca.** Escreva um script que roda só a busca e calcula recall@k, precision@k e MRR. Use o mesmo k que o seu sistema manda ao modelo. Anote o resultado inicial: é a linha de base.
3. **Defina a rubrica.** Rotule à mão 30 respostas do sistema como passou/falhou, com uma frase de crítica. Agrupe os motivos de falha e escreva de 3 a 5 critérios sim/não (por exemplo: responde à pergunta, cita a fonte, fiel ao contexto).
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

### Como saber se está bom

Você deve conseguir trocar o modelo que responde, ver o impacto em minutos e decidir com números. Se o resultado só "parece" melhor, falta caso no golden set ou critério na rubrica.

## Fontes

1. Hamel Husain. "Your AI Product Needs Evals". https://hamel.dev/blog/posts/evals/ (roadmap)
2. Promptfoo. Documentação. https://www.promptfoo.dev/docs/intro/ (roadmap)
3. Braintrust. Documentação. https://docs.braintrust.dev/ (roadmap)
4. Ragas. Documentação. https://docs.ragas.io/en/stable/ (roadmap)
5. DeepEval. "Getting started". https://deepeval.com/docs/getting-started (roadmap)
