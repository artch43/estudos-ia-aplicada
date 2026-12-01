---
titulo: "Monólito e microsserviços"
etapa: 02 · Pleno
ordem: 7
resumo: "Microsserviços trocam a complexidade de um código grande pela complexidade de uma rede de serviços; comece por um monólito modular e divida só quando houver um motivo concreto."
tempo_leitura: "14 min"
atualizado_em: 2026-11-29
video: videos/system-design/02-pleno/monolito-e-microsservicos.mp4
---

## Em um parágrafo

<mark>Um **monólito** é uma aplicação que roda como uma unidade só</mark>: todo o código vai junto, é publicado junto e, em geral, usa um único banco de dados. Os **microsserviços** dividem a aplicação em vários programas pequenos, cada um dono de uma parte do negócio, que conversam pela rede. Pense numa cozinha. O monólito é um restaurante com uma cozinha só, onde todos se esbarram, mas a comunicação é um grito. Os microsserviços são uma praça de alimentação: cada banca toca o próprio negócio e pode crescer sozinha, mas agora é preciso combinar tudo por bilhetes, filas no caixa e entregadores. Não existe "melhor". Existe o que combina com o tamanho do seu time e do seu problema.

## Por que isso importa

<mark>Esta é uma das decisões mais caras de reverter em software</mark>. Dividir cedo demais cria um sistema distribuído sem necessidade: toda chamada vira uma chamada de rede, que pode falhar, demorar e chegar duplicada. Dividir tarde demais deixa um time de 80 pessoas pisando no mesmo código, com cada publicação travada pela mais lenta.

Há também muito modismo. Martin Fowler observou que quase todos os sistemas de microsserviços bem-sucedidos começaram como um monólito que ficou grande demais, e que os que começaram como microsserviços do zero costumam ter sérios problemas [1]. Por isso a recomendação deste tópico: monólito primeiro, e microsserviços como uma evolução motivada, não como ponto de partida.

Exemplo para ancorar. <mark>Uma loja com 10 mil pedidos por dia e um time de 6 pessoas cabe com folga em um monólito</mark>. Um marketplace com 400 engenheiros e um milhão de pedidos por dia tem outro problema, principalmente de organização de pessoas, e é aí que a divisão começa a compensar.

O que se espera de cada nível: o júnior explica a diferença entre os dois estilos. O pleno sabe propor um monólito modular, escolher fronteiras e explicar a comunicação síncrona e assíncrona. O sênior sabe **quando não dividir** e planeja a migração sem parar o negócio.

## Como funciona

### O monólito, sem preconceito

Um monólito bem feito não é "código bagunçado". Ele tem vantagens reais:

- Uma chamada de função é rápida (nanossegundos) e não falha por causa da rede.
- Uma transação de banco cobre qualquer combinação de tabelas, com ACID de verdade (veja [Transações e níveis de isolamento](06-transacoes-e-isolamento.md)).
- Um só deploy, uma só máquina para depurar, um só log para ler.
- Barato de operar: sem rede de serviços, sem orquestração complexa.

Os problemas aparecem com o crescimento: o código vira uma "bola de lama" onde tudo depende de tudo, o build e os testes demoram, uma falha em um módulo derruba todo o sistema e não dá para escalar só a parte pesada (para dobrar a capacidade de "busca" você duplica a aplicação inteira). Esses problemas são de **organização do código**, e nem sempre pedem rede para serem resolvidos.

### O monólito modular: o meio-termo

Um **monólito modular** é um único programa, dividido por dentro em módulos com fronteiras claras: "pedidos", "catálogo", "pagamentos", "estoque". Cada módulo tem uma interface pública pequena e esconde o resto. Um módulo não lê as tabelas de outro: pede pela interface. Tudo ainda é implantado junto e usa um banco só, mas as costuras ficam marcadas.

Por que isso é valioso? Duas razões. Primeiro, dá a maior parte do ganho de organização (times trabalhando em módulos diferentes sem se pisar) por uma fração do custo. Segundo, é um **ensaio**: se um dia um módulo precisar virar serviço, a fronteira já existe e o corte é cirúrgico. Se as fronteiras estiverem erradas, é muito mais barato descobrir e mover uma linha de código do que desmanchar uma API entre dois serviços.

