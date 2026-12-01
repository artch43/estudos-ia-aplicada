---
titulo: Visão geral de Fundamentos
etapa: 01 · Fundamentos
ordem: 0
resumo: "O que acontece entre o texto que você manda e o texto que volta: tokens, amostragem, prompt, ajuste fino, contexto, alucinação, saída estruturada e embeddings."
tempo_leitura: 8 min
atualizado_em: 2026-11-29
---

## O que esta etapa cobre

Usar uma IA sem entender o básico é como dirigir sem saber o que o painel mostra: funciona até acender uma luz que você não entende. Esta etapa é o manual do painel.

Pense numa viagem de táxi. Você entra, diz o destino e o carro leva você. Mas quem dirige precisa saber coisas que o passageiro ignora: como o taxímetro cobra (por quilômetro, não por minuto de conversa), quanta gasolina cabe no tanque, o que o GPS enxerga e o que não enxerga, e por que, às vezes, ele insiste num caminho errado com toda a confiança. Esta etapa ensina isso sobre um modelo de linguagem, que é o tipo de IA que gera texto, como o Claude e o ChatGPT.

Ela explica o que acontece entre o texto que você envia e o texto que volta. <mark>Sem isso, todo o resto do roadmap (RAG, agentes, evals, produção) vira tentativa e erro</mark>. Você não precisa ter experiência com IA: cada tópico começa pela ideia simples, explica os termos novos e traz um exemplo em código, as decisões e os erros mais comuns.

O foco é o que você precisa para usar um modelo com critério. Em perguntas práticas:

- **Por que a API cobra e corta por token?** E como calcular quanto uma chamada vai custar antes de enviá-la.
- **Por que a resposta muda de uma chamada para outra?** E quando isso é desejável.
- **O que cabe no contexto?** E o que acontece com o que não cabe.
- **Por que o modelo inventa?** E o que fazer a respeito.
- **Como fazê-lo devolver dados que o seu código consegue ler?**
- **Como buscar por significado, e não só por palavra exata?**

## Como as peças se encaixam

<mark>Cada tópico é uma peça de uma mesma máquina</mark>. O caminho de uma chamada é, mais ou menos, este: o seu texto é cortado em **tokens**; o modelo calcula as chances de cada próximo token e **sorteia** um (aí entram temperatura e top-p); o resultado depende do que está no **prompt** e na **janela de contexto**; se a informação necessária não está lá, o modelo pode **alucinar**; e a resposta pode ser forçada a seguir um formato (**structured output**). Dois tópicos ficam ao lado dessa linha: o **fine-tuning**, que mexe no próprio modelo, e os **embeddings**, que transformam texto em números para buscar por sentido e alimentar o RAG.

![Fluxo da esquerda para a direita: texto, tokens (tópico 1), modelo com prompting (3), janela de contexto (5) e alucinação (6), próximo token sorteado com temperatura e top-p (2), e resposta com structured output (7). Abaixo, ligados por linhas pontilhadas: embeddings (8) saindo do texto e levando a busca semântica e RAG, da próxima etapa, e fine-tuning (4) apontando para o modelo.](./img/fundamentos-mapa-da-etapa.png)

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

Uma pergunta comum: "posso pular tokens e ir direto ao prompting?". Pode, mas vai tropeçar rápido. Os tópicos 5 e 6 só fazem sentido com a noção de token em mãos (a janela é medida nele), e o 8 retoma tokens e janela para explicar a busca.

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

Leia na ordem se estiver começando. Se já programa com LLMs, use a lista como mapa e vá direto ao que faltar. Todo tópico termina com fontes e um exercício curto; <mark>o hábito que mais compensa é medir antes e depois de cada mudança</mark>, o que a etapa de Evals aprofunda.

Um ritmo possível para quem está começando: um tópico por dia, 20 a 30 minutos de leitura e 15 minutos no exercício. Em uma semana e meia você termina a etapa. O exercício importa mais do que a leitura: quase todos pedem para medir algo no seu próprio texto, e <mark>é medindo que a ideia deixa de ser abstrata</mark>.

### Exercício de integração (opcional)

Depois dos 8 tópicos, junte as peças numa mini-pesquisa sobre um texto seu (um FAQ, um contrato curto, a documentação de um projeto):

1. **Meça** o texto em tokens (tópico 1) e estime o custo de mandá-lo inteiro numa chamada.
2. **Divida** o texto em 10 a 20 trechos e gere um embedding de cada um (tópico 8).
3. **Pergunte** 5 coisas cuja resposta você sabe, transformando cada pergunta em embedding e pegando os 3 trechos mais próximos.
4. **Monte um prompt** (tópico 3) com esses trechos e a pergunta, respeitando a janela de contexto (tópico 5), e peça a resposta num formato fixo (tópico 7).
5. **Procure alucinação** (tópico 6): faça uma pergunta cuja resposta não está no texto e veja se o modelo admite que não sabe.

Critérios de pronto: você sabe dizer quantos tokens cada chamada usou e quanto custou; a busca devolve o trecho certo em pelo menos 4 das 5 perguntas; a resposta vem num formato que um programa consegue ler; e, na pergunta sem resposta no texto, o modelo diz que não tem a informação em vez de inventar.

