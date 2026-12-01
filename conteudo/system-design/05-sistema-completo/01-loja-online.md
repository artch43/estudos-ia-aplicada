---
titulo: "Desenho completo: uma loja online"
etapa: 05 · Sistema completo
ordem: 1
resumo: "Um sistema inteiro em um desenho só: do DNS à fila de pedidos, passando por balanceador, serviços, cache, banco com réplicas, busca, CDN e observabilidade."
tempo_leitura: "6 min"
atualizado_em: 2026-11-29
video: videos/system-design/05-sistema-completo/loja-online.mp4
---

## Em um parágrafo

Uma loja online parece simples por fora: você procura um produto, põe no carrinho e paga. Por dentro, essa compra passa por umas doze peças diferentes, e <mark>cada uma resolve um problema específico</mark> (achar o servidor, aguentar muitos acessos, responder rápido, não perder o pedido). O desenho abaixo mostra todas elas juntas. Não é o único jeito certo de montar uma loja, mas é um desenho comum e defensável para uma loja de porte médio.

## O desenho

![Desenho completo de uma loja online, de cima para baixo. 1 Cliente (navegador ou app) consulta 2 DNS (loja.com vira endereço IP). Dali saem dois caminhos: fotos, JS e CSS vão para 3 CDN, que guarda cópias perto do usuário e, se não tem a foto, busca no storage; páginas e API vão para 4 Load balancer, que divide o tráfego, e depois para 5 API gateway, que confere o login e limita requisições por usuário. Em seguida, 6 Serviços sem estado, com várias cópias de cada: Catálogo, Carrinho, Pedidos (em destaque) e Pagamentos, que faz uma chamada externa ao provedor de pagamento. Os serviços leem e gravam na camada de dados: 7 Cache Redis com produtos mais vistos e sessões, 8 Banco SQL com um primário que recebe as escritas e réplicas que atendem as leituras, 9 Busca com índice de texto, 10 Storage com as fotos dos produtos. Quando o pedido é pago, o serviço avisa a 11 Fila com a mensagem pedido criado e responde ao cliente sem esperar; workers de e-mail, estoque e nota fiscal consomem a fila. Por baixo de tudo, 12 Observabilidade coleta logs, métricas e traces de todas as peças e dispara alertas.](./img/loja-online-sistema-completo.png)

## Peça por peça

1. **Cliente.** O navegador ou o app. Ele não sabe nada do que existe atrás; só conhece o endereço `loja.com`.
2. **DNS.** Traduz `loja.com` para um endereço IP. É o primeiro passo de qualquer acesso, explicado em [O caminho de uma requisição](../01-junior/02-caminho-de-uma-requisicao.md).
3. **CDN.** Guarda fotos, JavaScript e CSS em servidores espalhados pelo mundo, perto do usuário. <mark>A maior parte dos bytes de uma loja é foto, e quase nenhum deles precisa chegar aos seus servidores.</mark> Veja [Armazenamento de objetos e CDN](../02-pleno/08-armazenamento-de-objetos-e-cdn.md).
4. **Load balancer.** Recebe todo o tráfego dinâmico e distribui entre as várias cópias dos serviços. Se uma cópia cai, ele para de mandar requisições para ela. Veja [Load balancer](../01-junior/07-load-balancer.md).
5. **API gateway.** A porta de entrada única da API: confere se o usuário está logado e limita quantas requisições cada um pode fazer por segundo, para que um robô não derrube a loja. Veja [Rate limiting](../02-pleno/05-rate-limiting.md) e [Segurança e autenticação](../03-senior/07-seguranca-e-autenticacao.md).
6. **Serviços.** A lógica da loja, separada por assunto: catálogo, carrinho, pedidos e pagamentos. São **sem estado**: nada fica guardado na memória do servidor entre uma requisição e outra, então dá para ligar mais cópias quando o tráfego sobe. Se isso deveria ser um monólito ou microsserviços é uma decisão discutida em [Monólito e microsserviços](../02-pleno/07-monolito-e-microsservicos.md); o desenho funciona dos dois jeitos.
7. **Cache.** Um Redis com o que é lido o tempo todo e muda pouco: a página dos produtos mais vistos, as sessões dos usuários. Tira peso do banco e corta a latência. Veja [Cache](../01-junior/05-cache.md).
8. **Banco SQL.** Onde ficam os dados que não podem se perder: clientes, pedidos, pagamentos. Um **primário** recebe as escritas e **réplicas** atendem as leituras. Um pedido precisa de transação (baixar o estoque e criar o pedido juntos, ou nenhum dos dois). Veja [Bancos de dados](../01-junior/04-bancos-de-dados.md), [Replicação](../02-pleno/01-replicacao.md) e [Transações e isolamento](../02-pleno/06-transacoes-e-isolamento.md).
9. **Busca.** Um índice próprio para procurar por texto ("tênis azul 42"), com tolerância a erro de digitação e filtros. O banco SQL não foi feito para isso. Veja [Busca](../02-pleno/09-busca.md).
10. **Storage.** Um armazenamento de objetos (como o S3) com as fotos dos produtos. É a origem de onde a CDN busca o que ainda não tem.
11. **Fila e workers.** Depois que o pagamento é aprovado, o serviço de pedidos grava o pedido, publica a mensagem "pedido criado" na fila e já responde ao cliente. O e-mail de confirmação, a baixa no estoque e a nota fiscal acontecem depois, cada um no seu worker. <mark>Se o serviço de e-mail estiver fora do ar, a compra não falha: a mensagem espera na fila.</mark> Veja [Filas e eventos](../02-pleno/04-filas-e-eventos.md).
12. **Observabilidade.** Logs, métricas e traces de todas as peças, com alertas quando algo sai do normal (erros subindo, latência alta, fila crescendo). Sem isso, você descobre que a loja caiu pelo cliente reclamando. Veja [Observabilidade e SLOs](../02-pleno/10-observabilidade-e-slos.md).

