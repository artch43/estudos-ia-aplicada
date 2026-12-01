---
titulo: Prompting
etapa: 01 · Fundamentos
ordem: 3
resumo: O prompt é a especificação da tarefa; escrevê-lo com clareza, exemplos e formato definido, e medir cada mudança, é a alavanca mais barata para melhorar um sistema com IA.
tempo_leitura: 13 min
atualizado_em: 2026-11-29
video: videos/01-fundamentos/prompting.mp4
---

## Em um parágrafo

Prompt é o texto com que você pede algo ao modelo. Pense nele como o briefing que você daria a um estagiário muito rápido, mas que não sabe nada sobre a sua empresa: <mark>quanto mais claro o briefing, melhor o resultado</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa de um bom prompt: papel e contexto, a tarefa clara, exemplos e formato de saída entram juntos; o modelo responde; você testa com casos reais e ajusta uma coisa por vez."><defs><marker id="seta-prompting" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Contexto</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">quem, para quê</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-prompting)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Tarefa</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">clara e direta</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-prompting)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">diga o que fazer,</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">não só o que evitar</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Exemplos</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">poucos e bons</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-prompting)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">mostram melhor</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">que explicar</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Formato</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">como responder</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-prompting)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Testar</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">casos reais</text></svg></figure>

## Por que isso importa

Você escreve "resuma esse ticket" e, a cada chamada, recebe um resumo de tamanho e estilo diferentes. O seu programa tenta ler o resultado e quebra. O modelo não errou: a tarefa é que estava mal explicada.

Antes de pensar em técnicas mais caras, como RAG (dar documentos ao modelo) ou fine-tuning (treiná-lo), <mark>o prompt é a primeira coisa a ajustar</mark>. É rápido, não exige dados de treino e dá para desfazer. A Anthropic avisa, porém, que nem toda falha se resolve com prompt (às vezes trocar de modelo melhora custo e velocidade mais fácil) e que o guia dela pressupõe que você já tem critérios de sucesso, uma forma de testá-los e um primeiro rascunho [1].

## Como funciona

### A ideia central: o modelo só enxerga o que está no texto

O modelo não conhece a sua empresa, o seu cliente nem o que você pensou ao escrever. <mark>Ele só tem o texto que você manda</mark>. O que não está lá, ele precisa adivinhar, e um bom palpite ainda é um palpite.

Imagine entregar a um freelancer este bilhete: "Resuma esse ticket." Ele pode escrever uma linha, um parágrafo ou uma lista. Agora imagine este: "Resuma em até 3 frases, para um gerente que não conhece o produto, destacando o impacto no cliente." <mark>A segunda versão não é mais "inteligente", é só mais completa</mark>. Os guias oficiais repetem poucas técnicas simples, que formam o resto desta seção.

### As partes de um bom prompt

Um prompt de produção costuma ter cinco pedaços, nesta ordem lógica:

1. **Papel e contexto** (no *system prompt*, a instrução geral que vale para toda a conversa): quem o modelo é e o que ele precisa saber.
2. **Documentos ou dados** longos, se houver.
3. **Instruções:** o que fazer, com que critério, para quem.
4. **Exemplos** do resultado esperado.
5. **A entrada atual** (o ticket, a pergunta do usuário), separada do resto.

![Pilha de quatro blocos que formam o prompt do classificador de tickets de suporte. Bloco 1, system: "Você classifica tickets de suporte de uma empresa de software. Responda apenas com uma das categorias: cobranca, bug, duvida, cancelamento." Bloco 2, exemplos: três exemplos (cobrado duas vezes = cobranca, encerrar o plano = cancelamento, botão de exportar = bug). Bloco 3, instrução: "Classifique o ticket abaixo. Responda só com a categoria." Esses três blocos são fixos em toda chamada. Bloco 4, entrada, em dourado: o ticket "Como troco a senha?", o único que muda a cada chamada. Uma seta leva à resposta do modelo: "duvida".](./img/anatomia-do-prompt.png)

### 1. Seja claro e direto

Diga exatamente o que quer, para quem é a resposta e por que importa. A documentação diz que os modelos Claude respondem bem a instruções claras e explícitas, e que, se você quer que o modelo faça mais do que a tarefa estritamente pede, deve pedir isso explicitamente em vez de esperar que ele deduza. O mesmo guia observa que explicar o motivo de uma instrução ajuda o modelo a entender o seu objetivo e a dar respostas mais direcionadas [2].

