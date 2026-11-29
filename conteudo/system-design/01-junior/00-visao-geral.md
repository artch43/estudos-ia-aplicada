---
titulo: "Júnior: fundamentos"
etapa: 01 · Júnior
ordem: 0
resumo: "Os fundamentos que todo júnior precisa para entender e desenhar um sistema web: da requisição ao banco, passando por cache, escala, balanceamento e números de latência."
tempo_leitura: "7 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Pense em abrir um restaurante. No começo, uma pessoa cozinha, atende e cobra. Funciona com 10 clientes. Quando chegam 500 por noite, você precisa decidir: contrata mais cozinheiros? Monta uma bancada de pratos prontos para os pedidos que se repetem? Põe um recepcionista na porta para distribuir as mesas? Guarda as comandas num caderno organizado por número, para achar qualquer uma rápido? System design é o ofício de tomar essas decisões para software: quais peças existem, como conversam e o que acontece quando o movimento cresce 10 vezes. Esta etapa ensina as peças básicas. Nas próximas, você aprende a fazê-las sobreviver a falhas e a volumes enormes.

## O que esta etapa cobre

A etapa Júnior tem oito tópicos. Juntos, formam o vocabulário e o raciocínio de base. Cada um responde a uma pergunta que aparece em qualquer sistema web.

| Tópico | A pergunta que ele responde |
| --- | --- |
| O que é system design | Como transformar um pedido vago ("faça um encurtador de URL") em requisitos, números e um desenho? |
| O caminho de uma requisição | O que acontece entre você apertar Enter e a página aparecer? |
| APIs | Como um programa pede algo a outro, e em que formato? |
| Bancos de dados | Onde os dados ficam guardados e como achá-los rápido? |
| Cache | Como evitar refazer um trabalho caro que já foi feito? |
| Escalabilidade | Como crescer de 100 para 100 mil usuários? |
| Load balancer | Como dividir o tráfego entre várias cópias do servidor? |
| Números de latência | Quanto tempo cada operação leva, e por que isso guia o desenho? |

Você não precisa decorar tecnologias. Precisa entender o que cada peça faz, o que ela custa e o que acontece quando ela falha.

## O que se espera de alguém neste nível

A trilha completa tem três degraus. Ter o mapa dos três ajuda a saber onde você está e para onde vai.

**Júnior (esta etapa).** Sabe explicar, com as próprias palavras e um exemplo, o que é cada peça do desenho de um sistema web. Concretamente:

- Descrever o caminho de uma requisição, de URL a resposta, citando DNS, TCP, TLS e HTTP.
- Escolher entre REST, gRPC, GraphQL e WebSocket para um caso simples e justificar.
- Escolher entre banco relacional e NoSQL, e saber quando um índice ajuda.
- Fazer uma estimativa de capacidade de guardanapo (requisições por segundo, armazenamento) e dizer se é um problema fácil ou difícil.
- Explicar por que servidores sem estado (stateless) escalam melhor, e para que serve um balanceador e um cache.
- Conversar sobre um desenho sem se perder, usando termos corretos.

O que ainda não se espera: decidir sozinho a arquitetura de um sistema grande, nem prever os modos de falha mais sutis.

**Pleno ([etapa 02](../02-pleno/00-visao-geral.md)).** Sabe o que acontece quando há mais de uma máquina: replicação, particionamento, consistência, filas, transações. Faz trade-offs conscientes e identifica gargalos. Desenha um sistema com 5 a 10 componentes e defende cada escolha.

**Sênior ([etapa 03](../03-senior/00-visao-geral.md)).** Sabe quando não usar uma técnica. Pensa em falhas parciais, em consenso, em multi-região, em custo e em operação. Aponta o risco que ninguém viu e propõe a alternativa mais simples que resolve. Documenta decisões para outras pessoas.

Uma regra de bolso: o júnior sabe o que é, o pleno sabe como funciona e quando usar, o sênior sabe quando não usar e o que dá errado.

## Ordem sugerida de estudo

A ordem abaixo vai do mais concreto ao mais abstrato. Cada tópico reaproveita o vocabulário do anterior.

