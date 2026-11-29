---
titulo: "Load balancer"
etapa: 01 · Júnior
ordem: 7
resumo: "O load balancer recebe os pedidos e os reparte entre vários servidores, tira do ar os que falham e é a peça que faz a escala horizontal funcionar."
tempo_leitura: "12 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Load balancer (balanceador de carga) é o recepcionista de um restaurante com vários garçons. Ele fica na porta, olha quem está livre e manda cada cliente para uma mesa, em vez de deixar todo mundo correr para o mesmo garçom. Se um garçom passa mal, o recepcionista para de mandar gente para ele. Em software, o recepcionista é um programa ou serviço que recebe todos os pedidos de um endereço único e os distribui entre vários servidores iguais, evitando sobrecarga e escondendo falhas dos usuários.

## Por que isso importa

No tópico anterior, vimos que escalar na horizontal significa ter várias máquinas iguais. Mas o usuário digita um endereço só, `loja.com`. Alguém precisa decidir para qual das 8 máquinas cada pedido vai. Esse alguém é o load balancer.

Sem ele, você teria três problemas. Primeiro, a carga ficaria desigual: um servidor com fila enorme e outro parado. Segundo, a queda de uma máquina derrubaria parte dos usuários, que continuariam sendo mandados a ela. Terceiro, para adicionar uma máquina nova, você teria de mexer em cada cliente.

Com ele, você ganha distribuição, tolerância a falhas e flexibilidade para adicionar ou tirar servidores sem o usuário perceber. É uma das peças mais comuns de qualquer arquitetura em produção.

## Como funciona

### O papel, passo a passo

Suponha uma loja com 3 servidores de aplicação (A, B e C) atrás de um load balancer.

1. O usuário abre `loja.com`. O DNS devolve o endereço **do load balancer**, não o de um servidor.
2. O pedido chega ao load balancer.
3. Ele escolhe um servidor saudável, usando um algoritmo (veremos os principais).
4. Repassa o pedido ao servidor escolhido, e recebe a resposta.
5. Devolve a resposta ao usuário, que nem sabe qual servidor o atendeu.

Em paralelo, o load balancer faz **health checks** (verificações de saúde): de tempos em tempos, pergunta a cada servidor "você está bem?". Se um deixa de responder, é retirado da rotação até voltar.

<!-- diagrama: load-balancer-fluxo — À esquerda, três ícones de "usuários". No centro, uma caixa dourada "Load balancer (loja.com)". À direita, três servidores "A", "B" e "C". Setas dos usuários ao LB, e do LB aos servidores, rotuladas "pedido 1 -> A", "pedido 2 -> B", "pedido 3 -> C", "pedido 4 -> A". Uma seta tracejada do LB a cada servidor com o rótulo "health check a cada 5 s". O servidor B aparece riscado (fora do ar) com seta cortada e a nota "removido da rotação, pedidos vão para A e C". -->

### Camada 4 e camada 7

O modelo de redes OSI divide a comunicação em camadas. Duas importam aqui.

**L4 (camada de transporte):** o load balancer olha só os endereços IP e as portas, e repassa as conexões TCP/UDP sem entender o conteúdo. É rápido e simples, porque não abre o pedido.

**L7 (camada de aplicação):** o load balancer entende o protocolo, em geral HTTP. Ele lê o endereço (`/api`, `/imagens`), cabeçalhos e cookies, e decide com base nisso. É mais lento por pedido, mas muito mais flexível.

O que o L7 permite:

- **Roteamento por caminho:** `/api/*` vai para os servidores de API e `/imagens/*` para outro grupo.
- **Roteamento por host:** `loja.com` e `admin.loja.com` vão para sistemas diferentes.
- **Terminar o TLS** (HTTPS) no balanceador, para que os servidores recebam tráfego já decifrado.
- **Reescrever cabeçalhos**, comprimir e até guardar cache.

Na AWS, essa divisão aparece nos produtos: o Application Load Balancer opera em L7 (HTTP/HTTPS), e o Network Load Balancer, em L4 [1]. Regra de bolso: use L7 quando precisa decidir com base no conteúdo; use L4 quando precisa de máxima velocidade ou de protocolos que não são HTTP.

### Reverse proxy

Um **proxy** é um intermediário. O proxy "comum" (forward proxy) fica do lado do cliente e fala em nome dele, como o de uma empresa. O **reverse proxy** fica do lado do servidor: recebe pedidos em nome dos servidores e os repassa a eles. O usuário só conversa com o proxy.

Um load balancer L7 é um reverse proxy que, entre outras coisas, escolhe entre vários servidores. Por isso programas como nginx e HAProxy fazem os dois papéis [3][6]. Mesmo com um só servidor, um reverse proxy ajuda: termina TLS, comprime, protege o servidor real e esconde a estrutura interna.

