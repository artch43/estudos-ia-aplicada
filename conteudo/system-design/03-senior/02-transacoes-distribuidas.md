---
titulo: "Transações distribuídas, sagas e idempotência"
etapa: 03 · Sênior
ordem: 2
resumo: "Quando uma operação toca vários serviços e bancos, o commit em duas fases trava fácil; na prática se usa saga com compensações, outbox e idempotência para chegar a um efeito de exactly-once."
tempo_leitura: "14 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Uma transação distribuída é uma operação que precisa mudar dados em mais de um lugar e dar certo em todos ou em nenhum. Imagine reservar uma viagem: passagem, hotel e carro, cada um numa empresa diferente. Você não quer o hotel confirmado sem a passagem. Existem duas famílias de solução. Na primeira, um coordenador pergunta a todos "podem confirmar?" e só então manda confirmar (commit em duas fases). Na segunda, cada empresa confirma na hora e, se algo falhar depois, você cancela o que já foi feito (saga). A segunda é a que quase todo sistema moderno usa, e vem acompanhada de dois truques essenciais: o outbox e a idempotência.

## Por que isso importa

No tópico de [transações e isolamento](../02-pleno/06-transacoes-e-isolamento.md) você viu o ACID dentro de **um** banco: tudo ou nada. Ao dividir um sistema em [microsserviços](../02-pleno/07-monolito-e-microsservicos.md), cada serviço passa a ter seu banco, e o pedido de uma loja atravessa Pedidos, Estoque, Pagamento e Envio. Não existe um `BEGIN ... COMMIT` que cubra os quatro. O padrão "um banco por serviço" tira essa ferramenta de você [1].

O custo de errar é concreto. Numa loja com 10 mil pedidos por dia, se 0,1% deles ficar numa situação inconsistente (cobrou e não reservou estoque), são 10 clientes por dia com dinheiro retido e um time de suporte atrás de cada caso. Este tópico mostra como reduzir isso a quase zero sem prender o sistema.

## Como funciona

### Commit em duas fases (2PC)

O **two-phase commit** coloca um **coordenador** acima dos participantes (os bancos ou serviços):

1. **Fase 1, preparar (prepare):** o coordenador pergunta a cada participante "você consegue confirmar?". Cada um trava os dados envolvidos, grava tudo em disco de forma que sobreviva a uma queda e responde "sim" ou "não". Um "sim" é uma promessa: depois dele, o participante não pode mais desistir sozinho.
2. **Fase 2, confirmar ou abortar:** se todos disseram "sim", o coordenador grava a decisão e manda **commit**. Se qualquer um disse "não", manda **abort**.

Funciona, e existe pronto em vários bancos (o PostgreSQL tem `PREPARE TRANSACTION` para isso [6]). O problema está no meio. Se o coordenador cai depois de os participantes dizerem "sim" e antes de mandar a decisão, eles ficam **em dúvida** (in-doubt): prometeram, estão com os dados travados, e não podem decidir sozinhos, porque o coordenador pode ter decidido qualquer coisa. Ficam bloqueados até ele voltar. Outros problemas:

- **Bloqueio por toda a duração:** os locks ficam presos durante as duas idas e voltas da rede. Em carga alta, isso derruba o throughput.
- **Disponibilidade multiplicada:** a operação só funciona se todos estiverem no ar. Com 4 serviços de 99,9% cada, a disponibilidade combinada cai para cerca de 99,6% (0,999 elevado a 4).
- **Acoplamento:** todos precisam falar o mesmo protocolo. APIs REST de terceiros e filas não participam do 2PC.

O 2PC ainda faz sentido dentro de um sistema só de um fornecedor (por exemplo, um banco distribuído que o implementa por baixo, com o coordenador replicado por [consenso](01-consenso.md)). Entre serviços independentes, o padrão é evitar.

### Saga: transações locais encadeadas

Uma **saga** quebra a operação em uma sequência de **transações locais**, cada uma confirmada de imediato no banco do seu serviço. Se um passo falha, a saga executa **transações compensatórias** que desfazem, em ordem inversa, o que já foi feito [1][2].

Exemplo, pedido de 40 reais:

1. Estoque: reserva 1 camiseta. (compensação: liberar a camiseta)
2. Pagamento: cobra 40. (compensação: estornar 40)
3. Envio: agenda a entrega. (sem compensação necessária se for o último passo)

