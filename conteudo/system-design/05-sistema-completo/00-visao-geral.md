---
titulo: "Sistema completo"
etapa: 05 · Sistema completo
ordem: 0
tempo_leitura: "2 min"
atualizado_em: 2026-11-29
resumo: "O fechamento da trilha: um único desenho com um sistema inteiro, do clique do usuário ao banco de dados, onde cada peça é um tópico que você já estudou."
---

## Em um parágrafo

As etapas anteriores mostraram as peças uma de cada vez: DNS, balanceador, cache, réplicas, fila, CDN, busca, observabilidade. Esta etapa junta tudo em um desenho só. É como ver a planta da casa inteira depois de estudar cada cômodo: <mark>nada de novo aparece, mas agora dá para ver como uma peça encosta na outra</mark>.

## O que esta etapa cobre

Um único tópico: o desenho completo de uma **loja online**. <mark>A loja foi escolhida porque um sistema desse tipo usa quase todas as peças da trilha ao mesmo tempo</mark>. Cada caixa do desenho tem um número, e embaixo há uma linha por número dizendo o que aquela peça faz ali e qual tópico explica ela por dentro.

## Como usar esta etapa

Olhe o desenho primeiro, sem ler nada. Tente dizer em voz alta o que cada caixa faz. Depois leia as legendas e confira. Onde você travar, volte ao tópico indicado. <mark>Se você conseguir redesenhar a loja de memória numa folha em branco, terminou a trilha.</mark>

## Quiz: Sistema completo

Pense na resposta antes de abrir. Cada pergunta aplica um tópico da etapa a um caso novo; se errar, o link leva ao tópico.

<details class="quiz">
<summary><span class="quiz-n">1</span> Na loja online, a maior parte dos bytes é foto de produto. Que peça evita que esses bytes passem pelos seus servidores?</summary>

A CDN, que guarda as fotos em servidores perto do usuário, tendo o armazenamento de objetos como origem.

Reveja: [Loja online](01-loja-online.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">2</span> O pagamento foi aprovado. Por que o serviço de pedidos responde "pedido confirmado" antes de mandar o e-mail e baixar o estoque?</summary>

Porque o que pode esperar vai para a fila. Assim que o pedido está seguro no banco, o cliente recebe a confirmação, e os workers mandam o e-mail, baixam o estoque e emitem a nota segundos depois. Se o e-mail estiver fora do ar, a mensagem espera na fila.

Reveja: [Loja online](01-loja-online.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">3</span> Na Black Friday, você precisa de dez vezes mais servidores por algumas horas. Que propriedade dos serviços permite ligar e desligar cópias à vontade?</summary>

Serem sem estado: nada fica na memória do servidor entre uma requisição e outra. Sessões vão para o cache, e dados para o banco, então qualquer cópia atende qualquer clique.

Reveja: [Loja online](01-loja-online.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">4</span> O cliente busca "tenis azu 42", com erro de digitação. Por que a loja tem um índice de busca separado, em vez de consultar o banco SQL?</summary>

O banco SQL não foi feito para busca de texto com tolerância a erro e filtros. O índice de busca é uma cópia derivada do banco, mantida em dia por eventos.

Reveja: [Loja online](01-loja-online.md)

</details>
