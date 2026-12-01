---
titulo: Visão geral da etapa 07 · Produção
etapa: 07 · Produção
ordem: 0
resumo: "O que muda quando seu projeto de IA ganha usuários reais: enxergar o que acontece, sobreviver a falhas, respeitar limites e absorver picos."
tempo_leitura: 10 min
atualizado_em: 2026-11-29
---

## O que esta etapa cobre

Até aqui, você construiu coisas que funcionam na sua máquina, com você de único usuário. Colocar no ar é outro jogo, parecido com abrir um restaurante depois de só ter cozinhado em casa. Na sua cozinha, se o prato queimou, você percebe na hora, e ninguém mais está esperando. No restaurante, aparecem clientes que pedem tudo ao mesmo tempo, fornecedores que atrasam e pratos que saem errados sem que ninguém na cozinha saiba por quê.

Produção é isso: o mesmo código, mas agora com pessoas de verdade, em horários que você não escolhe, <mark>dependendo de um serviço externo (o provedor do modelo) que você não controla</mark>. Com usuários reais surgem quatro problemas, e cada tópico desta etapa resolve um:

1. **Respostas ruins sem explicação.** Uma resposta errada pode vir da busca, do prompt, de uma ferramenta ou do próprio modelo. Sem um registro do que aconteceu, é impossível investigar. A solução é a **observabilidade**: registrar cada etapa de cada requisição.
2. **O provedor falha.** O modelo fica lento ou fora do ar por alguns minutos. A solução são **retries** (tentar de novo o que é passageiro) e **fallbacks** (o plano B, como trocar de modelo).
3. **Os limites estouram.** Todo provedor limita quanto você pode usar por minuto, e um usuário pode esgotar a cota de todos. A solução é entender os **rate limits**, controlar o consumo por usuário e saber reagir ao erro 429 ("muitas requisições").
4. **Picos de tráfego.** Trabalho pesado, como indexar um PDF grande, não pode rodar dentro da requisição. A solução é uma **fila** que absorve o pico e processa no ritmo que os limites permitem.

Repare numa coisa: <mark>nenhum desses quatro problemas existe quando só você usa o sistema</mark>. Eles só aparecem com volume, e por isso ficam escondidos até o dia do lançamento. Esta etapa é sobre se antecipar a eles.

### Como as peças se encaixam

![Fluxo da etapa de produção em seis blocos. Ana e Bruno chegam na API; passam pelo limite por usuário, um balde de fichas em que o excesso do Bruno recebe 429 do seu sistema; seguem para a chamada ao modelo principal com retries, que usa um modelo reserva como fallback se falhar. O trabalho pesado, como indexar o doc 42, sai por uma fila, é retirado por um consumidor e, se falhar demais, vai para a dead letter queue. Uma faixa de observabilidade, com trace de spans e tokens, atravessa tudo de ponta a ponta.](./img/producao-mapa-da-etapa.png)

Pense no fluxo de uma pergunta, da esquerda para a direita:

- A requisição chega na sua API. O **limite por usuário** (tópico de rate limits) confere se aquele usuário ainda tem fichas; se não tem, recebe 429 do seu sistema e o provedor nem fica sabendo.
- Passando disso, a chamada ao modelo usa **retries e fallbacks**: se o provedor devolver um erro passageiro, tenta de novo com espera crescente; se insistir não adiantar, cai no modelo reserva.
- O que é pesado ou pode esperar não faz parte desse caminho: vai para a **fila**, e um consumidor processa depois, respeitando os limites do provedor.
- Por cima de tudo, a **observabilidade** registra o que cada etapa recebeu e devolveu, quanto demorou e quantos tokens gastou. É ela que mostra o efeito de todas as outras peças: cada retry, cada 429 e cada mensagem na fila aparecem no trace.

## Ordem sugerida de estudo

Comece por observabilidade, <mark>porque ela é a "lanterna": com ela ligada, você enxerga o efeito de tudo o que vem depois</mark> (cada retry, cada 429, cada mensagem na fila). Depois estude retries e fallbacks, que lidam com falhas do provedor. Em seguida, rate limits, que explicam por que o 429 acontece e como evitá-lo. Termine com filas, que juntam tudo: absorvem picos, respeitam limites e repetem tarefas com paciência.

Se você já está com um projeto no ar e sofrendo de um problema específico, pode pular direto ao tópico correspondente: cada um funciona sozinho. A ordem acima é a que constrói o raciocínio do jeito mais natural.

## Tópicos

1. [Observabilidade](01-observabilidade.md): registrar cada etapa de uma requisição para achar a causa de uma resposta ruim.
2. [Retries e fallbacks](02-retries-e-fallbacks.md): repetir o que é passageiro e trocar de modelo quando insistir não adianta.
3. [Rate limits](03-rate-limits.md): entender os limites do provedor e dividir a cota entre usuários.
4. [Filas e picos](04-filas-e-picos.md): tirar o trabalho pesado da requisição e processar no ritmo certo.

