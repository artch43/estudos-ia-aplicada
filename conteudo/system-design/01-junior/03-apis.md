---
titulo: "APIs: REST, gRPC, GraphQL e WebSocket"
etapa: 01 · Júnior
ordem: 3
resumo: "Uma API é o contrato de como um programa pede algo a outro; REST, gRPC, GraphQL e WebSocket são estilos diferentes de contrato, e a escolha depende de quem chama e do que precisa."
tempo_leitura: "15 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

API (Application Programming Interface) é o contrato que diz como um programa pede algo a outro: o que pode pedir, em que formato e o que recebe de volta. Pense no cardápio e no garçom de um restaurante. Você não entra na cozinha: escolhe um item do cardápio, o garçom leva o pedido e traz o prato. O cardápio é o contrato (o que existe e como pedir), o garçom é o canal. Estilos de API diferentes são formas diferentes de montar o cardápio e de conversar com o garçom. Um desenho de API ruim é caro de corrigir, porque outras pessoas e programas passam a depender dele.

## Por que isso importa

A API é a parte do seu sistema que os outros enxergam. O app de celular, o site, o parceiro que integra, o time vizinho: todos dependem dela. Duas características fazem dela uma decisão de peso:

1. **É difícil de mudar.** Se mil apps já usam o formato atual, trocar um campo quebra todos. Por isso uma API se desenha com cuidado e evolui com compatibilidade.
2. **Ela molda o desempenho.** Uma tela que precisa de 8 chamadas para montar, num celular em rede ruim, fica lenta. Uma API que devolve 3 MB quando o app só precisa de 3 KB desperdiça banda e bateria.

Exemplo: uma loja com 10 mil pedidos por dia. O app mostra a lista de pedidos de um cliente. A API precisa dizer como pedir (`GET /clientes/42/pedidos`), como paginar (50 por vez), o que acontece se o cliente não existir (404) e o que fazer quando o pedido é criado duas vezes por um toque duplo.

## Como funciona

### REST: recursos e métodos HTTP

**REST** é o estilo mais comum na web. Você modela o sistema como **recursos** (substantivos: clientes, pedidos, produtos), cada um com uma URL, e usa os **métodos HTTP** como verbos:

| Método | Faz | Exemplo |
| --- | --- | --- |
| `GET` | Lê | `GET /pedidos/7` |
| `POST` | Cria | `POST /pedidos` (corpo com os dados) |
| `PUT` | Substitui por inteiro | `PUT /pedidos/7` |
| `PATCH` | Altera parte | `PATCH /pedidos/7` |
| `DELETE` | Remove | `DELETE /pedidos/7` |

Regras de bolso de uma boa API REST [1]:

- URLs são **substantivos no plural**: `/pedidos`, não `/buscarPedidos`.
- Relações viram caminhos: `/clientes/42/pedidos`.
- O **código de status** diz o resultado: 200 OK, 201 Created (criou), 204 No Content, 400 (pedido ruim), 401 (não autenticado), 403 (sem permissão), 404 (não existe), 409 (conflito), 429 (muitos pedidos), 500 (erro do servidor).
- É **sem estado** (stateless): cada pedido carrega tudo que o servidor precisa saber (por exemplo, o token de autenticação). O servidor não "lembra" do pedido anterior. Isso é o que permite colocar vários servidores atrás de um balanceador, tema do tópico de [escalabilidade](06-escalabilidade.md).
- O formato mais comum dos dados é **JSON**, um texto estruturado legível por humanos.

Pontos fortes: simples, universal, fácil de depurar com o navegador ou `curl`, funciona bem com cache HTTP. Pontos fracos: o servidor decide o formato da resposta, então o cliente pode receber dados demais (*over-fetching*) ou ter de fazer várias chamadas para juntar o que precisa (*under-fetching*).

### gRPC: contratos tipados e rápidos

**gRPC** é um framework de chamada remota (RPC, *remote procedure call*), em que você chama uma função em outro serviço como se fosse local. O contrato é escrito num arquivo `.proto`, que define os serviços e as mensagens. As mensagens viajam em **Protocol Buffers**, um formato binário compacto, sobre HTTP/2 [2]. Dele saem códigos gerados para várias linguagens, o que dá um contrato tipado: se o cliente chama com um campo errado, nem compila.

Um trecho de `.proto`:

```
service Pedidos {
  rpc BuscarPedido (BuscarPedidoRequest) returns (Pedido);
}
message BuscarPedidoRequest { int64 id = 1; }
message Pedido { int64 id = 1; double total = 2; }
```