Compare:

- Vago: "Resuma."
- Claro: "Resuma em até 3 frases, para um gerente que não conhece o produto, destacando o impacto no cliente. O resumo vai aparecer no topo de um relatório semanal."

### 2. Mostre exemplos (few-shot)

Se você quer um formato, mostre um. A documentação diz que <mark>exemplos são uma das formas mais confiáveis de controlar formato, tom e estrutura</mark>. O guia recomenda incluir de 3 a 5 exemplos, relevantes e variados, dentro de tags `<example>` (vários juntos dentro de `<examples>`) para o modelo separá-los das instruções [2].

Isso funciona porque os modelos aprendem a tarefa só olhando demonstrações no texto, sem treino adicional, como mostrou o artigo do GPT-3, que chama isso de *few-shot learning* ("aprender com poucos exemplos") [5]. Os nomes vêm da quantidade de exemplos: *zero-shot* é sem exemplo nenhum, *one-shot* é com um, *few-shot* é com alguns.

Mas e se os exemplos forem todos parecidos? Aí o modelo copia o padrão. Por isso o guia pede exemplos variados. Uma sugestão que não vem do guia: inclua um caso fácil, um difícil e pelo menos um que pareça de uma categoria mas seja de outra.

### 3. Separe as partes com tags

Quando o prompt mistura instruções, contexto, exemplos e a entrada do usuário, envolva cada parte numa tag (`<instructions>`, `<context>`, `<input>`). É como colocar etiquetas em pastas: o modelo não confunde uma coisa com outra. Isso também ajuda a segurança: uma tag em volta da entrada do usuário deixa claro onde começa o dado e termina a instrução, embora não seja uma proteção completa contra *prompt injection* (texto malicioso escondido na entrada, assunto da etapa de segurança).

### 4. Dê um papel e contexto

Um system prompt pode dizer quem o modelo é ("você é analista de suporte da empresa X") e o que ele precisa saber. A documentação afirma que definir um papel no system prompt orienta o comportamento e o tom, e que até uma única frase já faz diferença.

### 5. Documentos longos primeiro

Para textos grandes, a recomendação oficial é pôr os documentos e entradas longas no começo do prompt, acima da pergunta, das instruções e dos exemplos. A documentação diz que isso melhora o desempenho em todos os modelos [2].

### 6. Defina o formato da resposta

Diga como quer a saída: lista, JSON, tags. Um detalhe curioso: o estilo do seu prompt contagia a resposta, e prompts sem markdown tendem a gerar respostas com menos markdown. Quando o seu código precisa ler a resposta, prefira [structured output](07-structured-output.md), que garante o formato em vez de só pedi-lo.

### 7. Deixe o modelo "pensar" quando a tarefa é difícil

Em problemas de várias etapas, raciocinar antes de responder ajuda. Nos modelos atuais da Anthropic isso é um recurso chamado *thinking*. Quando ele está desligado, dá para pedir o raciocínio passo a passo no próprio prompt [2].

### Um exemplo de melhoria, do zero

Veja uma evolução típica para a tarefa "classificar tickets":

1. **Versão 1:** "Classifique este ticket." A resposta vem como "Este ticket parece ser sobre cobrança, pois o cliente...". Útil para um humano, inútil para o seu código.
2. **Versão 2:** "Classifique o ticket em uma destas categorias: cobranca, bug, duvida, cancelamento. Responda só com a categoria." Melhor, mas casos de fronteira ("a fatura veio errada e quero cancelar") ficam inconsistentes.
3. **Versão 3:** a versão 2 mais três exemplos, incluindo um caso de fronteira com a regra de desempate ("se o cliente quer cancelar, é cancelamento, mesmo que fale de cobrança").

Cada versão resolve uma falha que você viu nos dados. Essa é a regra: <mark>o prompt cresce a partir dos erros observados, não de um palpite</mark>.

### Medir, não sentir

Um prompt é como uma receita: <mark>só dá para saber se melhorou provando várias vezes</mark>. O ciclo é: definir o que é "bom", montar casos de teste, rodar, mudar **uma** coisa e rodar de novo. A OpenAI descreve o mesmo ciclo: escrever *evals* (testes automáticos) para ter uma linha de base, ajustar o prompt, rodar os testes de novo, e só depois considerar fine-tuning [6]. A etapa de [Evals](../04-evals/01-golden-set.md) deste roadmap aprofunda isso.

