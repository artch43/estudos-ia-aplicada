---
titulo: "O caminho de uma requisição"
etapa: 01 · Júnior
ordem: 2
resumo: "Entre apertar Enter e ver a página, o navegador resolve um nome em IP (DNS), abre uma conexão (TCP), a protege (TLS), troca mensagens HTTP e passa por proxies até chegar a um servidor."
tempo_leitura: "14 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Quando você digita `https://loja.exemplo.com/produtos` e aperta Enter, uma sequência de conversas acontece em poucas dezenas de milissegundos. A analogia é pedir uma pizza por telefone. Primeiro você procura o número da pizzaria na lista (DNS). Depois liga e espera alguém atender (conexão TCP). Os dois confirmam que estão falando com a pessoa certa e combinam um código para ninguém ouvir a conversa (TLS). Aí você diz o pedido (requisição HTTP), a cozinha prepara e o entregador traz (resposta). No caminho, pode haver um atendente que filtra e distribui chamadas (proxy). Entender cada etapa mostra onde o tempo vai e onde as coisas podem quebrar.

## Por que isso importa

Cada etapa custa tempo e pode falhar. Se uma página demora 2 segundos para abrir, a pergunta útil é: em qual etapa? Resolver o nome do servidor, abrir a conexão, esperar o servidor processar ou baixar os dados? Cada resposta leva a uma solução diferente: DNS mais rápido, servidor mais perto do usuário, cache, compressão.

Quase todas as peças de system design (balanceador, cache, CDN, API gateway) se encaixam em algum ponto desse caminho. Saber o caminho de cor é o mapa para o resto da trilha.

## Como funciona

Vamos acompanhar um acesso a `https://loja.exemplo.com/produtos`, em seis passos.

### Passo 0: anatomia de uma URL

Uma URL (endereço) tem partes com funções diferentes:

```
https://loja.exemplo.com:443/produtos?pagina=2
  |            |           |      |        |
 esquema     host        porta  caminho  parâmetros
```

- **Esquema** (`https`): o protocolo a usar.
- **Host** (`loja.exemplo.com`): o nome da máquina (ou do serviço).
- **Porta** (`443`): a "porta de entrada" no servidor. HTTPS usa 443 por padrão e HTTP usa 80, então você quase nunca a vê.
- **Caminho** e **parâmetros**: o que você quer, dentro do servidor.

### Passo 1: DNS (descobrir o IP do nome)

Computadores se encontram por **endereço IP** (por exemplo, `172.66.147.243`), não por nome. O **DNS** (Domain Name System) é o sistema que traduz nomes em IPs, como uma lista telefônica distribuída pelo mundo.

O navegador não pergunta direto à "lista inteira". Em geral:

1. O navegador olha no seu próprio cache e no do sistema operacional. Se já resolveu `loja.exemplo.com` há pouco, usa a resposta guardada.
2. Se não, pergunta a um **resolvedor recursivo** (o do seu provedor ou um público como o 1.1.1.1 ou 8.8.8.8). Ele faz o trabalho pesado.
3. O resolvedor, se não tem a resposta em cache, pergunta aos servidores da raiz ("quem cuida de `.com`?"), depois aos de `.com` ("quem cuida de `exemplo.com`?"), e por fim ao **servidor autoritativo** de `exemplo.com`, que sabe a resposta.
4. A resposta volta e vem com um **TTL** (time to live): por quantos segundos ela pode ser guardada em cache. Com TTL de 300, você não precisa perguntar de novo por 5 minutos.

Tipos de registro mais comuns: **A** (nome para IPv4), **AAAA** (nome para IPv6), **CNAME** (apelido de outro nome). Um nome pode devolver vários IPs; é uma forma simples de distribuir tráfego, que vimos de relance e voltará no tópico de [load balancer](07-load-balancer.md).

O ponto de desenho: DNS é cacheado em várias camadas. Isso o torna rápido, mas também significa que mudar um IP leva tempo para "pegar" em todo lugar (o TTL).

### Passo 2: TCP (abrir a conexão)

Com o IP em mãos, o navegador abre uma conexão **TCP**. TCP é o protocolo que garante que os bytes cheguem completos e na ordem, reenviando o que se perder. Para começar, cliente e servidor fazem o **handshake de três vias**:

1. O cliente manda `SYN` ("quero conversar").
2. O servidor responde `SYN-ACK` ("ok, eu também").
3. O cliente manda `ACK` ("combinado").

Isso custa **1 RTT** (round-trip time, o tempo de ida e volta de uma mensagem). Se o servidor está a 25 ms de você, são 25 ms de espera só para abrir a porta. Por isso servidores mais perto do usuário ajudam, e por isso reaproveitar conexões é tão valioso.

### Passo 3: TLS (proteger a conversa)

A letra S de HTTPS vem do **TLS** (Transport Layer Security). Ele faz duas coisas: prova que você está falando com o servidor verdadeiro (por meio de um certificado emitido por uma autoridade confiável) e **criptografa** tudo que vai e volta, para que ninguém no caminho leia.

O handshake do TLS 1.3 funciona em 1 RTT, de forma simplificada: o cliente envia as opções e uma parte da chave; o servidor responde com seu certificado e a outra parte; as duas pontas calculam uma chave compartilhada e passam a criptografar. A versão anterior (TLS 1.2) precisava de 2 RTTs [5][6].

Resumo do custo até agora, com o servidor a 25 ms: DNS (se não estiver em cache) mais 1 RTT de TCP mais 1 RTT de TLS, antes de enviar um único byte do pedido. É por isso que o navegador tenta **reaproveitar a conexão** para várias requisições.

### Passo 4: HTTP (fazer o pedido)

**HTTP** é a linguagem do pedido e da resposta. É texto estruturado (em HTTP/1.1) em duas partes, **requisição** e **resposta**.

A requisição:

```
GET /produtos?pagina=2 HTTP/1.1
Host: loja.exemplo.com
Accept: application/json
Authorization: Bearer abc123
```

- **Método** (`GET`): a intenção. `GET` lê, `POST` cria, `PUT` substitui, `DELETE` remove. O tópico de [APIs](03-apis.md) aprofunda.
- **Caminho**: o recurso pedido.
- **Cabeçalhos** (headers): metadados, como o formato aceito e as credenciais.
- Opcionalmente, um **corpo** (body), nos métodos que enviam dados.

A resposta:

```
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: max-age=60

{"produtos": [ ... ]}
```

- **Código de status**: o resultado, em famílias. **2xx** sucesso (200 OK, 201 Created). **3xx** redirecionamento (301, 302, 304 Not Modified). **4xx** erro de quem pediu (400 pedido ruim, 401 não autenticado, 403 proibido, 404 não encontrado, 429 muitos pedidos). **5xx** erro do servidor (500 erro interno, 502 e 503 serviço indisponível, 504 tempo esgotado). Quando o problema é seu, 4xx; quando é do servidor, 5xx. Essa distinção guia quem investiga o erro [3].
- **Cabeçalhos da resposta**, como `Cache-Control` (por quanto tempo pode ser guardada).
- **Corpo**: os dados.

### Passo 5: do servidor ao banco e de volta

A requisição chega ao servidor de aplicação. Ele autentica o usuário, executa a lógica, consulta cache e banco de dados, monta a resposta e a devolve. Esse trabalho interno é a parte que você controla diretamente e costuma ser onde mora a maior parte da latência.

### E os proxies no meio do caminho?

Um **proxy** é um intermediário que repassa pedidos. Há dois tipos que você precisa distinguir:

- **Forward proxy** age em nome do cliente. Exemplo: o proxy da empresa onde você trabalha, que filtra os sites que você acessa. O servidor vê o proxy, não você.
- **Reverse proxy** age em nome do servidor. Fica na frente dos servidores e recebe os pedidos como se fosse eles. O cliente nem sabe que existe. Exemplos: Nginx, Cloudflare. Ele pode terminar o TLS, comprimir respostas, guardar cache, esconder os servidores reais e distribuir o tráfego entre eles (aí vira um [load balancer](07-load-balancer.md)).

Uma **CDN** (content delivery network) é uma rede de reverse proxies espalhados pelo mundo, que guarda cópias de arquivos perto dos usuários. Ela é o assunto de [Armazenamento de objetos e CDN](../02-pleno/08-armazenamento-de-objetos-e-cdn.md).