### Algoritmos de distribuição

Como o load balancer escolhe? Os principais:

| Algoritmo | Como escolhe | Bom para | Ponto fraco |
| --- | --- | --- | --- |
| Round robin | Um de cada vez, em rodízio: A, B, C, A, B, C... | Servidores iguais, pedidos parecidos | Ignora que pedidos têm custos diferentes |
| Round robin ponderado | Rodízio com pesos: A (peso 2) recebe o dobro | Servidores de capacidades diferentes | Pesos são fixos |
| Menos conexões (least connections) | O servidor com menos conexões ativas no momento | Pedidos de duração variada | Precisa acompanhar o estado |
| Hash do IP | O IP do cliente define o servidor | Manter o mesmo cliente no mesmo servidor | Distribuição desigual, muda se a lista muda |
| Aleatório | Sorteia | Simples e escala bem | Pode desequilibrar no curto prazo |

O nginx, por exemplo, usa round robin por padrão e oferece `least_conn` (menos conexões ativas), `ip_hash` e pesos por servidor [2]. A AWS lista round robin e "least outstanding requests" (menos pedidos em andamento) como algoritmos do ALB [4].

Por que "menos conexões" ganha quando os pedidos são desiguais? Veja a simulação: 300 pedidos, a maioria curta (1 unidade de trabalho) e alguns longos (10), distribuídos entre A, B e C.

```python
import random, itertools
random.seed(7)
servidores = ["A", "B", "C"]
# 300 pedidos; cada um dura um tempo diferente (a maioria curta, alguns longos)
duracoes = [random.choice([1, 1, 1, 1, 2, 2, 10]) for _ in range(300)]

def simular(escolher, nome):
    carga = {s: 0 for s in servidores}   # soma do trabalho entregue a cada servidor
    for d in duracoes:
        s = escolher(carga)
        carga[s] += d
    print(f"{nome:<22} {carga}  desequilíbrio (maior-menor): {max(carga.values())-min(carga.values())}")

rr = itertools.cycle(servidores)
simular(lambda c: next(rr), "round robin")
simular(lambda c: random.choice(servidores), "aleatório")
simular(lambda c: min(c, key=c.get), "menos carga (ideal)")

# Pesos: A tem o dobro da capacidade (peso 2), B e C peso 1
pesos = ["A", "A", "B", "C"]
rr2 = itertools.cycle(pesos)
cont = {s: 0 for s in servidores}
for _ in range(400): cont[next(rr2)] += 1
print("round robin com pesos 2:1:1 ->", cont)
```

Saída:

```
round robin            {'A': 189, 'B': 262, 'C': 215}  desequilíbrio (maior-menor): 73
aleatório              {'A': 244, 'B': 192, 'C': 230}  desequilíbrio (maior-menor): 52
menos carga (ideal)    {'A': 226, 'B': 221, 'C': 219}  desequilíbrio (maior-menor): 7
round robin com pesos 2:1:1 -> {'A': 200, 'B': 100, 'C': 100}
```

O round robin entrega o mesmo número de pedidos a cada servidor, mas não o mesmo trabalho: o B ficou com 262 unidades e o A com 189, uma diferença de 73. Escolher sempre quem tem menos carga fecha essa diferença para 7. Na prática, "menos conexões" é uma aproximação disso. Com pedidos todos iguais, o round robin já basta e é mais simples.

### Health checks: ativos e passivos

O load balancer precisa saber quem está vivo. Há duas formas:

- **Ativa:** ele mesmo envia pedidos de teste, como `GET /saude`, a cada poucos segundos. Se o servidor falha em N tentativas seguidas, é removido; se passa em M tentativas, volta.
- **Passiva:** ele observa os pedidos reais. Se um servidor devolve erros ou não responde, é marcado como fora por um tempo. O nginx de código aberto faz isso com os parâmetros `max_fails` e `fail_timeout` [2].

Um bom endpoint de saúde verifica o que importa (consegue falar com o banco?), mas sem ser tão pesado que ele próprio derrube o servidor. E cuidado com o oposto: se a verificação é muito sensível, uma lentidão passageira faz todos os servidores serem removidos ao mesmo tempo.

### Sessões "grudentas" (sticky sessions)

Se o app guarda a sessão na memória do servidor (o problema do tópico anterior), o load balancer pode ser configurado para sempre mandar o mesmo usuário ao mesmo servidor. Isso é **session persistence** ou sticky session. Pode ser por IP (`ip_hash`, no nginx [2]) ou por um cookie que o balanceador cria.

Funciona, mas tem custos: a carga fica desigual (um usuário pesado satura "seu" servidor), e se aquele servidor cai, a sessão se perde. O ALB da AWS suporta sticky sessions, e a documentação explica que são feitas por cookie [5]. A recomendação geral é projetar servidores stateless e usar sticky sessions só como solução temporária [7].