O gRPC suporta ainda **streaming**: o cliente, o servidor, ou ambos, enviam fluxos de mensagens numa só chamada [2]. Pontos fortes: eficiente (binário, HTTP/2), contratos fortes, bom para comunicação **entre serviços internos**. Pontos fracos: o binário não se lê a olho nu, o navegador não o chama direto (precisa de uma camada extra, como o gRPC-Web) e a depuração exige ferramentas.

### GraphQL: o cliente escolhe o que quer

Em **GraphQL**, a API expõe um único ponto de entrada e um **esquema** que descreve todos os dados disponíveis. O cliente envia uma consulta dizendo exatamente quais campos quer, e recebe só isso [3]:

```
query {
  cliente(id: 42) {
    nome
    pedidos(primeiros: 3) { id total }
  }
}
```

Uma consulta traz o cliente e seus três últimos pedidos, de uma vez, sem campos extras. Resolve o over e under-fetching e agrada a apps de celular com tela complexa. O custo fica no servidor: consultas muito aninhadas podem sobrecarregar o banco, e é preciso evitar o problema "N+1" (uma consulta por item de lista, em vez de uma só para todos). Cache HTTP também é mais difícil, porque tudo passa por um único endereço, em geral por `POST`.

### Tempo real: polling, long polling, SSE e WebSocket

As APIs acima seguem o modelo pergunta e resposta: o cliente pergunta, o servidor responde. Mas e se o servidor tem novidade (nova mensagem de chat, preço que mudou)? Há quatro formas:

| Técnica | Como funciona | Quando usar |
| --- | --- | --- |
| **Polling** | O cliente pergunta a cada N segundos: "tem novidade?" | Simples; novidades pouco frequentes |
| **Long polling** | O cliente pergunta; o servidor segura a resposta até haver novidade (ou um timeout) | Quando WebSocket não é opção |
| **SSE** (Server-Sent Events) | O servidor empurra eventos por uma conexão HTTP aberta, só no sentido servidor para cliente | Notificações, feeds, progresso de tarefa [4] |
| **WebSocket** | Uma conexão permanente, bidirecional, iniciada por um upgrade de HTTP [5] | Chat, jogos, edição colaborativa |

Exemplo: 10 mil usuários com a tela de acompanhamento de entrega aberta. Com polling a cada 5 segundos, são 2 mil requisições por segundo, a maioria respondendo "nada mudou". Com SSE, são 10 mil conexões abertas, que só trafegam quando há evento. A conta muda: menos requisições, mas mais conexões simultâneas a manter. Conexões longas pedem servidores preparados para milhares delas e um balanceador que as suporte.

### Como escolher

| Cenário | Boa escolha | Por quê |
| --- | --- | --- |
| API pública para parceiros | REST | Todos conhecem, fácil de testar e de documentar |
| Comunicação entre serviços internos, desempenho importa | gRPC | Binário, tipado, streaming |
| App de celular com telas ricas e dados em grafo | GraphQL | O cliente pede o que precisa, em uma ida |
| Chat, jogo, cursor compartilhado | WebSocket | Bidirecional e baixa latência |
| Notificações ou progresso, só servidor para cliente | SSE | Mais simples que WebSocket |

Uma empresa real mistura: REST na borda, gRPC entre serviços, WebSocket para o chat.

### Paginação: não devolva tudo de uma vez

Se `GET /pedidos` devolvesse 5 milhões de linhas, derrubaria o servidor e o cliente. A solução é a **paginação**: devolver em pedaços. Duas técnicas principais:

**Offset (deslocamento).** `GET /pedidos?limite=10&pagina=3`, ou `?offset=20&limite=10`. É simples e permite "pular para a página 50". Mas tem dois problemas. Primeiro, o banco precisa percorrer e descartar as primeiras N linhas, então páginas profundas ficam lentas. Segundo, se um item é inserido enquanto o usuário navega, a lista "escorrega" e um item aparece duplicado ou some.

**Cursor (chave de continuação).** `GET /pedidos?limite=10&depois_de=20`: "me dê 10 itens depois do id 20". A resposta traz o próximo cursor. O banco usa um índice para ir direto ao ponto, então o custo é o mesmo na página 1 e na página 10 mil, e inserções não bagunçam a lista. A desvantagem: não dá para pular para uma página arbitrária. É a escolha padrão para feeds e listas longas.