<!-- diagrama: caminho-da-requisicao — Linha do tempo horizontal do acesso a https://loja.exemplo.com/produtos, com servidor a 25 ms. À esquerda "Navegador"; à direita "Servidor de aplicação" e "Banco". Etapas numeradas ao longo da linha: 1 DNS (navegador consulta resolvedor, retorna IP 172.66.147.243, "~20 ms, pulável se estiver em cache"); 2 TCP handshake (SYN, SYN-ACK, ACK, "1 RTT"); 3 TLS 1.3 (ClientHello, ServerHello + certificado, "1 RTT"); 4 HTTP GET /produtos passando por "Reverse proxy / CDN" em dourado; 5 servidor consulta cache/banco; 6 resposta 200 OK com JSON. Abaixo da linha, uma régua de tempo com os trechos DNS, TCP, TLS e HTTP em cores diferentes, o trecho "HTTP" em dourado. -->

### HTTP/1.1, HTTP/2 e HTTP/3

O HTTP evoluiu para resolver um problema de fila.

**HTTP/1.1** manda um pedido por vez em cada conexão: se o primeiro é lento, os seguintes esperam (o chamado bloqueio de cabeça de fila, ou *head-of-line blocking*). Para contornar, navegadores abrem várias conexões em paralelo com o mesmo servidor, o que custa mais TCP e TLS. Com `keep-alive`, a conexão é mantida aberta para novos pedidos, evitando refazer o handshake.

**HTTP/2** (RFC 9113) usa uma conexão só e **multiplexa**: vários pedidos e respostas viajam intercalados no mesmo canal, em "fluxos" independentes. Também comprime cabeçalhos. Resultado: menos conexões e páginas com muitos arquivos carregam melhor [2]. Mas ainda roda sobre TCP: se um pacote se perde, TCP segura todos os fluxos até reenviá-lo.

**HTTP/3** (RFC 9114) troca o TCP pelo **QUIC**, um protocolo sobre UDP. Cada fluxo é independente na camada de transporte, então a perda de um pacote só atrasa o fluxo afetado. O QUIC também embute o TLS 1.3 no handshake, reduzindo o tempo de abertura de conexão, e facilita mudar de rede (do Wi-Fi para o 4G) sem derrubar a conexão [1].

| Versão | Transporte | Ideia central |
| --- | --- | --- |
| HTTP/1.1 | TCP | Um pedido por vez por conexão; várias conexões em paralelo |
| HTTP/2 | TCP | Multiplexação em uma conexão; cabeçalhos comprimidos |
| HTTP/3 | QUIC (sobre UDP) | Fluxos independentes; handshake mais curto |

Para o seu código de aplicação, a boa notícia: o servidor web e o navegador negociam a versão sozinhos. Mas saber a diferença explica por que, em HTTP/1.1, se otimizava juntando arquivos, e em HTTP/2 e 3 isso importa menos.

## Na prática

### Sem código

**Veja o caminho no navegador.** Abra um site qualquer, abra as ferramentas de desenvolvedor (F12) e vá à aba **Network** (Rede). Recarregue a página. Clique em uma requisição e abra a guia **Timing**. Você verá as barras que correspondem às etapas deste tópico: DNS lookup, Initial connection (TCP), SSL (TLS), Waiting (o servidor pensando) e Content download. Ative a coluna **Protocol** (clique com o direito no cabeçalho da tabela) e veja `h2` (HTTP/2) ou `h3` (HTTP/3) em muitos sites.

O que observar: na segunda carga do mesmo site, as barras de DNS e conexão costumam sumir, porque a conexão foi reaproveitada. E a espera pelo servidor ("Waiting") costuma ser a barra maior.

**Veja o DNS no terminal.** Se você usa macOS ou Linux, rode `dig example.com A`. Na linha de resposta você verá o nome, o TTL (em segundos), o tipo `A` e um ou mais IPs. Rode de novo e repare que o TTL diminui: é o cache em ação.

**Meça com `curl`.** Para um resumo de tempos de uma requisição:

```
curl -s -o /dev/null -w "dns %{time_namelookup}s  tcp %{time_connect}s  tls %{time_appconnect}s  primeiro byte %{time_starttransfer}s  total %{time_total}s  http %{http_version}\n" https://example.com
```

A saída é algo como `dns 0.014s  tcp 0.025s  tls 0.042s  primeiro byte 0.061s  total 0.061s  http 2`. Os tempos são acumulados: cada um inclui os anteriores.

### Com código