Se o passo 3 falha, a saga executa o estorno e a liberação. Compensar não é voltar no tempo: é uma **nova operação** que desfaz o efeito de negócio. Você não "apaga" a cobrança, você faz um estorno, que aparece no extrato. Alguns passos nem têm desfazer perfeito (um e-mail enviado não volta), então pense nas compensações desde o desenho e deixe passos irreversíveis para o fim.

<!-- diagrama: saga-pedido — quatro caixas em linha (Estoque, Pagamento, Envio) com setas para a direita rotuladas T1, T2, T3. Em cima, o caminho feliz, tudo verde. Embaixo, o caminho de falha: Envio aparece em dourado com "falhou", e setas voltando para a esquerda, em dourado, rotuladas C2 "estornar 40" e C1 "liberar camiseta". -->

Há duas formas de coordenar a saga:

| | Coreografia | Orquestração |
| --- | --- | --- |
| Quem decide o próximo passo | Cada serviço reage a eventos dos outros | Um orquestrador central manda cada passo |
| Vantagem | Sem ponto central, serviços desacoplados | Fluxo visível num lugar só, fácil de depurar |
| Desvantagem | O fluxo fica espalhado, difícil de enxergar e de mudar | O orquestrador é um componente a mais para manter |
| Quando usar | Sagas curtas, 2 ou 3 passos | Fluxos longos, com ramificações e compensações |

A regra de bolso: comece com coreografia se o fluxo é pequeno; passe para orquestração quando você já não consegue desenhar o fluxo de cabeça [2].

### A saga não é isolada

Esta é a pegadinha que mais custa. Num ACID, ninguém vê os dados no meio da transação. Na saga, cada passo é confirmado, então outros processos **enxergam estados intermediários**. Durante os segundos entre a cobrança e a falha do envio, o cliente já viu o saldo cair, e o estoque já mostra a camiseta como reservada. Isso é a perda do "I" do ACID.

As defesas são de aplicação, não de banco: estados explícitos como `PENDENTE` e `CONFIRMADO` (outros fluxos tratam `PENDENTE` com cuidado), "travas semânticas" (marcar o registro como "em saga" e recusar novas alterações) e ordenar os passos para colocar os reversíveis antes dos irreversíveis [1].

### O problema da escrita dupla e o outbox

Um passo da saga costuma fazer duas coisas: atualizar o banco **e** publicar um evento numa fila ("PedidoCriado"). Banco e fila são dois sistemas, e não há transação entre eles. Isso é a **escrita dupla** (dual write):

- Grava no banco e cai antes de publicar: o pedido existe, ninguém ficou sabendo.
- Publica e cai antes de gravar: o mundo reage a um pedido que não existe.

A solução é o **transactional outbox** (caixa de saída transacional) [3]:

1. Na **mesma transação local** que grava o pedido, o serviço grava o evento numa tabela `outbox` do mesmo banco. Ou os dois existem, ou nenhum.
2. Um processo separado, o **relay**, lê as linhas não enviadas do outbox e as publica na fila. Pode ser por polling (consulta periódica) ou por CDC (change data capture, que lê o log do próprio banco).
3. Depois de publicar, marca a linha como enviada.

Se o relay cair entre publicar e marcar, ele republica ao voltar. Ou seja, o outbox dá **entrega at-least-once**: nunca perde, mas pode duplicar. E aí entra a segunda peça.

<!-- diagrama: outbox-relay — à esquerda, o serviço de Pedidos com um banco contendo duas tabelas, "pedidos" e "outbox", dentro de uma moldura dourada rotulada "uma transação local". No meio, uma caixa "Relay" lendo o outbox (seta "lê não enviados"). À direita, uma fila de mensagens e o serviço de Faturamento, com uma tabela "processados" que descarta a mensagem 1 duplicada. -->

### Idempotência: a outra metade

Uma operação **idempotente** produz o mesmo efeito se for executada uma ou várias vezes. Como a rede perde respostas, o cliente não sabe se a primeira tentativa funcionou e tenta de novo (veja [resiliência](04-resiliencia.md)). Sem idempotência, o retry cobra duas vezes.

Dois lugares onde ela aparece:

- **Idempotency key na API.** O cliente gera um identificador único para a operação (por exemplo, um UUID) e o envia num cabeçalho. O servidor guarda o resultado associado à chave; se a mesma chave chegar de novo, devolve o resultado guardado em vez de executar outra vez. A Stripe é a referência: aceita chaves de até 255 caracteres e sugere UUID v4 ou outra string aleatória com entropia suficiente [4][5].
- **Consumidor idempotente.** Quem lê mensagens guarda os IDs já processados (uma tabela "caixa de entrada", ou inbox) e ignora duplicatas. Esse registro deve ser gravado na mesma transação do efeito [7].

