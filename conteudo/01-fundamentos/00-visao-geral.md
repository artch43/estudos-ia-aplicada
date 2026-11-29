---
titulo: Visão geral de Fundamentos
etapa: 01 · Fundamentos
ordem: 0
resumo: "O que acontece entre o texto que você manda e o texto que volta: tokens, amostragem, prompt, ajuste fino, contexto, alucinação, saída estruturada e embeddings."
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## O que esta etapa cobre

Usar uma IA sem entender o básico é como dirigir sem saber o que o painel mostra: funciona até acender uma luz que você não entende. Esta etapa é o manual do painel.

Pense numa viagem de táxi. Você entra, diz o destino e o carro leva você. Mas quem dirige precisa saber coisas que o passageiro ignora: como o taxímetro cobra (por quilômetro, não por minuto de conversa), quanta gasolina cabe no tanque, o que o GPS enxerga e o que não enxerga, e por que, às vezes, ele insiste num caminho errado com toda a confiança. Esta etapa ensina isso sobre um modelo de linguagem, que é o tipo de IA que gera texto, como o Claude e o ChatGPT.

Ela explica o que acontece entre o texto que você envia e o texto que volta. Sem isso, todo o resto do roadmap (RAG, agentes, evals, produção) vira tentativa e erro. Você não precisa ter experiência com IA: cada tópico começa pela ideia simples, explica os termos novos e traz um exemplo em código, as decisões e os erros mais comuns.

O foco é o que você precisa para usar um modelo com critério. Em perguntas práticas:

- **Por que a API cobra e corta por token?** E como calcular quanto uma chamada vai custar antes de enviá-la.
- **Por que a resposta muda de uma chamada para outra?** E quando isso é desejável.
- **O que cabe no contexto?** E o que acontece com o que não cabe.
- **Por que o modelo inventa?** E o que fazer a respeito.
- **Como fazê-lo devolver dados que o seu código consegue ler?**
- **Como buscar por significado, e não só por palavra exata?**

## Como as peças se encaixam

Cada tópico é uma peça de uma mesma máquina. O caminho de uma chamada é, mais ou menos, este: o seu texto é cortado em **tokens**; o modelo calcula as chances de cada próximo token e **sorteia** um (aí entram temperatura e top-p); o resultado depende do que está no **prompt** e na **janela de contexto**; se a informação necessária não está lá, o modelo pode **alucinar**; e a resposta pode ser forçada a seguir um formato (**structured output**). Dois tópicos ficam ao lado dessa linha: o **fine-tuning**, que mexe no próprio modelo, e os **embeddings**, que transformam texto em números para buscar por sentido e alimentar o RAG.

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

Leia na ordem se estiver começando. Se já programa com LLMs, use a lista como mapa e vá direto ao que faltar. Todo tópico termina com fontes e um exercício curto; o hábito que mais compensa é medir antes e depois de cada mudança, o que a etapa de Evals aprofunda.

Um ritmo possível para quem está começando: um tópico por dia, 20 a 30 minutos de leitura e 15 minutos no exercício. Em uma semana e meia você termina a etapa. O exercício importa mais do que a leitura: quase todos pedem para medir algo no seu próprio texto, e é medindo que a ideia deixa de ser abstrata.

### Exercício de integração (opcional)

Depois dos 8 tópicos, junte as peças numa mini-pesquisa sobre um texto seu (um FAQ, um contrato curto, a documentação de um projeto):

1. **Meça** o texto em tokens (tópico 1) e estime o custo de mandá-lo inteiro numa chamada.
2. **Divida** o texto em 10 a 20 trechos e gere um embedding de cada um (tópico 8).
3. **Pergunte** 5 coisas cuja resposta você sabe, transformando cada pergunta em embedding e pegando os 3 trechos mais próximos.
4. **Monte um prompt** (tópico 3) com esses trechos e a pergunta, respeitando a janela de contexto (tópico 5), e peça a resposta num formato fixo (tópico 7).
5. **Procure alucinação** (tópico 6): faça uma pergunta cuja resposta não está no texto e veja se o modelo admite que não sabe.

Critérios de pronto: você sabe dizer quantos tokens cada chamada usou e quanto custou; a busca devolve o trecho certo em pelo menos 4 das 5 perguntas; a resposta vem num formato que um programa consegue ler; e, na pergunta sem resposta no texto, o modelo diz que não tem a informação em vez de inventar.

Armadilhas comuns: contar tokens com a ferramenta de outro provedor; indexar o texto inteiro num vetor só em vez de trechos; usar modelos de embedding diferentes para os trechos e para as perguntas; esquecer de reservar espaço de saída ao calcular o contexto. Esse exercício é um RAG em miniatura, e a próxima etapa o faz crescer.

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026. As descrições se baseiam em título e canal; não informo duração porque não pude verificá-la.

- **"[1hr Talk] Intro to Large Language Models"**, canal Andrej Karpathy, em inglês. Introdução geral aos modelos de linguagem; um bom panorama da etapa para quem entende inglês. https://www.youtube.com/watch?v=zjkBMFhNj_g
- **"Deep Dive into LLMs like ChatGPT"**, canal Andrej Karpathy, em inglês. Mergulho mais longo em como esses modelos funcionam; para quem quer ir além do panorama. https://www.youtube.com/watch?v=7xTGNNLPyMI
- **"Transformers, the tech behind LLMs | Deep Learning Chapter 5"**, canal 3Blue1Brown, em inglês. Explicação visual da tecnologia por trás dos modelos de linguagem. https://www.youtube.com/watch?v=wjZofJX0v4M