### E o load balancer, quem balanceia? O ponto único de falha

Se todo o tráfego passa pelo load balancer, ele próprio vira um ponto único de falha. As soluções:

1. **Vários balanceadores** em pares ativo-passivo (um espera o outro) ou ativo-ativo.
2. **Serviços gerenciados** da nuvem, que já rodam em várias zonas de disponibilidade. A AWS descreve que o seu balanceador envia tráfego a destinos em várias zonas [4].
3. **DNS na frente**, que devolve vários endereços de balanceadores.

Isso é, de certo modo, um balanceamento em camadas: o DNS distribui entre regiões, o balanceador entre servidores. Em sistemas muito grandes, também existe balanceamento global, que escolhe a região mais próxima do usuário.

### Balanceamento do lado do cliente e service mesh

Há outra abordagem: em vez de um balanceador no meio, o próprio cliente conhece a lista de servidores e escolhe um. É comum entre microsserviços (o serviço A escolhe uma instância do serviço B). Evita o salto extra, mas espalha a lógica por todo cliente. Esse assunto aparece no tópico de microsserviços da etapa Pleno.

## Na prática

### Sem código

Você pode "ver" um load balancer sem programar.

1. Abra um site grande e pesado, como o de um grande varejista, e aperte F12, aba Network.
2. Recarregue e clique no primeiro pedido (o documento principal). Nos cabeçalhos de resposta, procure nomes como `server`, `via`, `x-cache` ou `x-amz-cf-id`. Eles revelam proxies, CDNs ou balanceadores no meio do caminho.
3. Use um site de consulta de DNS (por exemplo, o comando `dig` ou "nslookup") para um domínio grande e consulte o registro A várias vezes. Alguns domínios devolvem endereços diferentes ou em ordem diferente a cada consulta: é balanceamento no nível do DNS.

Outra forma: pense em fila de banco ou de supermercado. A fila única que despacha para o próximo caixa livre é um load balancer de "menos ocupado". Compare com a fila separada em cada caixa (cada cliente escolhe), que é como não ter balanceador. Qual é mais justa? Qual lida melhor com um cliente demorado?

### Com código

Além da simulação de algoritmos acima, aqui vai uma configuração mínima de nginx, com round robin ponderado, health check passivo e sticky por IP.

> ⚠ Precisa do nginx instalado e três servidores de aplicação nas portas indicadas. Configuração conferida com a documentação oficial, mas não executada.

```nginx
# /etc/nginx/conf.d/loja.conf
upstream app {
    # ip_hash;                      # descomente para sticky por IP do cliente
    # least_conn;                   # ou escolha o servidor com menos conexões ativas
    server 10.0.0.1:8000 weight=2;  # recebe o dobro do tráfego (servidor mais potente)
    server 10.0.0.2:8000;
    server 10.0.0.3:8000 max_fails=3 fail_timeout=30s;  # health check passivo: 3 falhas = fora por 30 s
}

server {
    listen 80;
    location / {
        proxy_pass http://app;      # nginx atua como reverse proxy e balanceador
    }
}
```

Sem nenhuma diretiva de algoritmo, o nginx usa round robin [2]. Use apenas uma das linhas `ip_hash` ou `least_conn` por vez.

## Decisões e trade-offs

- **L4 ou L7:** L7 dá controle (rotas, TLS, cabeçalhos) ao custo de mais processamento; L4 é mais simples e rápido. Muitos sistemas usam os dois, L4 na frente e L7 atrás.
- **Gerenciado ou próprio:** o da nuvem poupa operação e já vem com alta disponibilidade; nginx ou HAProxy dão mais controle e funcionam em qualquer lugar.
- **Algoritmo:** comece com round robin; mude para menos conexões quando os pedidos têm durações muito diferentes (downloads, relatórios, streaming).
- **Sticky ou stateless:** prefira stateless. Sticky é aceitável como ponte para sistemas legados.
- **Onde terminar o TLS:** no balanceador simplifica os certificados e alivia os servidores, mas o tráfego interno passa sem criptografia, o que pode ser inaceitável em alguns contextos (volta no tópico de segurança).
- **O que se espera de cada nível:** júnior explica o que o balanceador faz e cita dois algoritmos; pleno distingue L4 de L7 e configura health checks; sênior projeta a alta disponibilidade do próprio balanceador e entende o comportamento sob falhas.

## Erros comuns