### Exactly-once, na prática

"Entregar exatamente uma vez" não existe como propriedade da rede: ou você aceita perder mensagens (at-most-once) ou aceita duplicá-las (at-least-once). O que existe é o **efeito** exactly-once, obtido assim:

> entrega at-least-once + processamento idempotente = efeito exactly-once

É isso que as ofertas de "exactly-once" de sistemas como o Kafka fazem por baixo dos panos, dentro do seu perímetro: chaves de produtor e transações. Fora desse perímetro (chamar uma API de terceiros, mandar e-mail), a responsabilidade é sua, com chave de idempotência.

## Na prática

### Sem código

Procure no seu dia a dia uma operação que quase foi duplicada. Abra um app de pedido de comida ou de pagamento e toque duas vezes rápido no botão "pagar" com o Wi-Fi ruim (ou ative o modo avião logo depois do toque e volte). Observe: um bom app mostra uma só cobrança, porque usa chave de idempotência ou desabilita o botão. Depois, confira o extrato. Estornos aparecem como linhas novas, não como apagamento: é uma compensação.

Outro exercício, no papel: desenhe a saga de uma reserva de viagem (passagem, hotel, carro) e escreva ao lado de cada passo qual é a compensação. Marque os passos sem compensação perfeita.

### Com código

A simulação a seguir implementa uma saga orquestrada com compensação, com uma chave de idempotência no pagamento. Você verá o pedido P1 completar, o P2 falhar no envio e desfazer tudo, e um retry que não cobra de novo.

```python
estoque = {"camiseta": 5}
saldo_cliente = 100
pagamentos_vistos = {}   # idempotency key -> resultado

def reservar_estoque(item):
    if estoque[item] <= 0: raise Exception("sem estoque")
    estoque[item] -= 1; print("  [estoque] reservado", item)
def liberar_estoque(item):
    estoque[item] += 1; print("  [estoque] COMPENSA: liberado", item)

def cobrar(chave, valor):
    global saldo_cliente
    if chave in pagamentos_vistos:       # repetição: devolve o mesmo resultado
        print(f"  [pagamento] chave {chave} ja vista, nada cobrado de novo")
        return pagamentos_vistos[chave]
    if saldo_cliente < valor: raise Exception("saldo insuficiente")
    saldo_cliente -= valor; pagamentos_vistos[chave] = "ok"
    print(f"  [pagamento] cobrado {valor}, saldo {saldo_cliente}")
    return "ok"
def estornar(valor):
    global saldo_cliente
    saldo_cliente += valor; print(f"  [pagamento] COMPENSA: estornado {valor}, saldo {saldo_cliente}")

def saga(pedido, valor, falha_envio=False):
    print(f"Pedido {pedido}")
    feitos = []   # pilha de compensações
    try:
        reservar_estoque("camiseta"); feitos.append(lambda: liberar_estoque("camiseta"))
        cobrar(pedido, valor);        feitos.append(lambda: estornar(valor))
        if falha_envio: raise Exception("transportadora fora do ar")
        print("  [envio] agendado. SAGA CONCLUIDA")
    except Exception as e:
        print("  FALHA:", e)
        for desfazer in reversed(feitos): desfazer()

saga("P1", 40)
saga("P2", 40, falha_envio=True)
print("\nRetry do mesmo pedido P1 (mesma chave):")
cobrar("P1", 40)
print("estoque:", estoque, "saldo:", saldo_cliente)
```

Saída:

```
Pedido P1
  [estoque] reservado camiseta
  [pagamento] cobrado 40, saldo 60
  [envio] agendado. SAGA CONCLUIDA
Pedido P2
  [estoque] reservado camiseta
  [pagamento] cobrado 40, saldo 20
  FALHA: transportadora fora do ar
  [pagamento] COMPENSA: estornado 40, saldo 60
  [estoque] COMPENSA: liberado camiseta

Retry do mesmo pedido P1 (mesma chave):
  [pagamento] chave P1 ja vista, nada cobrado de novo
estoque: {'camiseta': 4} saldo: 60
```

Repare que o estado final está correto: só o P1 consumiu estoque (5 viram 4) e dinheiro (100 viram 60). Entre a cobrança e o estorno do P2, o saldo mostrou 20: é o estado intermediário visível da saga.