### Versionamento: mudar sem quebrar

Quando a API precisa mudar de forma incompatível (renomear um campo, mudar um formato), crie uma **versão**. Formas comuns: no caminho (`/v1/pedidos`, `/v2/pedidos`), em um cabeçalho, ou por parâmetro. A mais usada é no caminho, por ser visível. Mudanças compatíveis (adicionar um campo novo opcional) não exigem versão nova. Boa prática: manter a versão antiga por um prazo anunciado e avisar quem ainda a usa [1].

### Idempotência: repetir sem estragar

Uma operação é **idempotente** se executá-la várias vezes dá o mesmo resultado que executá-la uma vez. Isso importa porque redes falham: o cliente envia um pedido, a resposta se perde e ele não sabe se o servidor recebeu. Se for seguro repetir, ele repete.

Pela especificação de HTTP, `GET`, `PUT` e `DELETE` são idempotentes por definição; `POST` não é [6][7]. Exemplo: `PUT /pedidos/7` com o mesmo corpo, três vezes, deixa o pedido 7 no mesmo estado. `POST /pedidos` três vezes cria três pedidos, ou seja, cobra o cliente três vezes.

Para tornar um `POST` seguro de repetir, a técnica é a **chave de idempotência**: o cliente gera um identificador único e o envia num cabeçalho (`Idempotency-Key`). O servidor guarda a chave e o resultado: se a mesma chave chega de novo, devolve o resultado guardado em vez de executar outra vez. É assim que a Stripe permite repetir com segurança pedidos de cobrança [8]. O assunto reaparece em [Transações distribuídas](../03-senior/02-transacoes-distribuidas.md).

<!-- diagrama: apis-estilos — Quatro faixas horizontais comparando o que viaja entre "App" (esquerda) e "Servidor" (direita) para mostrar a lista de pedidos do cliente 42. Faixa 1 REST: seta "GET /clientes/42/pedidos?limite=10" e volta "JSON com todos os campos do pedido". Faixa 2 gRPC: seta "BuscarPedido(id=7) em protobuf (binário) sobre HTTP/2". Faixa 3 GraphQL: seta única "query { cliente(id:42) { nome pedidos { id total } } }" e volta "só nome, id e total", destacado em dourado. Faixa 4 WebSocket: uma linha dupla seta contínua rotulada "conexão aberta, mensagens nos dois sentidos". Abaixo, mini-gráfico de paginação por cursor: itens 1..25, página 1 (1 a 10) cursor=10, página 2 (11 a 20) cursor=20, página 3 (21 a 25) cursor=nulo em dourado. -->

## Na prática

### Sem código

**Veja uma API REST no navegador.** Abra a URL `https://api.github.com/users/octocat` numa aba. O navegador faz um `GET` e mostra o JSON. Depois abra a aba Network das ferramentas de desenvolvedor (F12), recarregue e clique na requisição: veja o método, o código de status 200 e os cabeçalhos da resposta. Se você usa um app como o Postman ou o Insomnia, tente mandar um `GET` para a mesma URL e depois para um usuário que não existe (por exemplo `/users/usuario-que-nao-existe-12345`): você vai ver um 404.

O que observar: a URL é um substantivo, o método é o verbo e o status resume o resultado. Também note, na resposta, links para outros recursos, que é o REST apontando o caminho para a próxima chamada.

**Experimento mental de idempotência.** Pense em apertar o botão do elevador quatro vezes: é idempotente, o elevador vem uma vez. Agora pense em apertar "Comprar" quatro vezes numa loja sem proteção: quatro pedidos. Você acaba de entender por que `POST` precisa de cuidado.

### Com código

O script abaixo sobe uma mini API de pedidos na própria máquina, só com a biblioteca padrão do Python, e a chama em seguida. Ele mostra a paginação por cursor (25 pedidos em páginas de 10) e a diferença entre `PUT` (idempotente) e `POST` (não idempotente). Você vai ver as três páginas e os resultados de repetir cada método três vezes.