O script abaixo faz, na mão, as quatro etapas com a biblioteca padrão do Python: resolve o nome (DNS), abre a conexão (TCP), negocia a criptografia (TLS) e envia um pedido HTTP/1.1, medindo cada trecho. Ao rodar, você verá o IP, a versão do TLS, a primeira linha da resposta e quanto tempo cada etapa levou.

```python
# Mostra as etapas de uma requisição HTTP "na mão": DNS, TCP, TLS, HTTP
import socket, ssl, time
host = "example.com"
t0 = time.perf_counter()
ip = socket.getaddrinfo(host, 443, socket.AF_INET)[0][4][0]   # 1) DNS: nome -> IP
t1 = time.perf_counter()
sock = socket.create_connection((ip, 443))                     # 2) TCP: handshake de 3 vias
t2 = time.perf_counter()
ctx = ssl.create_default_context()
tls = ctx.wrap_socket(sock, server_hostname=host)              # 3) TLS: criptografia e certificado
t3 = time.perf_counter()
# 4) HTTP: o pedido é só texto com formato definido
tls.sendall(f"GET / HTTP/1.1\r\nHost: {host}\r\nConnection: close\r\n\r\n".encode())
dados = b""
while True:
    p = tls.recv(4096)
    if not p: break
    dados += p
t4 = time.perf_counter()
print("IP:", ip)
print("versão TLS:", tls.version())
print("primeira linha:", dados.split(b"\r\n")[0].decode())
for nome, a, b in [("DNS", t0, t1), ("TCP", t1, t2), ("TLS", t2, t3), ("HTTP", t3, t4)]:
    print(f"{nome:5} {(b-a)*1000:7.1f} ms")
```

Saída de uma execução:

```
IP: 172.66.147.243
versão TLS: TLSv1.3
primeira linha: HTTP/1.1 200 OK
DNS      21.9 ms
TCP      22.9 ms
TLS      44.2 ms
HTTP     91.3 ms
```

Os números mudam a cada execução e dependem da sua rede. O padrão que importa: o TCP leva cerca de um RTT, o TLS custa um pouco mais (RTT mais o cálculo e a verificação do certificado) e, antes do primeiro byte útil, já se passaram dezenas de milissegundos. Rode duas ou três vezes e compare. O DNS, depois da primeira vez, costuma cair porque o sistema guarda a resposta em cache.

## Decisões e trade-offs

- **TTL do DNS: curto ou longo?** Curto (60 s) permite trocar de servidor rápido em uma emergência, mas aumenta as consultas. Longo (horas) reduz carga, mas atrasa mudanças. Muitos times baixam o TTL antes de uma migração planejada.
- **Terminar o TLS onde?** No reverse proxy ou balanceador (mais simples, e o tráfego interno vai sem criptografia) ou até o servidor da aplicação (mais seguro internamente, mais complexo). Em ambientes sensíveis, usa-se criptografia também entre serviços.
- **Conexões persistentes.** Reaproveitar conexões economiza handshakes, mas conexões abertas consomem memória no servidor. Há um equilíbrio entre mantê-las e fechá-las.
- **HTTP/3 vale a pena?** Ajuda mais em redes instáveis (celular). Muitos provedores de CDN já o oferecem; ligar costuma ser uma configuração, não uma reescrita.
- **O que se espera de cada nível?** Júnior: explicar as etapas e ler uma aba Network. Pleno: diagnosticar onde a latência está e escolher entre as opções de cache e CDN. Sênior: decidir arquitetura de borda, tratar falhas de DNS e de certificado, e saber o custo operacional.

## Erros comuns

- Achar que "a internet" é um bloco só: cada etapa tem custo e falha própria.
- Esquecer que o cache de DNS atrasa mudanças de IP.
- Confundir 4xx com 5xx e procurar o bug no lugar errado.
- Não ver a diferença entre forward e reverse proxy.
- Abrir uma conexão nova para cada requisição entre serviços, pagando TCP e TLS toda vez.
- Deixar o certificado TLS expirar: o site cai por completo, mesmo com tudo mais funcionando.
- Medir só o "tempo total" e não separar as etapas.

## Resumo para fixar