Agora o outbox com um consumidor idempotente, usando SQLite (que já vem com o Python). O relay "cai" depois de publicar e, ao reiniciar, republica a mesma mensagem.

```python
import sqlite3, json
db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE pedidos(id TEXT PRIMARY KEY, total INT);
CREATE TABLE outbox(id INTEGER PRIMARY KEY AUTOINCREMENT, evento TEXT, enviado INT DEFAULT 0);
CREATE TABLE processados(msg_id INT PRIMARY KEY);   -- caixa de entrada do consumidor
""")

def criar_pedido(pid, total):
    with db:  # UMA transação local: pedido e evento nascem juntos ou nenhum nasce
        db.execute("INSERT INTO pedidos VALUES (?,?)", (pid, total))
        db.execute("INSERT INTO outbox(evento) VALUES (?)",
                   (json.dumps({"tipo": "PedidoCriado", "id": pid, "total": total}),))

faturados = []
def consumidor(msg_id, evento):
    """Idempotente: se já viu esta mensagem, ignora."""
    try:
        with db:
            db.execute("INSERT INTO processados VALUES (?)", (msg_id,))
        faturados.append(evento); print(f"  consumidor: msg {msg_id} processada")
    except sqlite3.IntegrityError:
        print(f"  consumidor: msg {msg_id} duplicada, ignorada")

def relay(falha_apos_publicar=False):
    """Lê o outbox e publica. Se cair antes de marcar 'enviado', republica."""
    for id_, ev in db.execute("SELECT id, evento FROM outbox WHERE enviado=0").fetchall():
        print(f"  relay: publicando msg {id_}")
        consumidor(id_, json.loads(ev))
        if falha_apos_publicar:
            print("  relay: CAIU antes de marcar como enviado"); return
        with db: db.execute("UPDATE outbox SET enviado=1 WHERE id=?", (id_,))

criar_pedido("P1", 40)
print("Rodada 1 (relay cai no meio):"); relay(falha_apos_publicar=True)
print("Rodada 2 (relay reinicia):");    relay()
print("Faturas geradas:", len(faturados))
```

Saída:

```
Rodada 1 (relay cai no meio):
  relay: publicando msg 1
  consumidor: msg 1 processada
  relay: CAIU antes de marcar como enviado
Rodada 2 (relay reinicia):
  relay: publicando msg 1
  consumidor: msg 1 duplicada, ignorada
Faturas geradas: 1
```

A mensagem foi entregue duas vezes (at-least-once), mas a fatura foi gerada uma só vez (efeito exactly-once).

## Decisões e trade-offs

- **Júnior:** saber que um banco por serviço quebra o ACID. **Pleno:** saber o que é uma saga. **Sênior:** decidir quando aceitar inconsistência temporária e quando juntar os dados num serviço só.
- **A melhor transação distribuída é a que você não precisa.** Se dois serviços sempre mudam juntos, talvez sejam um serviço. Ajustar as fronteiras evita a saga inteira.
- **Consistência eventual precisa de aceitação do negócio.** Pergunte: é aceitável o cliente ver "processando" por 3 segundos? Se sim, saga. Se a regra exige verdade imediata (saldo bancário entre contas do mesmo banco), mantenha os dados no mesmo banco.
- **Orquestrador próprio ou engine de workflow?** Para fluxos longos, motores de workflow duráveis (Temporal, AWS Step Functions e similares) guardam o estado da saga e fazem os retries por você. Para três passos, uma tabela de estado e um worker bastam.
- **Compensação também pode falhar.** O estorno precisa ser idempotente e repetido até dar certo; ao esgotar as tentativas, a saga cai numa fila de intervenção humana.
- **Outbox por polling ou CDC?** Polling é simples; CDC tem menos latência e menos carga no banco, ao custo de operar mais uma peça.

## Erros comuns

- Gravar no banco e publicar na fila em duas chamadas separadas, sem outbox.
- Gerar a chave de idempotência no servidor a cada tentativa, em vez de pelo cliente uma vez só por operação.
- Esquecer de tratar a mesma chave com payload diferente: deve dar erro, não devolver o resultado antigo.
- Compensações que dependem de dados que já mudaram (estornar o valor atual do carrinho, e não o valor cobrado).
- Esquecer o timeout do passo: sem ele, uma saga fica "pendente" para sempre.
- Guardar as chaves de idempotência para sempre, sem política de expiração (a Stripe, por exemplo, remove chaves antigas [5]).