### Microsserviços: o que mudam, de verdade

Os microsserviços, na descrição clássica de Lewis e Fowler, são pequenos serviços, cada um rodando no seu processo e se comunicando por mecanismos leves (geralmente HTTP), organizados em torno de capacidades de negócio e implantados de forma independente [2]. Duas propriedades definem o estilo: **implantação independente** e **dono dos próprios dados** (cada serviço tem seu banco, que ninguém mais acessa direto).

A segunda é a que mais dói. Sem um banco comum, não há mais `JOIN` entre "pedidos" e "clientes", nem transação única atravessando os dois. Dados que antes eram uma consulta viram chamadas de API ou cópias mantidas por eventos.

O que se ganha:

- **Escala independente:** só o serviço de busca recebe mais máquinas.
- **Times autônomos:** cada time publica no seu ritmo, sem coordenar com 20 outros.
- **Isolamento de falhas:** um serviço de recomendações fora do ar não deveria derrubar o checkout (se o design for bom).
- **Liberdade tecnológica:** linguagem e banco diferentes por serviço, quando faz sentido.

O que se paga:

- **Rede em todo lugar:** latência, timeouts, retries e chamadas duplicadas.
- **Consistência de dados:** sem transação única, surgem sagas e consistência eventual (veja [Transações distribuídas, sagas e idempotência](../03-senior/02-transacoes-distribuidas.md)).
- **Operação mais pesada:** deploy, monitoramento e depuração em dezenas de serviços exigem ferramentas, o que conecta este tópico a [Observabilidade, SLIs e SLOs](10-observabilidade-e-slos.md).
- **Custo cognitivo:** ninguém entende o sistema inteiro.

### A conta que quase ninguém faz: disponibilidade em cadeia

Se um pedido precisa passar por vários serviços **em sequência síncrona**, as disponibilidades se multiplicam. Cinco serviços com 99,9% cada (uns 43 minutos fora do ar por mês, cada um) resultam em 0,999 elevado a 5, que dá cerca de 99,5%. Um programa curto confirma:

```
 1 serviços em cadeia, cada um 99,9%: disponibilidade = 99.90%  (~43 min fora do ar por mês)
 3 serviços em cadeia, cada um 99,9%: disponibilidade = 99.70%  (~129 min fora do ar por mês)
 5 serviços em cadeia, cada um 99,9%: disponibilidade = 99.50%  (~216 min fora do ar por mês)
10 serviços em cadeia, cada um 99,9%: disponibilidade = 99.00%  (~430 min fora do ar por mês)
```

<mark>Cada serviço novo na cadeia síncrona piora o conjunto</mark>. Por isso a comunicação entre serviços importa tanto quanto a divisão.

![Cadeia síncrona Cliente, Gateway, Pedidos, Estoque, Pagamento e E-mail, cada serviço com 99,9%: 5 serviços em sequência dão 99,5%. Na versão alternativa o E-mail fica atrás de uma fila, fora da resposta, e só 4 serviços contam para o cliente.](./img/cadeia-disponibilidade.png)

### Comunicação: síncrona ou assíncrona

**Síncrona (requisição e resposta).** O serviço A chama B, por REST ou gRPC (veja [APIs: REST, gRPC, GraphQL e WebSocket](../01-junior/03-apis.md)), e espera a resposta. É simples de entender e de depurar, e é a escolha natural quando A **precisa** da resposta para continuar (por exemplo, "esse cartão é válido?"). O custo: A fica acoplado à disponibilidade e à lentidão de B.

**Assíncrona (mensagens e eventos).** A publica uma mensagem numa fila ou num tópico (veja [Filas, pub/sub e eventos](04-filas-e-eventos.md)) e segue em frente. B consome quando puder. O custo é de outro tipo: mais difícil de rastrear, ordem e duplicatas para tratar, e o resultado só aparece depois.

Veja uma simulação com 10 mil pedidos em que o serviço de e-mail falha 5% das vezes:

```
Síncrono : 9494 de 10000 pedidos concluídos
Assíncrono: 10000 de 10000 pedidos concluídos; 506 e-mails esperam reenvio
```

No modo síncrono, um problema que não tem nada a ver com a compra do cliente derruba 506 pedidos. No assíncrono, o pedido é gravado e o e-mail sai depois, com reenvio. Regra de bolso: **o que o cliente precisa ver agora fica síncrono; o que pode acontecer depois vai para uma fila**.

### API gateway

Quando há muitos serviços, o cliente (app ou site) não deveria conhecer cada um. O **API gateway** é uma porta de entrada única: recebe todas as requisições e as encaminha ao serviço certo. O padrão é descrito, por exemplo, em microservices.io [3] e no Azure Architecture Center, que trata o gateway como um padrão de roteamento [4]. Ele costuma cuidar de tarefas transversais:

- **Roteamento:** `/pedidos/*` vai para o serviço de pedidos.
- **Autenticação e autorização** na borda, em vez de repetir em cada serviço.
- **Rate limiting** (veja [Rate limiting](05-rate-limiting.md)).
- **Agregação:** uma chamada do cliente vira várias internas, juntando as respostas. Um padrão relacionado é o BFF (Backend for Frontend), um gateway por tipo de cliente (app, web).
- **Terminação TLS, logs e métricas** centralizados.

O risco: o gateway vira um novo monólito (toda regra de negócio acaba nele) e um ponto único de falha, exigindo várias cópias atrás de um [load balancer](../01-junior/07-load-balancer.md).

### Service discovery

Em microsserviços, as máquinas mudam o tempo todo: novas instâncias sobem, antigas caem, os endereços IP mudam. Não dá para escrever o IP do serviço de pagamentos no código. O **service discovery** é o mecanismo que responde "onde está o serviço X agora?". Há duas formas:

1. **No cliente:** o chamador consulta um registro (um catálogo de instâncias saudáveis) e escolhe uma instância.
2. **No servidor:** o chamador fala com um nome fixo, e um load balancer ou proxy do ambiente escolhe a instância. No Kubernetes, por exemplo, o recurso Service dá um nome estável a um conjunto de instâncias.

O catálogo é mantido com **health checks**, que tiram instâncias com defeito do cardápio. Vale o mesmo cuidado de qualquer ponto crítico: o próprio catálogo precisa ser replicado e confiável.

### Quando dividir, passo a passo

Uma regra de decisão que funciona bem:

1. <mark>**Comece por um monólito modular**</mark>, com fronteiras pelo negócio ("pedidos", "pagamentos"), não por camada técnica.
2. **Meça** o que dói: tempo de build, conflitos de deploy, um módulo que precisa de escala diferente, um time que trava outro.
3. **Extraia um módulo por vez**, começando pelo que tem fronteira mais clara e menos dados compartilhados.
4. **Dê ao novo serviço seu próprio banco** e migre os dados com cuidado. Serviços que compartilham o mesmo banco são um monólito distribuído: os piores dos dois mundos.
5. **Repita só se a dor continuar.** Muitas empresas param com um punhado de serviços grandes e estão bem.

Sinais de que a divisão faz sentido: times que se bloqueiam, partes com requisitos de escala ou de disponibilidade muito diferentes, necessidade de isolar um componente por segurança ou regulação. Sinais de que não: time pequeno, produto ainda mudando de direção, fronteiras que você ainda não consegue desenhar.

## Na prática

### Sem código

Abra o app de uma grande loja online e pense nas partes que você usa numa compra: busca, página de produto, carrinho, pagamento, e-mail de confirmação, rastreio. Para cada uma, pergunte: se esta parte caísse por 10 minutos, o que o cliente ainda conseguiria fazer? A busca fora do ar impede de achar produtos novos, mas não de pagar o que já está no carrinho. O e-mail fora do ar não deveria impedir a compra. Esse exercício mostra onde as fronteiras (e os acoplamentos) naturais estão.

Em papel: desenhe um monólito modular da sua loja com 4 módulos e liste, em cada fronteira, 3 operações que o módulo oferece aos outros. Se não consegue listar 3, a fronteira está provavelmente no lugar errado.

