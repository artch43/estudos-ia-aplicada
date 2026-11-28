---
titulo: Prompting
etapa: 01 · Fundamentos
ordem: 3
resumo: O prompt é a especificação da tarefa; escrevê-lo com clareza, exemplos e formato definido, e medir cada mudança, é a alavanca mais barata para melhorar um sistema com IA.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Prompt é o texto com que você pede algo ao modelo. Pense nele como o briefing que você daria a um estagiário muito rápido, mas que não sabe nada sobre a sua empresa: quanto mais claro o briefing, melhor o resultado.

## Por que isso importa

Você escreve "resuma esse ticket" e, a cada chamada, recebe um resumo de tamanho e estilo diferentes. O seu programa tenta ler o resultado e quebra. O modelo não errou: a tarefa é que estava mal explicada.

Antes de pensar em técnicas mais caras, como RAG (dar documentos ao modelo) ou fine-tuning (treiná-lo), o prompt é a primeira coisa a ajustar. É rápido, não exige dados de treino e dá para desfazer. A Anthropic avisa, porém, que nem toda falha se resolve com prompt (às vezes trocar de modelo melhora custo e velocidade mais fácil) e que o guia dela pressupõe que você já tem critérios de sucesso, uma forma de testá-los e um primeiro rascunho [1].

## Como funciona

O modelo só enxerga o texto que você manda. O que não está lá, ele precisa adivinhar. Por isso os guias oficiais repetem poucas técnicas simples [2].

### 1. Seja claro e direto

Diga exatamente o que quer, para quem é a resposta e por que importa. Os modelos Claude 4 e posteriores têm um estilo mais direto e precisam de instruções explícitas [2][3]. "Resuma" é vago. "Resuma em até 3 frases, para um gerente que não conhece o produto, destacando o impacto no cliente" é claro.

### 2. Mostre exemplos (few-shot)

Se você quer um formato, mostre um. A documentação diz que exemplos são uma das formas mais confiáveis de controlar formato, tom e estrutura. O guia recomenda de 3 a 5 exemplos, relevantes e variados, dentro de tags `<example>` (vários juntos dentro de `<examples>`) para o modelo separá-los das instruções [2]. Isso funciona porque os modelos aprendem a tarefa só olhando demonstrações no texto, sem treino adicional, como mostrou o artigo do GPT-3 [5].

### 3. Separe as partes com tags

Quando o prompt mistura instruções, contexto, exemplos e a entrada do usuário, envolva cada parte numa tag (`<instructions>`, `<context>`, `<input>`). É como colocar etiquetas em pastas: o modelo não confunde uma coisa com outra [2].

### 4. Dê um papel e contexto

Um system prompt (a instrução geral, que vale para toda a conversa) pode dizer quem o modelo é ("você é analista de suporte da empresa X") e o que ele precisa saber. Isso orienta tom e escopo [2].

### 5. Documentos longos primeiro

Para textos grandes, a recomendação oficial é pôr os documentos no começo do prompt, antes da pergunta, das instruções e dos exemplos. Isso melhora o resultado em todos os modelos [2].

### 6. Defina o formato da resposta

Diga como quer a saída: lista, JSON, tags. Um detalhe curioso: o estilo do seu prompt contagia a resposta, e prompts sem markdown tendem a gerar respostas com menos markdown [2]. Quando o seu código precisa ler a resposta, prefira [structured output](07-structured-output.md).

### 7. Deixe o modelo "pensar" quando a tarefa é difícil

Em problemas de várias etapas, raciocinar antes de responder ajuda. Nos modelos atuais da Anthropic isso é um recurso chamado thinking, controlado pelo parâmetro `effort`; o guia também descreve pedir o raciocínio passo a passo no próprio prompt quando o thinking está desligado [2]. Alguns modelos, como o Haiku 5.5, podem recusar prompts que pedem para escrever o raciocínio dentro da resposta; nesses, confie no thinking do próprio modelo [3].

### Medir, não sentir

Um prompt é como uma receita: só dá para saber se melhorou provando várias vezes. O ciclo é: definir o que é "bom", montar casos de teste, rodar, mudar uma coisa e rodar de novo. A OpenAI descreve o mesmo ciclo (avaliar, ajustar o prompt, e só depois considerar fine-tuning) [6]. A etapa de Evals deste roadmap aprofunda isso.

## Na prática

O código abaixo classifica um ticket de suporte numa categoria. Ele usa papel (system), três exemplos e tags. Você vai ver a categoria impressa, por exemplo `duvida`.