- Health check que responde "ok" sempre e não testa nada real, mantendo no ar um servidor quebrado.
- Health check pesado demais ou com limiar baixo demais, que remove servidores saudáveis em momentos de pico.
- Esquecer o tempo de "drenagem": ao tirar um servidor, não deixar que ele termine os pedidos em andamento.
- Ver o IP do balanceador nos logs em vez do IP do usuário; é preciso ler o cabeçalho `X-Forwarded-For`.
- Deixar o balanceador como único, sem redundância.
- Usar sticky sessions como regra e depois estranhar a carga desigual.

## Resumo para fixar

- O load balancer recebe os pedidos num endereço único e os distribui entre servidores iguais.
- Ele também detecta servidores doentes pelos health checks e para de enviar tráfego a eles.
- L4 decide por IP e porta; L7 entende HTTP e decide por caminho, host e cabeçalhos.
- Round robin é o padrão simples; menos conexões é melhor quando os pedidos têm custos diferentes.
- Reverse proxy é o intermediário do lado do servidor; o balanceador L7 é um deles.
- O próprio balanceador precisa ser redundante, para não virar ponto único de falha.

## Para ir além

- **Consistent hashing.** Quando o balanceador precisa mandar a mesma chave sempre ao mesmo servidor (como num cache distribuído), o hash simples quebra ao mudar o número de nós; consistent hashing resolve. Veja [Particionamento](../02-pleno/02-particionamento.md).
- **Balanceamento global (GSLB).** Distribui entre regiões, usando DNS ou anycast, com base em proximidade ou saúde.
- **Power of two choices.** Sorteia dois servidores e escolhe o menos carregado. Dá resultado quase tão bom quanto olhar todos, sem custo de coordenação.
- **Proxy protocol e X-Forwarded-For.** Formas de repassar o IP original do cliente por trás do balanceador.
- **Connection draining.** Retirar um servidor sem cortar pedidos em andamento, essencial em deploys sem parada.

## Como estudar

1. Leia a introdução do guia de load balancing do nginx [2] e a documentação de como o Elastic Load Balancing funciona [4].
2. Rode a simulação de algoritmos e mude a distribuição das durações (por exemplo, todos iguais). Resultado esperado: com durações iguais, o round robin deixa de ser pior que o "menos carga".
3. Exercício: suba dois servidores web em portas diferentes (por exemplo, com `python3 -m http.server 8001` e `8002` em pastas diferentes) e coloque o nginx na frente com a configuração acima. Derrube um servidor e veja o tráfego seguir no outro.

## Vídeos para estudar

- **"Load balancer - O que é um balanceador de carga? | Dias de Dev"**, canal Dias de Dev, cerca de 6 minutos, em português. Introdução curta ao que é um balanceador. https://www.youtube.com/watch?v=TNl08-PgimE
- **"O que é Load Balancer?"**, canal Augusto Galego, cerca de 8 minutos, em português. Explica o conceito e serve como segundo olhar sobre o tema. https://www.youtube.com/watch?v=OIw0kWQwGis
- **"LOAD BALANCING NA PRÁTICA: Tudo que Você Precisa pra Escalar Sistemas na Vida Real!"**, canal Renato Augusto, cerca de 39 minutos, em português. Aprofundamento para quem já entendeu o básico e quer ver o balanceamento em arquiteturas reais. https://www.youtube.com/watch?v=hhy6EDDjy-o

## Conecta com

- [Caminho de uma requisição](02-caminho-de-uma-requisicao.md): onde o balanceador aparece entre o DNS e o servidor.
- [Escalabilidade](06-escalabilidade.md): a razão de existir do balanceador e a exigência de servidores stateless.
- [Cache](05-cache.md): outra peça que fica na frente dos servidores.
- [Numeros de latência](08-numeros-de-latencia.md): quanto custa um salto extra pela rede.
- [Monólito e microsserviços](../02-pleno/07-monolito-e-microsservicos.md): API gateway e service discovery são parentes do balanceador.
- [Resiliência](../03-senior/04-resiliencia.md): circuit breaker e outras defesas que complementam os health checks.
- [Rate limits em apps de IA](../../07-producao/03-rate-limits.md): limitar tráfego na entrada, também feito em proxies.

## Fontes

1. "Elastic Load Balancing features", AWS. https://aws.amazon.com/elasticloadbalancing/features/
2. "Using nginx as HTTP load balancer", documentação do nginx. https://nginx.org/en/docs/http/load_balancing.html
3. HAProxy, documentação (introdução). https://docs.haproxy.org/3.0/intro.html
4. "How Elastic Load Balancing works", documentação da AWS. https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/how-elastic-load-balancing-works.html
5. "Sticky sessions for your Application Load Balancer", documentação da AWS. https://docs.aws.amazon.com/elasticloadbalancing/latest/application/sticky-sessions.html
6. "Layer 7 load balancing", glossário do NGINX. https://www.nginx.com/resources/glossary/layer-7-load-balancing/
7. System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