Veja uma versão em miniatura do ciclo, em Python, sem API: um "modelo" simulado por regras (apenas para mostrar o mecanismo de medição), duas versões dele e 8 tickets com a categoria certa:

```
v1: 50% (4/8)
   erro: ('O botão de exportar não faz nada.', 'bug', 'duvida')
   erro: ('A fatura veio com valor errado.', 'cobranca', 'duvida')
   erro: ('O app fecha sozinho ao abrir.', 'bug', 'duvida')
   erro: ('Cancelem minha conta, por favor.', 'cancelamento', 'duvida')
v2: 100% (8/8)
```

O valor aqui não é o número, que é de brinquedo, e sim a lista de erros: ela diz exatamente o que a versão seguinte precisa corrigir. Com um modelo de verdade, o procedimento é idêntico, e cada chamada ao modelo troca a função `classificar`.

## Na prática

### Sem código

Abra um chat (como o claude.ai) e peça a mesma tarefa de duas formas. Primeiro, só "Resuma este texto:" com um parágrafo qualquer colado. Depois, em outra conversa, peça "Resuma em até 3 frases, para um gerente que não conhece o assunto, destacando o impacto". Compare tamanho, tom e utilidade das duas respostas.

Em seguida, teste exemplos (few-shot). Peça para classificar três frases como "positivo" ou "negativo" sem exemplo, e depois mostrando dois exemplos já classificados antes da frase nova. Observe se o formato da resposta fica mais parecido com o dos seus exemplos.

### Com código

O código abaixo classifica um ticket de suporte numa categoria. Ele usa papel (system), três exemplos e tags. Você vai ver a categoria impressa, por exemplo `duvida`.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
import anthropic

client = anthropic.Anthropic()  # lê a chave ANTHROPIC_API_KEY do ambiente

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

Dois cuidados vindos da documentação de migração. Primeiro, não envie `temperature` nem `top_p` ao Sonnet 5.5, pois retornam erro (veja [Temperatura e top-p](02-temperatura-e-top-p.md)). Segundo, não termine `messages` com uma fala do assistente, técnica que pré-escreve o começo da resposta. Para forçar formato, use structured outputs [3][4].

Exercício de medição: guarde 20 tickets reais com a categoria certa, rode o prompt e conte os acertos. Mude uma coisa (mais um exemplo, outra instrução) e conte de novo.

## Decisões e trade-offs

- **Sem exemplos ou com exemplos?** Comece sem. Se formato ou critério ficarem inconsistentes, adicione de 3 a 5 exemplos variados. Cada exemplo custa tokens em toda chamada (veja [Tokens](01-tokens.md)).
- **Prompt longo ou curto?** Detalhe ajuda até certo ponto; instruções contraditórias ou repetidas confundem. Corte o que não muda o resultado.
- **Tom das instruções.** Gritar ("CRITICAL: você DEVE...") costuma ser desnecessário em modelos recentes; o guia observa que modelos mais responsivos ao system prompt podem passar do ponto com linguagem agressiva, e recomenda usar linguagem normal [2].
- **Prompt, RAG ou fine-tuning?** A ordem comum é prompt, depois RAG (se faltar conhecimento) e só depois fine-tuning. Veja [Fine-tuning](04-fine-tuning.md).
- **Sem rascunho inicial?** A Anthropic oferece um notebook "metaprompt" que gera um primeiro prompt para você [1].
- **Trocou de modelo?** Teste de novo: o mesmo prompt pode render diferente.

## Erros comuns

- <mark>Ajustar o prompt olhando 2 ou 3 casos, sem conjunto de teste</mark>.
- Mudar várias coisas de uma vez e não saber o que melhorou.
- Pedir muitas tarefas diferentes num prompt só.
- Misturar a entrada do usuário com as instruções, sem delimitar, o que confunde o modelo e facilita ataques de prompt injection.
- Deixar a regra importante implícita, esperando que o modelo "adivinhe o que você quis dizer".
- Seguir um tutorial antigo sem checar o guia atual. O tutorial interativo da Anthropic avisa que foi escrito para modelos Claude 3 [7].

## Resumo para fixar