```python
# Mini API com a biblioteca padrão: GET, paginação por cursor e idempotência (PUT x POST)
import json, threading, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs

pedidos = {i: {"id": i, "total": i * 10} for i in range(1, 26)}  # 25 pedidos
proximo_id = 26

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _json(self, status, corpo):
        b = json.dumps(corpo).encode()
        self.send_response(status); self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u = urlparse(self.path); q = parse_qs(u.query)
        if u.path == "/pedidos":
            limite = int(q.get("limite", [10])[0])
            depois_de = int(q.get("depois_de", [0])[0])        # cursor = último id visto
            itens = [p for i, p in sorted(pedidos.items()) if i > depois_de][:limite]
            prox = itens[-1]["id"] if len(itens) == limite else None
            self._json(200, {"itens": itens, "proximo_cursor": prox})
    def do_POST(self):                                          # POST: NÃO idempotente
        global proximo_id
        pedidos[proximo_id] = {"id": proximo_id, "total": 0}; proximo_id += 1
        self._json(201, pedidos[proximo_id - 1])
    def do_PUT(self):                                           # PUT: idempotente
        i = int(self.path.rsplit("/", 1)[1]); pedidos[i] = {"id": i, "total": 999}
        self._json(200, pedidos[i])

srv = HTTPServer(("127.0.0.1", 8765), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
def chamar(metodo, caminho):
    r = urllib.request.Request("http://127.0.0.1:8765" + caminho, method=metodo,
                               data=b"" if metodo != "GET" else None)
    with urllib.request.urlopen(r) as resp: return resp.status, json.loads(resp.read())

cursor, pagina = 0, 1
while cursor is not None:                                       # segue o cursor até acabar
    st, c = chamar("GET", f"/pedidos?limite=10&depois_de={cursor}")
    print(f"página {pagina}: ids {c['itens'][0]['id']}..{c['itens'][-1]['id']} -> próximo cursor {c['proximo_cursor']}")
    cursor, pagina = c["proximo_cursor"], pagina + 1

print("PUT 3x:", [chamar("PUT", "/pedidos/5")[1]["total"] for _ in range(3)], "(mesmo resultado)")
print("POST 3x:", [chamar("POST", "/pedidos")[1]["id"] for _ in range(3)], "(cria 3 pedidos)")
```

Saída:

```
página 1: ids 1..10 -> próximo cursor 10
página 2: ids 11..20 -> próximo cursor 20
página 3: ids 21..25 -> próximo cursor None
PUT 3x: [999, 999, 999] (mesmo resultado)
POST 3x: [26, 27, 28] (cria 3 pedidos)
```

Repare em dois detalhes. A última página traz só 5 itens, então o servidor devolve `None` como próximo cursor: é o sinal de fim. E o `PUT` repetido devolve sempre o mesmo, enquanto o `POST` repetido criou os pedidos 26, 27 e 28. Esta é a duplicidade que a chave de idempotência evita.

## Decisões e trade-offs

- **REST por padrão.** Para a maioria das APIs públicas e de produto, REST é a escolha segura: simples e universal. Mude quando houver uma razão concreta.
- **gRPC entre serviços.** Faz sentido quando há muitos serviços internos, alta frequência de chamadas e vontade de contratos fortes. Para uma API pública aberta ao mundo, costuma ser desvantajoso.
- **GraphQL com cuidado.** Vale quando clientes diferentes precisam de recortes diferentes dos mesmos dados. Exige limites de profundidade e de custo, e atenção ao N+1.
- **Tempo real: SSE antes de WebSocket.** Se só o servidor empurra dados, SSE é mais simples e passa melhor por proxies. WebSocket é para quando o cliente também envia com frequência.
- **Paginação.** Cursor para listas longas e que mudam; offset quando a lista é curta e o usuário precisa "pular para a página 5".
- **O que se espera de cada nível?** Júnior: usar e descrever REST, saber os métodos e códigos de status. Pleno: desenhar a API de um serviço, com paginação, versionamento e idempotência. Sênior: saber quando não usar GraphQL ou gRPC, desenhar APIs que evoluem sem quebrar clientes, e definir limites e contratos entre times.

## Erros comuns

- Usar `GET` para operações que alteram dados.
- Devolver sempre 200, mesmo em erro, com a mensagem escondida no corpo.
- URLs com verbos (`/criarPedido`) em vez de recursos.
- Lista sem paginação: funciona com 100 itens e derruba o serviço com 1 milhão.
- Mudar o nome de um campo sem versão, quebrando todos os clientes.
- Esquecer idempotência em operações de pagamento ou de criação.
- Expor o formato interno do banco na API, o que amarra os clientes à sua estrutura interna.
- Escolher GraphQL ou gRPC "porque é moderno", sem um problema que justifique.

## Resumo para fixar