## Uma compra, do clique ao e-mail

Siga os números para ver o caminho de uma compra:

1. O cliente abre a loja (1). O DNS devolve o IP (2), e as fotos chegam pela CDN (3).
2. Ele busca "tênis azul". A requisição passa pelo balanceador (4) e pelo gateway (5) e chega ao catálogo (6), que consulta o índice de busca (9). Os produtos mais vistos já estão no cache (7).
3. Ele põe um par no carrinho e clica em pagar. O serviço de pagamentos (6) chama o provedor de pagamento externo.
4. Aprovado, o serviço de pedidos grava o pedido no banco primário (8), publica "pedido criado" na fila (11) e responde "pedido confirmado" na tela.
5. Segundos depois, os workers mandam o e-mail, baixam o estoque e emitem a nota. Durante tudo isso, a observabilidade (12) registra cada passo.

## Por que essas peças e não outras

<mark>Cada peça existe por causa de um requisito. Se o requisito some, a peça pode sumir junto</mark>:

- **Loja pequena, poucos acessos:** um servidor só, um banco só, sem fila e sem busca dedicada (o `LIKE` do SQL dá conta). Comece assim. Veja [Escalabilidade](../01-junior/06-escalabilidade.md).
- **Muitos acessos de leitura:** entram cache, réplicas e CDN.
- **Picos (Black Friday):** entram mais cópias dos serviços atrás do balanceador e a fila, que segura o trabalho que pode esperar.
- **Clientes no mundo todo ou exigência de nunca cair:** entra outra região inteira. Veja [Multi-região e recuperação de desastres](../03-senior/05-multi-regiao-e-dr.md).

<mark>O erro mais comum é desenhar a versão grande para um problema pequeno.</mark> Para ver como chegar a um desenho como este partindo dos requisitos, com contas, releia o roteiro dos [estudos de caso](../04-estudos-de-caso/00-visao-geral.md).

## Para treinar

1. Feche esta página e redesenhe a loja numa folha, de memória. Compare.
2. Risque o cache (7). O que fica mais lento? Quem passa a sofrer?
3. A loja vai vender ingressos de show, com 100 mil pessoas tentando comprar no mesmo minuto. Qual peça você mudaria primeiro?

## Vídeos para estudar

- **"System Design Course – APIs, Databases, Caching, CDNs, Load Balancing & Production Infra"**, canal freeCodeCamp.org, cerca de 125 minutos, em inglês. Passa por quase todas as peças deste desenho, uma a uma. https://www.youtube.com/watch?v=C842vFY5kRo
- **"8 Most Important System Design Concepts You Should Know"**, canal ByteByteGo, cerca de 6 minutos, em inglês. Revisão rápida das peças antes de redesenhar. https://www.youtube.com/watch?v=BTjxUS_PylA

## Fontes

1. Donne Martin, "The System Design Primer", GitHub. https://github.com/donnemartin/system-design-primer
2. "Web-Queue-Worker architecture style", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/web-queue-worker