### Com código

O código abaixo simula 10 mil pedidos em que o e-mail falha 5% das vezes, no modo síncrono (o pedido depende do e-mail) e no assíncrono (o e-mail vai para uma fila de reenvio), e calcula a disponibilidade de uma cadeia de serviços. Você vai ver os números da seção anterior.

```python
import random
random.seed(7)

# Parte 1: disponibilidade de uma cadeia síncrona
for n in (1, 3, 5, 10):
    disp = 0.999 ** n
    print(f"{n:>2} serviços em cadeia, cada um 99,9%: disponibilidade = {disp*100:.2f}%  "
          f"(~{(1-disp)*30*24*60:.0f} min fora do ar por mês)")

# Parte 2: 10 000 pedidos; o serviço de e-mail falha em 5% das chamadas
PEDIDOS, FALHA_EMAIL = 10_000, 0.05
ok_sync = ok_async = 0
fila_email = []
for i in range(PEDIDOS):
    email_ok = random.random() > FALHA_EMAIL
    # síncrono: o pedido só conclui se o e-mail também deu certo
    if email_ok: ok_sync += 1
    # assíncrono: o pedido é gravado e o e-mail vai para uma fila (reenvio depois)
    ok_async += 1
    if not email_ok: fila_email.append(i)
print(f"\nSíncrono : {ok_sync} de {PEDIDOS} pedidos concluídos")
print(f"Assíncrono: {ok_async} de {PEDIDOS} pedidos concluídos; {len(fila_email)} e-mails esperam reenvio")
```

O ponto é conceitual: <mark>a fila transforma "falha do e-mail" em "e-mail atrasado"</mark>, sem tirar a compra do cliente. Em produção, essa fila precisa de reenvio com limite e de uma fila de mensagens mortas, como visto em [Filas, pub/sub e eventos](04-filas-e-eventos.md).

## Decisões e trade-offs

- **Monólito, modular ou microsserviços?** <mark>Time pequeno, produto novo: monólito modular</mark>. Vários times, domínios claros, necessidades de escala e deploy diferentes: serviços. A decisão é tanto sobre pessoas quanto sobre tecnologia (a ideia de que a arquitetura reflete a estrutura da organização é conhecida como lei de Conway).
- **Tamanho do serviço.** "Micro" não quer dizer "minúsculo". Um serviço deve ser grande o bastante para ser dono de uma capacidade de negócio completa. Serviços pequenos demais criam conversas excessivas entre si.
- **Síncrono ou assíncrono.** Síncrono quando o chamador precisa da resposta agora; assíncrono quando pode esperar ou quando o acoplamento temporal é um risco. Misturar os dois é normal.
- **Banco por serviço ou compartilhado.** <mark>Banco compartilhado parece prático e destrói a independência</mark>: qualquer mudança de esquema vira um problema de todos. O banco por serviço custa em consultas entre serviços, que viram APIs, eventos ou cópias de leitura.
- **Gateway único ou BFFs.** Um gateway só é simples, mas vira gargalo de equipe. Um por tipo de cliente dá autonomia, com mais peças para manter.

## Erros comuns

- Começar com microsserviços "porque é moderno", sem time, sem ferramentas e sem fronteiras claras.
- Dividir por camada técnica ("serviço de banco", "serviço de regras") em vez de por capacidade de negócio.
- O monólito distribuído: serviços separados que compartilham o banco ou precisam ser publicados juntos.
- Fazer cadeias longas de chamadas síncronas, sem timeout, sem retry controlado e sem fallback.
- Esquecer o rastreamento entre serviços: sem um identificador de requisição que atravessa tudo, depurar vira adivinhação.
- Tratar o API gateway como lugar para regras de negócio.

## Resumo para fixar

- Monólito não é erro; é a melhor escolha inicial para quase todo mundo.
- O monólito modular dá organização sem pagar o custo de uma rede de serviços e prepara uma divisão futura.
- Microsserviços ganham em escala independente e autonomia de times, e custam em rede, consistência de dados e operação.
- Cada serviço dono dos seus dados é a regra que dá sentido (e dor) ao estilo.
- Cadeias síncronas multiplicam indisponibilidade; o que pode esperar vai para uma fila.
- API gateway centraliza a entrada; service discovery responde "onde está o serviço agora".