```python
import anthropic

client = anthropic.Anthropic()

# Instrução geral: papel e formato da resposta
SYSTEM = """Você classifica tickets de suporte de uma empresa de software.
Responda apenas com uma das categorias: cobranca, bug, duvida, cancelamento."""

# Exemplos e ticket dentro de tags, para o modelo separar instrução de dado
PROMPT = """<examples>
<example>
<ticket>Fui cobrado duas vezes este mês.</ticket>
<categoria>cobranca</categoria>
</example>
<example>
<ticket>Quero encerrar meu plano hoje.</ticket>
<categoria>cancelamento</categoria>
</example>
<example>
<ticket>O botão de exportar não faz nada.</ticket>
<categoria>bug</categoria>
</example>
</examples>

Classifique o ticket abaixo. Responda só com a categoria.

<ticket>{ticket}</ticket>"""

resposta = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=1024,   # folga caso o modelo use thinking
    system=SYSTEM,
    messages=[{"role": "user", "content": PROMPT.format(ticket="Como troco a senha?")}],
)

# Pega o bloco de texto pelo tipo (não assuma que é o primeiro bloco)
texto = next(b.text for b in resposta.content if b.type == "text")
print(texto)
```

Dois cuidados vindos da documentação de migração: não envie `temperature` nem `top_p` ao Sonnet 5.5, pois retornam erro [4]; e não termine `messages` com uma fala do assistente (técnica chamada prefill), que também é rejeitada em modelos recentes [3]. Para forçar formato, use structured outputs [3].

Exercício de medição: guarde 20 tickets reais com a categoria certa, rode o prompt e conte os acertos. Mude uma coisa (mais um exemplo, outra instrução) e conte de novo.

## Decisões e trade-offs

- **Sem exemplos ou com exemplos?** Comece sem. Se formato ou critério ficarem inconsistentes, adicione de 3 a 5 exemplos variados [2]. Cada exemplo custa tokens em toda chamada.
- **Prompt longo ou curto?** Detalhe ajuda até certo ponto; instruções contraditórias ou repetidas confundem. Corte o que não muda o resultado.
- **Prompt, RAG ou fine-tuning?** A ordem comum é prompt, depois RAG (se faltar conhecimento) e só depois fine-tuning. Veja [Fine-tuning](04-fine-tuning.md).
- **Sem rascunho inicial?** A Anthropic oferece um notebook "metaprompt" que gera um primeiro prompt para você [1].
- **Trocou de modelo?** Teste de novo: o mesmo prompt pode render diferente [2].

## Erros comuns

- Ajustar o prompt olhando 2 ou 3 casos, sem conjunto de teste.
- Mudar várias coisas de uma vez e não saber o que melhorou.
- Pedir muitas tarefas diferentes num prompt só.
- Exemplos todos iguais: o modelo copia o padrão em vez de generalizar.
- Misturar a entrada do usuário com as instruções, sem delimitar, o que confunde o modelo e facilita ataques de prompt injection.
- Deixar a regra importante implícita em vez de escrevê-la.
- Seguir um tutorial antigo sem checar o guia atual. O tutorial interativo da Anthropic avisa que foi escrito para modelos Claude 3 [7].

## Como estudar

1. Leia o overview de prompt engineering [1] e depois o "Prompting best practices" [2].
2. Faça o tutorial interativo da Anthropic [7]; ele é antigo, então onde divergir, siga o guia atual. O repositório de cursos [8] tem ainda trilhas de uso real e de avaliação de prompts, e está arquivado (somente leitura).
3. Exercício: escolha uma tarefa (classificar, extrair, resumir). Escreva um prompt simples, monte 20 casos de teste e melhore o prompt em 3 rodadas, anotando a nota de cada versão.

## Conecta com

- [Tokens](01-tokens.md): cada palavra do prompt custa tokens.
- [Janela de contexto](05-janela-de-contexto.md): prompt e exemplos disputam espaço.
- [Structured output](07-structured-output.md): garante o formato que o prompt só pede.
- [Alucinação](06-alucinacao.md): reduzida dando a fonte no contexto e permitindo "não sei".
- [Fine-tuning](04-fine-tuning.md): para quando o prompt não basta.

## Fontes

1. Claude Docs, "Prompt engineering overview", Anthropic. https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview (roadmap)
2. Claude Docs, "Prompting best practices", Anthropic. https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
3. Claude Haiku 5.5 migration guide, Anthropic. https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide
4. Claude Sonnet 5.5 migration guide, Anthropic. https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide
5. Brown et al., "Language Models are Few-Shot Learners". https://arxiv.org/abs/2005.14165
6. OpenAI, "Model optimization". https://developers.openai.com/api/docs/guides/model-optimization
7. Anthropic, prompt-eng-interactive-tutorial (GitHub), citado pelo overview [1]. https://github.com/anthropics/prompt-eng-interactive-tutorial
8. Anthropic Courses (GitHub). https://github.com/anthropics/courses (roadmap)