## Resumo para fixar

- Um banco por serviço significa que não há transação ACID cobrindo vários serviços.
- 2PC dá atomicidade, mas bloqueia se o coordenador cai e reduz a disponibilidade; evite entre serviços independentes.
- Saga = transações locais + compensações; coreografia espalha a lógica, orquestração a centraliza.
- A saga não tem isolamento: o mundo vê estados intermediários, então modele-os.
- Outbox resolve a escrita dupla; idempotência resolve as duplicatas que o retry cria.
- Exactly-once é um efeito: at-least-once mais idempotência.

## Para ir além

- **Padrões de estado da saga.** O catálogo de microservices.io descreve contramedidas contra anomalias de isolamento: travas semânticas, vistas comutativas, "reler o valor" e ordenação pivô [1].
- **Pivot transaction.** Em uma saga, o passo após o qual não se desfaz mais (ponto sem retorno). Os passos antes dele são compensáveis; os depois são retentáveis até dar certo.
- **TCC (Try-Confirm-Cancel).** Variante em que cada serviço oferece "reservar", "confirmar" e "cancelar", com a reserva expirando sozinha.
- **Percolator e Spanner.** Bancos que oferecem transações entre partições usando 2PC sobre grupos de consenso, o que mitiga o problema do coordenador que cai.
- **Idempotent Receiver.** Padrão do livro "Patterns of Distributed Systems" (Unmesh Joshi) que formaliza o descarte de duplicatas pelo receptor.

## Como estudar

1. Leia a página da saga no microservices.io e, depois, a do Azure Architecture Center, comparando as duas.
2. Rode os dois códigos acima e altere: faça o estoque esgotar no passo 1 e veja que nenhuma compensação é necessária.
3. Exercício: no código do outbox, faça o consumidor falhar na primeira vez. O que acontece com a mensagem? Esperado: o relay não a marca como enviada, e ela é republicada.
4. Leia o artigo de idempotência da Stripe e liste o que uma chave precisa garantir.

## Vídeos para estudar

- **"Distributed Transactions Explained: 2 Phase Commit vs Saga Pattern"**, canal Hello Interview, cerca de 15 minutos, em inglês. Compara 2PC e saga com exemplos de entrevista de system design. https://www.youtube.com/watch?v=DOFflggE_0Q
- **"Padrão SAGA | Orquestrando diferentes microsserviços"**, canal Augusto Galego, cerca de 20 minutos, em português. Explica o padrão saga no contexto de microsserviços; serve para quem quer ver o assunto em português. https://www.youtube.com/watch?v=Q5qZVWTQQOE

## Conecta com

- [Transações e isolamento](../02-pleno/06-transacoes-e-isolamento.md): o ACID local, de onde partimos.
- [Monólito e microsserviços](../02-pleno/07-monolito-e-microsservicos.md): a decisão que cria o problema.
- [Filas e eventos](../02-pleno/04-filas-e-eventos.md): at-least-once, DLQ e o transporte do outbox.
- [Consenso](01-consenso.md): como bancos distribuídos tornam o coordenador confiável.
- [Event sourcing e CQRS](03-event-sourcing-e-cqrs.md): outra forma de tratar eventos como fonte da verdade.
- [Resiliência](04-resiliencia.md): retries, a origem das duplicatas.
- [Retries e fallbacks em apps de IA](../../07-producao/02-retries-e-fallbacks.md): o mesmo cuidado com retries em chamadas de modelo.

## Fontes

1. Chris Richardson, "Pattern: Saga", microservices.io. https://microservices.io/patterns/data/saga.html
2. "Saga distributed transactions pattern", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/saga
3. Chris Richardson, "Pattern: Transactional outbox", microservices.io. https://microservices.io/patterns/data/transactional-outbox.html
4. "Designing robust and predictable APIs with idempotency", Stripe. https://stripe.com/blog/idempotency
5. "Idempotent requests", Stripe API Reference. https://docs.stripe.com/api/idempotent_requests
6. "Two-Phase Transactions", documentação do PostgreSQL. https://www.postgresql.org/docs/current/two-phase.html
7. Chris Richardson, "Pattern: Idempotent Consumer", microservices.io. https://microservices.io/patterns/communication-style/idempotent-consumer.html
8. "Compensating Transaction pattern", Azure Architecture Center. https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction
9. Martin Kleppmann, "Designing Data-Intensive Applications", capítulos 7 e 9. https://dataintensive.net/