- API é um contrato: difícil de mudar, por isso merece desenho cuidadoso.
- REST modela recursos com métodos HTTP; gRPC dá contratos binários tipados entre serviços; GraphQL deixa o cliente escolher os campos; WebSocket e SSE empurram dados em tempo real.
- Paginação por cursor escala melhor que por offset em listas longas.
- Versione quando mudar de forma incompatível; adicionar campos opcionais não precisa.
- `GET`, `PUT` e `DELETE` são idempotentes, `POST` não; chaves de idempotência tornam o `POST` repetível com segurança.

## Para ir além

- **Safe versus idempotent.** Um método é *seguro* se não altera nada no servidor (`GET`, `HEAD`, `OPTIONS`). Todo seguro é idempotente, mas nem todo idempotente é seguro (`PUT` e `DELETE` alteram, mas repetir não muda o resultado) [6].
- **Protocol Buffers e evolução.** Em Protobuf, cada campo tem um número; acrescentar campos novos com números novos é compatível, mas reutilizar ou renumerar quebra os clientes [2].
- **Problema N+1 e DataLoader.** Em GraphQL, agrupar as buscas de itens relacionados numa só consulta é uma técnica padrão.
- **Webhooks.** Uma forma de o servidor avisar outro sistema: em vez de ficar perguntando, você registra uma URL e ele chama você quando algo acontece.

## Como estudar

1. Leia o guia de boas práticas de desenho de API REST da Azure Architecture Center, que reúne as regras de recursos, status e versionamento [1].
2. Leia a introdução do gRPC e a do GraphQL para ver os dois contratos lado a lado [2][3].
3. Exercício: desenhe, no papel, a API de uma biblioteca (livros, empréstimos). Liste 6 endpoints REST com método, URL e status de sucesso, e diga como paginaria `GET /livros`. Resultado esperado: URLs com substantivos no plural, `POST /emprestimos` com chave de idempotência e paginação por cursor.
4. Rode o script deste tópico e troque o limite de página para 7: confira quantas páginas saem e o que acontece na última.

## Vídeos para estudar

- **"Top 6 Most Popular API Architecture Styles"**, canal ByteByteGo, cerca de 4 minutos, em inglês. Passeio rápido pelos estilos de API mais usados, bom como primeiro mapa. https://www.youtube.com/watch?v=4vLxWqE94l4
- **"What Is GraphQL? REST vs. GraphQL"**, canal ByteByteGo, cerca de 5 minutos, em inglês. Compara os dois estilos com exemplos visuais. https://www.youtube.com/watch?v=yWzKJPw_VzM
- **"REST vs GraphQL | Quando usar qual?"**, canal Augusto Galego, cerca de 14 minutos, em português. Discussão em português sobre quando escolher cada um. https://www.youtube.com/watch?v=dsarexwqcjc
- **"gRPC vs REST vs GraphQL: Comparison & Performance"**, canal Anton Putra, cerca de 5 minutos, em inglês. Comparação dos três com foco em desempenho, para quem quer ver números. https://www.youtube.com/watch?v=uH0SxYdsjv4

## Conecta com

- [O caminho de uma requisição](02-caminho-de-uma-requisicao.md): o HTTP por baixo de toda API.
- [Bancos de dados](04-bancos-de-dados.md): o que fica atrás da API e define seu modelo de dados.
- [Escalabilidade](06-escalabilidade.md): por que APIs sem estado escalam melhor.
- [Rate limiting](../02-pleno/05-rate-limiting.md): proteger a API contra abuso.
- [Transações distribuídas](../03-senior/02-transacoes-distribuidas.md): idempotência em operações que cruzam serviços.
- [Rate limits em apps de IA](../../07-producao/03-rate-limits.md): o 429 visto do lado de quem consome uma API.

## Fontes

1. "Web API design best practices", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design
2. "Introduction to gRPC", grpc.io. https://grpc.io/docs/what-is-grpc/introduction/
3. "Introduction to GraphQL", graphql.org. https://graphql.org/learn/
4. "Using server-sent events", MDN Web Docs, Mozilla. https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events
5. RFC 6455, "The WebSocket Protocol", IETF. https://www.rfc-editor.org/rfc/rfc6455
6. RFC 9110, "HTTP Semantics", seção sobre métodos, IETF. https://www.rfc-editor.org/rfc/rfc9110
7. "Idempotent", glossário da MDN Web Docs, Mozilla. https://developer.mozilla.org/en-US/docs/Glossary/Idempotent
8. "Idempotent requests", Stripe API Reference. https://docs.stripe.com/api/idempotent_requests