- O modelo só vê o texto do prompt. O que não está escrito, ele adivinha.
- Seja específico: tarefa, público, formato, critério de decisão e o motivo.
- Exemplos (3 a 5, variados) são a forma mais confiável de fixar formato e tom.
- Separe instruções, documentos, exemplos e entrada com tags; coloque documentos longos no topo.
- Meça sempre: um conjunto de casos de teste, uma mudança por vez, e olhe os erros, não só a nota.
- Confira a documentação do modelo atual: `temperature` e prefill, por exemplo, não funcionam em `claude-sonnet-5-5`.

## Para ir além

- **Parâmetro `effort`.** Nos modelos atuais da Anthropic, o thinking é controlado por esse parâmetro [2].
- **Recusa de raciocínio escrito.** Alguns modelos, como o Haiku 5.5, podem recusar prompts que pedem para escrever o raciocínio dentro da resposta; nesses, confie no thinking do próprio modelo [3].
- **Prefill.** Terminar `messages` com uma fala do assistente (pré-escrever o começo da resposta) retorna erro 400 no Sonnet 5.5; a conversa deve terminar com uma mensagem do usuário [4].
- **Tags de exemplos.** O guia recomenda `<example>` para cada exemplo e `<examples>` para o conjunto [2].

## Como estudar

1. Leia o overview de prompt engineering e depois o "Prompting best practices" [1][2].
2. Faça o tutorial interativo da Anthropic; ele é antigo, então onde divergir, siga o guia atual. O repositório de cursos tem ainda trilhas de uso real e de avaliação de prompts, e está arquivado (somente leitura) [7][8].
3. Assista a um dos vídeos abaixo.
4. Exercício: escolha uma tarefa (classificar, extrair, resumir). Escreva um prompt simples, monte 20 casos de teste e melhore o prompt em 3 rodadas, anotando a nota de cada versão. Resultado esperado: a nota sobe nas primeiras rodadas e estaciona; a lista de erros restantes mostra se o problema é o prompt ou se você precisa de outra técnica.

## Vídeos para estudar

- **"Explicando Zero, One Few shot | Engenharia de Prompt | Curso Gratuito Aula 3"**, canal Bruno Lobo Pinheiro, cerca de 15 minutos, em português. Aula sobre zero-shot, one-shot e few-shot. Serve para quem quer ver a diferença entre dar ou não exemplos. https://www.youtube.com/watch?v=FylvYZ-_McA
- **"Prompting 101 | Code w/ Claude"**, canal Anthropic, cerca de 25 minutos, em inglês. Palestra do canal oficial da Anthropic sobre como escrever prompts. Serve para ver a abordagem de quem faz o modelo. https://www.youtube.com/watch?v=ysPbXH0LpIE
- **"Engenharia de Prompt: O Guia Definitivo"**, canal Bruno Picinini, cerca de 87 minutos, em português. Curso longo sobre o tema. Serve para quem quer uma imersão completa em português depois da leitura. https://www.youtube.com/watch?v=1VDcke66TRE

## Conecta com

- [Tokens](01-tokens.md): cada palavra do prompt custa tokens.
- [Temperatura e top-p](02-temperatura-e-top-p.md): o que controla a variação entre chamadas.
- [Janela de contexto](05-janela-de-contexto.md): prompt e exemplos disputam espaço.
- [Structured output](07-structured-output.md): garante o formato que o prompt só pede.
- [Alucinação](06-alucinacao.md): reduzida dando a fonte no contexto e permitindo "não sei".
- [Fine-tuning](04-fine-tuning.md): para quando o prompt não basta.
- [Golden set](../04-evals/01-golden-set.md): o conjunto de casos de teste para medir o prompt.

## Fontes

1. Claude Docs, "Prompt engineering overview", Anthropic. https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview (roadmap)
2. Claude Docs, "Prompting best practices", Anthropic. https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
3. Claude Haiku 5.5 migration guide, Anthropic. https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide
4. Claude Sonnet 5.5 migration guide, Anthropic. https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide
5. Brown et al., "Language Models are Few-Shot Learners". https://arxiv.org/abs/2005.14165
6. OpenAI, "Model optimization". https://developers.openai.com/api/docs/guides/model-optimization
7. Anthropic, prompt-eng-interactive-tutorial (GitHub), citado pelo overview [1]. https://github.com/anthropics/prompt-eng-interactive-tutorial
8. Anthropic Courses (GitHub). https://github.com/anthropics/courses (roadmap)