Pré-requisitos úteis: [Tokens](../01-fundamentos/01-tokens.md) (a unidade que os limites e o custo medem), [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md) (reduz o consumo de entrada contra os limites) e [Golden set](../04-evals/01-golden-set.md) (onde as piores respostas dos traces vão parar).

## Quiz: Produção

Pense na resposta antes de abrir. Cada pergunta aplica um tópico da etapa a um caso novo; se errar, o link leva ao tópico.

<details class="quiz">
<summary><span class="quiz-n">1</span> Um usuário reclama de uma resposta errada. Seus logs mostram só "POST /chat 200 OK, 3,2 s". O que faltou registrar?</summary>

O conteúdo de cada etapa: entrada, trechos recuperados, prompt, resposta, tokens, latência e erros, num trace com spans e generations. Com LLM, 200 OK não prova que funcionou. Mascare os dados pessoais.

Reveja: [Observabilidade](01-observabilidade.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">2</span> Você acumulou centenas de traces de conversas que deram errado. Para que mais eles servem, além de depurar?</summary>

São a matéria-prima do golden set: cada falha real investigada pode virar um caso de teste. O valor está no hábito: separe um horário semanal para ler traces e classificar as causas.

Reveja: [Observabilidade](01-observabilidade.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">3</span> Seu código chama a API da Anthropic pelo SDK dentro de um loop que tenta 5 vezes em qualquer erro. Quais são os dois problemas?</summary>

Primeiro, o SDK já repete 2 vezes com backoff e obedece ao retry-after: o seu loop multiplica as tentativas. Segundo, repetir qualquer erro inclui os 4xx que são culpa sua, como um 400 de requisição inválida, que vai falhar sempre. Classifique o erro antes.

Reveja: [Retries e fallbacks](02-retries-e-fallbacks.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">4</span> O provedor do modelo está fora do ar há 20 minutos. Os retries com backoff resolvem?</summary>

Não. Retry cura falha passageira. Com o provedor fora, só o fallback, outro modelo ou provedor, mantém o produto vivo. Valide o reserva com os seus evals e registre no trace qual tentativa respondeu.

Reveja: [Retries e fallbacks](02-retries-e-fallbacks.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">5</span> Você está bem abaixo do limite de requisições por minuto, mas recebe 429 nas rajadas do início do expediente. Como é possível?</summary>

O limite funciona como um balde de fichas reposto continuamente: uma rajada curta pode esvaziar o balde, mesmo abaixo do total por minuto. E há três medidores (RPM, ITPM e OTPM): o menor teto efetivo manda. Leia os headers remaining para desacelerar antes do erro.

Reveja: [Rate limits](03-rate-limits.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">6</span> Um 429 chega com o tipo enforced_spend_limit_reached. Esperar o retry-after e tentar de novo resolve?</summary>

Não. É o teto de gasto, e repetir não adianta: alguém precisa aumentar o limite ou esperar o período virar. O 429 comum, de taxa, traz o retry-after e deve ser respeitado.

Reveja: [Rate limits](03-rate-limits.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">7</span> Uma campanha de marketing vai mandar, numa hora, dez vezes o volume normal de pedidos de resumo. Como evitar uma onda de erros?</summary>

Ponha uma fila no meio. O pedido é recebido na hora, e os consumidores processam no ritmo que o provedor aguenta. O pico vira espera, não erro: você troca latência por confiabilidade.

Reveja: [Filas e picos](04-filas-e-picos.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">8</span> O consumidor da fila processou a mensagem, gravou o resumo e caiu antes de confirmar. A mensagem volta. O que garante que não haja dois resumos?</summary>

Idempotência: a entrega é pelo menos uma vez, então o consumidor precisa produzir o mesmo resultado se processar duas vezes, por exemplo gravando pelo identificador do pedido. E mensagens que falham sempre vão para uma dead letter queue.

Reveja: [Filas e picos](04-filas-e-picos.md)

</details>

## Vídeos para estudar

- **"Trazendo Apps de LLM para a Produção"**, canal IA News, cerca de 6 minutos, em português. Fala de levar aplicações com LLM para produção. Boa abertura em português para a etapa. https://www.youtube.com/watch?v=6xhoEpAc-qA
- **"Large Language Model Operations (LLMOps) Explained"**, canal IBM Technology, cerca de 7 minutos, em inglês. Explica o que são as operações de modelos de linguagem (LLMOps). Dá o panorama do vocabulário da área. https://www.youtube.com/watch?v=cvPEiPt7HXo
- **"OpenRouter Webinar | Building AI That Doesn't Break: Fallbacks, Rate Limits & Reliability"**, canal OpenRouter, cerca de 57 minutos, em inglês. Webinar sobre fallbacks, rate limits e confiabilidade em aplicações de IA. Mais longo; serve para quem quer ver o tema de ponta a ponta. https://www.youtube.com/watch?v=Zv6RA-oJIo8