Armadilhas comuns: contar tokens com a ferramenta de outro provedor; indexar o texto inteiro num vetor só em vez de trechos; usar modelos de embedding diferentes para os trechos e para as perguntas; esquecer de reservar espaço de saída ao calcular o contexto. Esse exercício é um RAG em miniatura, e a próxima etapa o faz crescer.

## Quiz: Fundamentos

Pense na resposta antes de abrir. Cada pergunta aplica um tópico da etapa a um caso novo; se errar, o link leva ao tópico.

<details class="quiz">
<summary><span class="quiz-n">1</span> Você trocou o modelo do seu chatbot por uma versão mais nova, manteve os mesmos prompts, e a conta do mês veio uns 30% mais alta para o mesmo número de perguntas. O que provavelmente explica isso?</summary>

Tokens. Cada modelo tem o seu tokenizador, e o mesmo texto pode virar mais pedaços no modelo novo (nos Claude 4.7 em diante, cerca de 30% a mais). Mesma pergunta, mais tokens, mais custo. Reconte o prompt com o modelo que você vai usar e revise o `max_tokens`.

Reveja: [Tokens](01-tokens.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">2</span> Você pede ao modelo um resumo de 2.000 palavras e a resposta para no meio de uma frase, sem erro. Onde você olha primeiro?</summary>

No `stop_reason`. Se vier `max_tokens`, a saída esgotou o orçamento que você reservou. Entrada e saída dividem o espaço: aumente `max_tokens` com folga ou peça um texto menor.

Reveja: [Tokens](01-tokens.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">3</span> Um colega quer "travar" as respostas de um classificador baixando a temperatura para zero e diz que, assim, o modelo vai sempre acertar. O que está certo e o que está errado nessa ideia?</summary>

Temperatura baixa só deixa o sorteio do próximo token quase determinístico: reduz variação, não garante resposta idêntica nem verdadeira. E alguns modelos atuais nem aceitam o parâmetro; ali, quem fixa o comportamento é o prompt e o schema.

Reveja: [Temperatura e top-p](02-temperatura-e-top-p.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">4</span> Sua empresa troca a tabela de preços toda semana e alguém propõe fazer fine-tuning para o modelo "aprender os preços". O que você responde?</summary>

Fine-tuning muda comportamento (formato, tom, critério), não é o lugar para fatos que mudam. Para preços, ponha o dado no contexto na hora da pergunta (RAG). A ordem é: avaliação, prompt, RAG e só depois fine-tuning, se volume e custo justificarem.

Reveja: [Fine-tuning](04-fine-tuning.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">5</span> Numa conversa de suporte com 80 mensagens, o modelo começa a esquecer o que o cliente disse no início, embora o total ainda caiba na janela. Por quê, e o que você faz?</summary>

A qualidade cai antes do limite (context rot), e o que está no meio de muito texto é o que mais se perde. Resuma turnos antigos, anote os fatos importantes fora da janela e recoloque só o que for preciso.

Reveja: [Janela de contexto](05-janela-de-contexto.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">6</span> Você deu ao modelo o contrato de um cliente e perguntou a multa por rescisão. O contrato não fala disso, mas o modelo respondeu "10% do valor" com toda a confiança. Que três mudanças no pedido reduzem esse tipo de erro?</summary>

Dar a fonte (o contrato já está lá), permitir explicitamente "não sei" e exigir citação do trecho que sustenta a resposta. Depois meça com perguntas que o material não responde, contando acerto, erro e abstenção.

Reveja: [Alucinação](06-alucinacao.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">7</span> Com structured output ligado, o JSON sempre chega válido, mas às vezes o campo <code>valor_total</code> vem com um número que não bate com a soma dos itens. O schema falhou?</summary>

Não. O schema garante a forma, não o conteúdo. Valide o conteúdo no código (some os itens e compare) e confira o `stop_reason`, porque `max_tokens` ou `refusal` podem quebrar até a forma.

Reveja: [Structured output](07-structured-output.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">8</span> A busca semântica do seu FAQ acha "como cancelo meu plano?" quando o usuário pergunta "quero encerrar a assinatura", mas falha quando ele digita o código do erro "E-4012". Por quê, e como resolver?</summary>

Embeddings capturam sentido, então são ótimos para paráfrases e fracos em códigos e nomes exatos. Combine com busca por palavra-chave (busca híbrida). E confira se perguntas e documentos passam pelo mesmo modelo de embedding.

Reveja: [Embeddings](08-embeddings.md)

</details>

## Vídeos para estudar

- **"[1hr Talk] Intro to Large Language Models"**, canal Andrej Karpathy, em inglês. Introdução geral aos modelos de linguagem; um bom panorama da etapa para quem entende inglês. https://www.youtube.com/watch?v=zjkBMFhNj_g
- **"Deep Dive into LLMs like ChatGPT"**, canal Andrej Karpathy, em inglês. Mergulho mais longo em como esses modelos funcionam; para quem quer ir além do panorama. https://www.youtube.com/watch?v=7xTGNNLPyMI
- **"Transformers, the tech behind LLMs | Deep Learning Chapter 5"**, canal 3Blue1Brown, em inglês. Explicação visual da tecnologia por trás dos modelos de linguagem. https://www.youtube.com/watch?v=wjZofJX0v4M