- Uma requisição passa por DNS, TCP, TLS e HTTP, nessa ordem, antes de a resposta voltar.
- DNS traduz nome em IP e é cacheado com TTL; TCP e TLS custam cerca de 1 RTT cada.
- HTTP é pedido e resposta, com método, caminho, cabeçalhos e código de status (2xx, 3xx, 4xx, 5xx).
- Reverse proxies ficam na frente dos servidores (e a CDN é uma rede deles); forward proxies agem pelo cliente.
- HTTP/2 multiplexa numa conexão; HTTP/3 usa QUIC para evitar bloqueio de cabeça de fila no transporte.

## Para ir além

- **HTTP/1.1, HTTP/2 e HTTP/3 nos RFCs.** A semântica comum (métodos, status, cabeçalhos) está no RFC 9110; o HTTP/2 no 9113 e o HTTP/3 no 9114 [1][2][3].
- **TLS 1.3.** O RFC 8446 descreve o handshake de 1 RTT e a opção de 0-RTT (reenvio rápido para conexões retomadas), que traz riscos de repetição de pedidos [4].
- **DNSSEC, DoH e DoT.** Extensões de DNS para autenticar respostas (DNSSEC) e cifrar as consultas (DNS sobre HTTPS e sobre TLS).
- **Anycast.** Técnica em que vários servidores anunciam o mesmo IP e a rede entrega ao mais próximo; usada por resolvedores públicos e CDNs.
- **Ferramentas.** `dig`, `curl -v`, `openssl s_client` e o Wireshark mostram cada etapa em detalhe.

## Como estudar

1. Leia a visão geral de HTTP da MDN para fixar o formato de requisição e resposta [7].
2. Abra a aba Network de um site que você usa e identifique DNS, conexão, TLS e espera.
3. Exercício: rode o script deste tópico para três sites (um nacional, um internacional, um com CDN). Resultado esperado: os tempos de DNS e TCP crescem com a distância, e o de TLS acompanha o de TCP.
4. Rode `curl -w` apontando para o mesmo site duas vezes seguidas e compare o campo `dns`.

## Vídeos para estudar

- **"O Que Acontece Quando Você Digita uma URL?"**, canal Leandro Hirt | Academify, cerca de 3 minutos, em português. Resumo curto em português do caminho do navegador até a página. https://www.youtube.com/watch?v=DwODmjrHxs0
- **"What happens when you type a URL into your browser?"**, canal ByteByteGo, cerca de 5 minutos, em inglês. Versão ilustrada do mesmo caminho, com DNS, TCP, HTTP e renderização. https://www.youtube.com/watch?v=AlkDbnbv7dk
- **"Everything You Need to Know About DNS: Crash Course System Design #4"**, canal ByteByteGo, cerca de 6 minutos, em inglês. Foco no DNS e em como as consultas são resolvidas. https://www.youtube.com/watch?v=27r4Bzuj5NQ
- **"HTTP vs HTTPS Explained"**, canal ByteByteGo, cerca de 7 minutos, em inglês. Mostra o que o TLS acrescenta ao HTTP. https://www.youtube.com/watch?v=WvSVSbGo0wI

## Conecta com

- [O que é system design](01-o-que-e-system-design.md): o método em que cada etapa vira um requisito de latência.
- [APIs](03-apis.md): o que vai dentro da requisição HTTP.
- [Cache](05-cache.md): como evitar refazer o caminho todo.
- [Load balancer](07-load-balancer.md): o reverse proxy que distribui o tráfego.
- [Números de latência](08-numeros-de-latencia.md): quanto cada etapa custa em ordem de grandeza.
- [Armazenamento de objetos e CDN](../02-pleno/08-armazenamento-de-objetos-e-cdn.md): aproximar o conteúdo do usuário.

## Fontes

1. RFC 9114, "HTTP/3", IETF. https://www.rfc-editor.org/rfc/rfc9114
2. RFC 9113, "HTTP/2", IETF. https://www.rfc-editor.org/rfc/rfc9113
3. RFC 9110, "HTTP Semantics", IETF. https://www.rfc-editor.org/rfc/rfc9110
4. RFC 8446, "The Transport Layer Security (TLS) Protocol Version 1.3", IETF. https://www.rfc-editor.org/rfc/rfc8446
5. "What happens in a TLS handshake?", Cloudflare Learning Center. https://www.cloudflare.com/learning/ssl/what-happens-in-a-tls-handshake/
6. "What is DNS?", Cloudflare Learning Center. https://www.cloudflare.com/learning/dns/what-is-dns/
7. "An overview of HTTP", MDN Web Docs, Mozilla. https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview
