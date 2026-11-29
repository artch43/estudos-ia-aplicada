---
titulo: "Estudos de caso"
etapa: 04 · Estudos de caso
ordem: 0
tempo_leitura: "8 min"
atualizado_em: 2026-11-29
resumo: "Dois sistemas resolvidos passo a passo, do requisito ao desenho final, usando um roteiro de 8 passos que você pode repetir em qualquer problema."
---

## Em um parágrafo

Até aqui você aprendeu as peças: cache, banco, fila, balanceador, replicação. Um estudo de caso é a hora de montar o móvel. Pense em uma receita de bolo: saber o que é farinha, ovo e forno não basta, você precisa da ordem certa (misturar, assar, esfriar, cobrir). Em system design, a "ordem certa" é um roteiro de 8 passos que leva de uma frase vaga ("desenhe um encurtador de URL") a um desenho defensável, com contas que justificam cada escolha.

## O que esta etapa cobre

Dois casos completos, do mais simples ao mais exigente:

- **Encurtador de URL.** Um sistema pequeno e muito bem definido: recebe um endereço longo, devolve um curto e, quando alguém abre o curto, redireciona. Parece trivial, e é por isso que serve para treinar o roteiro. Aparecem geração de código único, cache, leitura muito maior que escrita e a decisão entre um redirecionamento permanente ou temporário.
- **Feed de rede social.** Um sistema em que o problema real é a forma dos dados: poucas contas têm milhões de seguidores e a maioria tem dezenas. Aparecem fan-out na escrita contra fan-out na leitura, o caso das celebridades, caixas de entrada em cache e ranking.

Os dois casos não reexplicam cada conceito. Quando entra um cache, um particionamento ou uma fila, o texto diz por que ele entra ali e manda você para o tópico conceitual da trilha. Se algum termo estiver nebuloso, a ordem natural é voltar ao tópico, reler, e então retornar ao caso.

## Como resolver um problema de system design

O roteiro abaixo é o mesmo nos dois casos e serve para qualquer outro problema (um chat, um sistema de upload de vídeo, um marcador de ingressos). Ele existe para uma coisa: impedir que você pule direto para "vou usar Kafka e Redis" sem saber o que o sistema precisa fazer.

1. **Requisitos.** O que o sistema faz (funcionais) e quão bem precisa fazer (não funcionais: disponibilidade, latência, consistência). Também o que fica de fora. Pergunte antes de desenhar. O tópico [O que é system design](../01-junior/01-o-que-e-system-design.md) detalha a diferença.
2. **Estimativas, com conta.** Quantos usuários, quantas requisições por segundo, quantos bytes por dia. A conta de guardanapo diz se o sistema cabe em uma máquina ou em mil, e isso muda o desenho inteiro. Os [números de latência](../01-junior/08-numeros-de-latencia.md) ajudam a calibrar.
3. **API.** Os pontos de contato com o mundo: quais chamadas existem, com quais entradas e saídas. Veja o tópico de [APIs](../01-junior/03-apis.md).
4. **Modelo de dados.** Quais entidades existem, quais campos, qual a chave de acesso principal, e que tipo de [banco de dados](../01-junior/04-bancos-de-dados.md) combina com esse padrão de acesso.
5. **Desenho de alto nível.** O diagrama de caixas e setas mais simples que atende aos requisitos de hoje: clientes, balanceador, servidores, banco, cache.
6. **Aprofundamentos e gargalos.** Onde o desenho simples quebra? Escolha os dois ou três pontos mais difíceis e resolva cada um (geração de IDs, hot keys, fan-out). Esse é o passo que mais separa um desenho bom de um desenho médio.
7. **Evolução em escala.** O que muda quando o tráfego multiplica por 10 ou por 100: réplicas, [particionamento](../02-pleno/02-particionamento.md), CDN, outra região.
8. **Trade-offs.** O que você ganhou e o que pagou em cada escolha, o que mudaria se um requisito mudasse e o que você não resolveu. Veja [Trade-offs e entrevista](../03-senior/08-trade-offs-e-entrevista.md).

Um truque de memória: os passos 1 a 4 respondem "o quê". Os passos 5 a 7 respondem "como". O passo 8 responde "por quê, e a que custo".

<!-- diagrama: roteiro-8-passos — faixa horizontal com 8 caixas numeradas, da esquerda para a direita: 1 Requisitos, 2 Estimativas, 3 API, 4 Modelo de dados, 5 Alto nível, 6 Gargalos, 7 Escala, 8 Trade-offs. Uma chave acima dos passos 1 a 4 com o rótulo "o quê", acima dos 5 a 7 "como" e acima do 8 "por quê". O passo 6 (Gargalos) fica destacado em dourado, com a nota "onde o desenho simples quebra". Setas de volta do passo 6 e do passo 8 para o passo 1, rotuladas "se um requisito muda, recomece". -->