1. [O que é system design](01-o-que-e-system-design.md): o método de pensar e as contas de guardanapo. Faz sentido ler primeiro porque dá a lente para todo o resto.
2. [O caminho de uma requisição](02-caminho-de-uma-requisicao.md): o que acontece por baixo quando você abre uma página.
3. [APIs](03-apis.md): como os programas conversam e o que muda de um estilo para outro.
4. [Bancos de dados](04-bancos-de-dados.md): onde ficam os dados e como achá-los.
5. [Cache](05-cache.md): como trocar espaço por velocidade.
6. [Escalabilidade](06-escalabilidade.md): como crescer sem reescrever tudo.
7. [Load balancer](07-load-balancer.md): como distribuir o tráfego entre cópias.
8. [Números de latência](08-numeros-de-latencia.md): as ordens de grandeza que guiam todas as decisões.

Se tem pouco tempo, leia 1, 2 e 8: dão a base de raciocínio. Se quer ir direto a algo prático, comece pelo 4 e pelo 5, que aparecem em quase todo projeto.

## Como as peças se encaixam

Considere uma loja online com 10 mil pedidos por dia. O cliente abre o app. O app descobre o endereço do servidor (DNS) e abre uma conexão segura (TCP e TLS). Pede a lista de produtos por uma API, que é o contrato de como se pede e se responde. Um balanceador de carga recebe o pedido e escolhe, entre três cópias idênticas do servidor, a menos ocupada. O servidor primeiro consulta o cache: se a lista de produtos populares já está lá, responde direto da memória, bem mais rápido que o banco. Se não está, consulta o banco de dados, guarda a resposta no cache para a próxima vez e devolve ao cliente.

Cada peça tem um motivo: o cache existe porque o banco é lento e caro; o balanceador existe porque um servidor só não aguenta; os servidores são stateless para que qualquer um possa atender qualquer cliente; e todas as escolhas partem de números (latência, volume), não de gosto.

<!-- diagrama: pecas-da-etapa-junior — Loja online com 10 mil pedidos por dia. Da esquerda para a direita: caixa "Cliente (app)" -> caixa "DNS" (consulta, rótulo "qual o IP?") -> caixa "Load balancer" (em dourado, rótulo "divide o tráfego") -> três caixas empilhadas "Servidor 1, 2 e 3 (stateless)" -> caixa "Cache (Redis)" com rótulo "responde em memória, rápido" -> caixa "Banco de dados" com rótulo "mais lento e caro". Setas numeradas de 1 a 6 mostram a ordem. Uma seta pontilhada do servidor ao banco, rotulada "só se o cache não tiver (miss)". Abaixo de cada caixa, o nome do tópico da etapa que a explica (Caminho de uma requisição, APIs, Load balancer, Escalabilidade, Cache, Bancos de dados). -->

Repare que o desenho não tem nada exótico. O trabalho de system design está em decidir o tamanho de cada caixa, o que fica onde, e o que acontece quando uma delas falha.

## Vídeos para estudar

- **"8 Most Important System Design Concepts You Should Know"**, canal ByteByteGo, cerca de 6 minutos, em inglês. Resumo rápido dos conceitos centrais, bom como mapa antes de entrar nos tópicos. https://www.youtube.com/watch?v=BTjxUS_PylA
- **"System Design Course – APIs, Databases, Caching, CDNs, Load Balancing & Production Infra"**, canal freeCodeCamp.org, cerca de 125 minutos, em inglês. Curso longo que passa por vários assuntos desta etapa; serve para ver em sequência o que aqui está dividido em tópicos. https://www.youtube.com/watch?v=C842vFY5kRo
- **"How the Internet Works in 9 Minutes"**, canal ByteByteGo, cerca de 9 minutos, em inglês. Introdução visual a como os dados viajam, útil antes do tópico sobre o caminho de uma requisição. https://www.youtube.com/watch?v=sMHzfigUxz4

## Fontes

1. "System Design Primer", Donne Martin (repositório aberto, referência clássica para estudo). https://github.com/donnemartin/system-design-primer
2. "Designing Data-Intensive Applications", Martin Kleppmann, O'Reilly. https://dataintensive.net/
3. "Site Reliability Engineering", Google (livro online gratuito). https://sre.google/books/
4. "Web API design best practices", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design
5. "An overview of HTTP", MDN Web Docs, Mozilla. https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview
