---
titulo: Visão geral de Fundamentos
etapa: 01 · Fundamentos
ordem: 0
resumo: "O que acontece entre o texto que você manda e o texto que volta: tokens, amostragem, prompt, ajuste fino, contexto, alucinação, saída estruturada e embeddings."
---

## O que esta etapa cobre

Usar uma IA sem entender o básico é como dirigir sem saber o que o painel mostra: funciona até acender uma luz que você não entende. Esta etapa é o manual do painel.

Esta etapa explica o que acontece entre o texto que você envia e o texto que volta. Sem isso, todo o resto do roadmap (RAG, agentes, evals, produção) vira tentativa e erro. Você não precisa ter experiência com IA: cada tópico começa pela ideia simples, explica os termos novos e traz um exemplo em código, as decisões e os erros mais comuns.

O foco é o que você precisa para usar um modelo de linguagem (o tipo de IA que gera texto, como o Claude e o ChatGPT) com critério: por que a API cobra por token, por que a resposta muda de uma chamada para outra, o que cabe no contexto, por que o modelo inventa e como fazê-lo devolver dados que o seu código consegue ler.

## Por que nessa ordem

A sequência vai do mais baixo nível para o mais próximo do produto.

1. **Tokens** vêm primeiro porque tudo é medido nessa unidade: custo, limite e tamanho da resposta.
2. **Temperatura e top-p** mostram como o modelo escolhe o próximo token e de onde vem a variação.
3. **Prompting** é a primeira alavanca de controle e a mais barata.
4. **Fine-tuning** é a alavanca seguinte, e entender por que ela vem depois de prompt e RAG evita um erro caro.
5. **Janela de contexto** define o que o modelo enxerga em uma chamada.
6. **Alucinação** explica o que acontece quando a informação não está nesse contexto.
7. **Structured output** transforma a resposta em dado que o código consome.
8. **Embeddings** abrem a porta para busca semântica e para a etapa de RAG.

## Os 8 tópicos

1. [Tokens](01-tokens.md): o modelo lê e escreve pedaços de texto, e a API cobra, limita e corta por token.
2. [Temperatura e top-p](02-temperatura-e-top-p.md): o sorteio do próximo token e por que a mesma pergunta dá respostas diferentes.
3. [Prompting](03-prompting.md): o prompt como especificação da tarefa, com papel, contexto, exemplos e formato.
4. [Fine-tuning](04-fine-tuning.md): treinar o modelo muda comportamento e formato, mas não é o caminho para fatos que mudam.
5. [Janela de contexto](05-janela-de-contexto.md): tudo o que o modelo sabe numa chamada é o que está na janela, e ela é finita.
6. [Alucinação](06-alucinacao.md): o modelo gera texto provável, não verdadeiro, e como mitigar isso.
7. [Structured output](07-structured-output.md): forçar a resposta a seguir um schema para o modelo virar uma função chamável.
8. [Embeddings](08-embeddings.md): transformar texto em vetor para buscar por significado, base da busca semântica.

## Como usar esta etapa

Leia na ordem se estiver começando. Se já programa com LLMs, use a lista como mapa e vá direto ao que faltar. Todo tópico termina com fontes e um exercício curto; o hábito que mais compensa é medir antes e depois de cada mudança, o que a etapa de Evals aprofunda.