## Para ir além

- **Strangler fig.** Padrão de migração gradual em que o código novo "estrangula" o antigo: um roteador envia partes do tráfego ao serviço novo, uma rota por vez, até o monólito esvaziar. Descrito por Fowler.
- **Lei de Conway.** Organizações projetam sistemas que copiam a sua estrutura de comunicação. A "manobra de Conway inversa" é desenhar o time para obter a arquitetura desejada.
- **Service mesh.** Uma camada de proxies ao lado de cada serviço (sidecars) cuida de mTLS, retries e métricas sem mudar o código. Resolve um problema real e adiciona complexidade própria.
- **Padrões de dados.** Saga, outbox e CQRS lidam com dados distribuídos; aparecem nos tópicos sênior [Transações distribuídas](../03-senior/02-transacoes-distribuidas.md) e [Event sourcing e CQRS](../03-senior/03-event-sourcing-e-cqrs.md).
- **Guia do Azure.** Cobre decomposição por domínio, gateways, comunicação e dados [5].

## Como estudar

1. Leia "MonolithFirst", de Martin Fowler. É curto e dá o argumento central do tópico [1].
2. Leia o artigo "Microservices", de Lewis e Fowler, para as características do estilo [2].
3. Exercício: pegue uma aplicação que você conhece (ou inventada, como uma loja) e desenhe um monólito modular com 4 módulos. Depois responda: qual seria o primeiro módulo a virar serviço, e por quê? Resultado esperado: uma justificativa baseada em dor concreta (escala, time, deploy), não em gosto.

## Vídeos para estudar

- **"Aprenda MONOLITO MODULAR ANTES de MICROSERVIÇOS"**, canal Fernanda Kipper, cerca de 16 minutos, em português. Explica o monólito modular como passo anterior aos microsserviços. Serve de introdução em português ao tema central do tópico. https://www.youtube.com/watch?v=CwIyDq6nhdk
- **"What Are Microservices Really All About? (And When Not To Use It)"**, canal ByteByteGo, cerca de 5 minutos, em inglês. Visão geral rápida do estilo, com ênfase em quando evitá-lo. Serve como revisão antes de decidir. https://www.youtube.com/watch?v=lTAcCNbJ7KE

## Conecta com

- [Escalabilidade vertical e horizontal](../01-junior/06-escalabilidade.md): por que serviços stateless escalam melhor.
- [APIs: REST, gRPC, GraphQL e WebSocket](../01-junior/03-apis.md): como os serviços conversam de forma síncrona.
- [Load balancer](../01-junior/07-load-balancer.md): o gateway e os serviços ficam atrás de um.
- [Filas, pub/sub e eventos](04-filas-e-eventos.md): a comunicação assíncrona.
- [Rate limiting](05-rate-limiting.md): uma tarefa comum do gateway.
- [Transações e níveis de isolamento](06-transacoes-e-isolamento.md): o que se perde ao separar o banco.
- [Transações distribuídas, sagas e idempotência](../03-senior/02-transacoes-distribuidas.md): como manter dados coerentes entre serviços.
- [Resiliência: timeouts, retries, circuit breaker e backpressure](../03-senior/04-resiliencia.md): como evitar que uma falha se espalhe pela cadeia.
- [Filas e picos em produção de IA](../../07-producao/04-filas-e-picos.md): o mesmo uso de filas em apps de IA.

## Fontes

1. Martin Fowler, "MonolithFirst". https://martinfowler.com/bliki/MonolithFirst.html
2. James Lewis e Martin Fowler, "Microservices". https://martinfowler.com/articles/microservices.html
3. Chris Richardson, "Pattern: API Gateway / Backends for Frontends", microservices.io. https://microservices.io/patterns/apigateway.html
4. "Gateway Routing pattern", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-routing
5. "Microservices architecture style", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/microservices/
6. Chris Richardson, "Microservice Architecture pattern", microservices.io. https://microservices.io/patterns/microservices.html