## Como estudar um estudo de caso

Ler um caso resolvido dá a falsa sensação de que você entendeu, porque cada passo parece óbvio depois de pronto. Para aprender de verdade:

1. **Leia só o enunciado e pare.** Antes do passo 1, anote em um papel o que você perguntaria e quais números chutaria.
2. **Faça as contas antes de ler as contas.** Nos passos de estimativa, feche o texto, calcule sozinho e compare. Erro de um fator de 2 é aceitável; erro de fator de 100 indica que você esqueceu uma etapa.
3. **Desenhe o seu alto nível antes de ver o nosso.** Compare caixa por caixa. O que o texto tem que você não tinha? Anote o porquê.
4. **Pergunte "e se quebrar?" em cada caixa.** O que acontece se o cache cair, se o banco ficar lento, se um servidor morrer. O caso aborda alguns; invente outros.
5. **Mude um requisito.** Troque "100 milhões de links por mês" por "100 mil", ou "cada pessoa segue 200 contas" por "20 mil". Refaça as contas e veja qual decisão deixa de fazer sentido. Esse exercício vale mais do que ler um terceiro caso.
6. **Explique em voz alta.** Em 10 minutos, para um colega ou para uma parede. Se você trava no passo 6, é lá que está a lacuna.

## O que se espera em cada nível

O roteiro é o mesmo, mas a profundidade muda:

- **Júnior:** completa os passos 1 a 5 com ajuda, conhece as peças (cache, banco, balanceador) e sabe dizer para que servem. Faz a conta de requisições por segundo.
- **Pleno:** conduz os passos 1 a 6 sozinho, identifica o gargalo principal sem ser avisado e propõe uma solução com os números que a sustentam.
- **Sênior:** domina também os passos 7 e 8: prevê como o sistema falha, escolhe o que não construir, e defende cada escolha comparando com a alternativa.

## Ordem sugerida de estudo

1. [Encurtador de URL](01-encurtador-de-url.md): o caso simples. Leia primeiro, depois repita sem olhar.
2. [Feed de rede social](02-feed-de-rede-social.md): o caso avançado. Pressupõe fila, particionamento e cache.

Antes de começar, vale ter lido pelo menos [Cache](../01-junior/05-cache.md), [Bancos de dados](../01-junior/04-bancos-de-dados.md) e [Escalabilidade](../01-junior/06-escalabilidade.md). Para o segundo caso, acrescente [Filas e eventos](../02-pleno/04-filas-e-eventos.md) e [Particionamento](../02-pleno/02-particionamento.md).

## Como as peças se encaixam

Os dois casos usam quase as mesmas peças, em proporções diferentes. O encurtador é dominado por leitura e por um problema pequeno (gerar códigos únicos); o cache resolve quase tudo. O feed é dominado por um problema de volume de escrita causado por poucas contas gigantes; a solução é dividir o trabalho entre a hora de postar e a hora de ler. Ver os dois lado a lado ensina a pergunta mais importante do passo 6: "qual é a forma da carga que torna este sistema difícil?".

<!-- diagrama: pecas-nos-dois-casos — matriz com as colunas "Encurtador de URL" e "Feed de rede social" e as linhas Cache, Banco, Fila, CDN e armazenamento de objetos, Particionamento, Ranking. Marcar com ponto cheio onde cada caso usa a peça; o cache do encurtador e a fila do feed ficam destacados em dourado, com a nota "peça central do caso". -->

## Vídeos para estudar

- **"Passo a passo: como acertar na entrevista de System Design!"**, canal Rocketseat, cerca de 15 minutos, em português. Apresenta um passo a passo para conduzir a resposta, bom para quem quer ver o roteiro aplicado por alguém falando português. https://www.youtube.com/watch?v=O_p4Nk8w0kc
- **"How to Answer Any System Design Interview (The Delivery Framework)"**, canal Hello Interview, cerca de 14 minutos, em inglês. Explica um framework de entrega com etapas parecidas com o roteiro desta página. https://www.youtube.com/watch?v=FkLAEAcQXcc
- **"System Design Interview: A Step-By-Step Guide"**, canal ByteByteGo, cerca de 10 minutos, em inglês. Resume o método em quatro etapas, serve de revisão rápida. https://www.youtube.com/watch?v=i7twT3x5yv8

## Fontes

1. "The System Design Primer", Donne Martin (GitHub). https://github.com/donnemartin/system-design-primer
2. "Designing Data-Intensive Applications", Martin Kleppmann, O'Reilly. https://dataintensive.net/
3. "Amazon Builders' Library", Amazon Web Services. https://aws.amazon.com/builders-library/
4. "Site Reliability Engineering" (o livro do SRE), Google. https://sre.google/sre-book/table-of-contents/
5. "Cloud design patterns", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/
