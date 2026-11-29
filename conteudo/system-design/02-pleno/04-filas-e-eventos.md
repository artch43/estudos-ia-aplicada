---
titulo: "Filas, pub/sub e eventos"
etapa: 02 · Pleno
ordem: 4
resumo: "Filas e logs de eventos desacoplam quem produz trabalho de quem o executa, absorvem picos e permitem repetir o que falhou; o preço é lidar com duplicatas, ordem e mensagens que nunca dão certo."
tempo_leitura: "14 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Uma fila de mensagens é como o balcão de pedidos de uma lanchonete. O caixa anota o pedido num papel e o prende no varal; a cozinha puxa um papel de cada vez, no seu ritmo. O caixa não precisa esperar o lanche ficar pronto para atender o próximo cliente, e se chegar uma onda de 50 pedidos, o varal segura os papéis até a cozinha dar conta. Se um cozinheiro passa mal, outro pega o papel. Isso é **desacoplar**: quem pede e quem faz o trabalho passam a ser independentes no tempo, na velocidade e nas falhas. Este tópico apresenta três formas desse varal (fila, pub/sub e log), as garantias de entrega e os problemas práticos de ordem, duplicatas e mensagens que quebram o consumidor.

## Por que isso importa

Considere uma loja com 10 mil pedidos por dia. Ao finalizar uma compra, o sistema precisa cobrar o cartão, reservar estoque, enviar e-mail, emitir nota fiscal e avisar o setor de entrega. Se tudo isso acontecer **dentro** da requisição do cliente, ele espera segundos, e se o serviço de e-mail estiver fora do ar, a compra inteira falha por causa de algo que nem era essencial naquele instante.

Com uma fila, a requisição faz o essencial (cobrar e gravar o pedido) e publica a mensagem "pedido 8231 criado". Os outros passos consomem essa mensagem depois, cada um no seu tempo. O cliente recebe a resposta em 200 ms, o e-mail pode atrasar sem ninguém notar, e na Black Friday, quando chegam 50 vezes mais pedidos por segundo, a fila cresce em vez de o sistema cair. É o que a Microsoft chama de padrão de nivelamento de carga (*queue-based load leveling*) [1].

## Como funciona

### Três modelos: fila, pub/sub e log

Os termos se misturam no dia a dia. Vale separá-los.

**1. Fila ponto a ponto (queue).** Produtores colocam mensagens, **um** consumidor recebe cada mensagem, e ela some quando é processada. Vários consumidores podem ler a mesma fila para dividir o trabalho (o padrão *competing consumers*): se há 3 consumidores e 300 mensagens, cada um pega cerca de 100 [2]. Exemplos: Amazon SQS, RabbitMQ em seu uso clássico. Serve para **distribuir tarefas**: redimensionar imagens, enviar e-mails.

**2. Publicação e assinatura (pub/sub).** O produtor publica em um **tópico**, e **cada assinante** recebe sua própria cópia. É um megafone: "pedido criado" chega ao serviço de e-mail, ao de estoque e ao de análise, sem que o produtor saiba quem são. Serve para **avisar vários interessados** de que algo aconteceu. Exemplos: SNS (AWS), Google Pub/Sub, tópicos do RabbitMQ.

**3. Log de eventos.** Em vez de apagar a mensagem ao consumi-la, o sistema a **anexa a um registro ordenado e persistente**, mantido por dias ou indefinidamente. Cada consumidor guarda apenas sua **posição** (*offset*) nesse registro e lê no próprio ritmo. Como a mensagem continua lá, um novo consumidor pode começar do início, e um consumidor com bug pode voltar atrás e **reprocessar** o histórico. O Apache Kafka é o exemplo clássico [3].

<!-- diagrama: fila-pubsub-log — Três faixas horizontais, uma para cada modelo, com o mesmo produtor "Loja: pedido 8231 criado". Faixa 1 (Fila): mensagens m1..m6 num cano, três consumidores C1, C2, C3 pegando uma cada, mensagens somem ao serem consumidas. Faixa 2 (Pub/sub): um tópico com setas para três assinantes (E-mail, Estoque, Análise), todos recebendo cópia de m1. Faixa 3 (Log): uma régua com posições 0 a 9 mantidas; o consumidor A está na posição 9 e o consumidor B (destacado em dourado) está na posição 3, relendo; legenda "as mensagens não somem". -->

| Característica | Fila | Pub/sub | Log (Kafka) |
| --- | --- | --- | --- |
| Quem recebe cada mensagem | um consumidor | todos os assinantes | cada grupo de consumidores |
| Mensagem após consumida | removida | removida | continua (até expirar) |
| Reler o passado | não | não | sim |
| Uso típico | dividir tarefas | notificar vários | eventos, integração, histórico |

### Kafka em poucas linhas

O Kafka organiza o log em **tópicos**, e cada tópico em **partições** (a mesma ideia de [particionamento](02-particionamento.md)). Pontos essenciais [3][4]:

- Dentro de **uma partição**, a ordem das mensagens é preservada. Entre partições, não há garantia.
- O produtor escolhe a partição, em geral pelo hash da **chave** da mensagem. Se a chave é o `id_do_pedido`, todos os eventos do mesmo pedido caem na mesma partição, em ordem.
- Os consumidores se organizam em **grupos de consumidores**. Dentro de um grupo, cada partição é lida por **um** consumidor por vez. Com 6 partições e 3 consumidores, cada um recebe 2. Para ter mais paralelismo, você precisa de mais partições (um grupo de 10 consumidores sobre 6 partições deixa 4 ociosos).
- Grupos diferentes são independentes: o grupo "e-mail" e o grupo "análise" leem o mesmo tópico, cada um com seu offset.
- O dado fica retido por um tempo ou tamanho configurado, não até ser lido.

### RabbitMQ e SQS

O **RabbitMQ** é um *message broker* tradicional. Produtores enviam a uma **exchange**, que roteia a mensagem a **filas** segundo regras (ligações, *bindings*). Consumidores recebem as mensagens das filas e confirmam (ack), momento em que são removidas [5]. É forte em roteamento flexível e filas de tarefas.

O **Amazon SQS** é uma fila gerenciada: sem servidores para operar. Há dois tipos. A fila **standard** garante entrega *pelo menos uma vez* e ordem "melhor esforço", podendo entregar mais de uma cópia e fora de ordem. A fila **FIFO** preserva a ordem e deduplica mensagens enviadas dentro de uma janela de 5 minutos [6][7].

Regra de escolha comum: Kafka quando o valor está em **reprocessar** e em fluxos de dados de alto volume (log), RabbitMQ ou SQS para **distribuir tarefas** com roteamento ou operação simples (fila).

### Garantias de entrega

Mensagens viajam pela rede, e a rede perde e repete coisas. Um consumidor recebe a mensagem, processa, e então confirma. O que acontece se ele cair **entre** processar e confirmar? A resposta define a garantia:

1. **No máximo uma vez** (at-most-once). Confirma antes de processar. Se cair no meio, a mensagem se perde, mas nunca se repete. Serve para dados descartáveis (um ponto de métrica).
2. **Pelo menos uma vez** (at-least-once). Processa e só depois confirma. Se cair antes da confirmação, a fila entrega **de novo**. Nada se perde, mas pode haver **duplicata**. É o padrão da maioria dos sistemas.
3. **Exatamente uma vez** (exactly-once). O efeito acontece uma única vez. Atenção: sobre uma rede que falha, entregar a mensagem exatamente uma vez é, em geral, impossível. O que se oferece é **exatamente uma vez no efeito**, combinando entrega pelo menos uma vez com **deduplicação** ou **idempotência**.

**Idempotência** significa que repetir a operação dá o mesmo resultado que fazê-la uma vez. "Definir o saldo para R$ 50" é idempotente; "somar R$ 10 ao saldo" não é, pois duas execuções somariam R$ 20. A maneira prática de tornar um consumidor idempotente é registrar o **ID de cada mensagem já processada** e ignorar repetidos.

O Kafka oferece apoio próprio: produtor idempotente (evita duplicatas causadas por reenvio) e transações, que permitem gravar resultados e avançar o offset de forma atômica dentro do próprio Kafka [4][8]. Mas assim que o efeito sai do Kafka (um e-mail enviado, uma cobrança), a idempotência volta a ser responsabilidade do seu consumidor. Esse tema aprofundado fica em [transações distribuídas](../03-senior/02-transacoes-distribuidas.md).

<!-- diagrama: entrega-pelo-menos-uma-vez — Sequência vertical entre "Fila" e "Consumidor": (1) fila entrega m7 "somar R$ 10"; (2) consumidor processa, saldo vai de 0 a 10; (3) consumidor cai antes do ack (X em vermelho); (4) após o timeout de visibilidade, fila entrega m7 de novo; (5) sem idempotência, saldo vai a 20 (errado); com tabela "ids processados: m7" (destacada em dourado), o segundo m7 é ignorado e o saldo continua 10. -->

### Mensagens que falham: retries e dead-letter queue

Algumas mensagens quebram o consumidor sempre, por exemplo uma com JSON inválido. Chamada **mensagem venenosa** (poison message), ela volta à fila, é tentada de novo e falha de novo, travando o processamento e gastando recursos.

A defesa é a **dead-letter queue** (DLQ, fila de mensagens mortas): depois de um número máximo de tentativas, a mensagem é movida para uma fila separada para inspeção humana, e o fluxo principal segue. No SQS, isso se configura com uma política de redirecionamento (*redrive policy*) e o parâmetro `maxReceiveCount`, o número de vezes que uma mensagem pode ser recebida antes de ir para a DLQ [9]. O SQS também tem o **tempo de visibilidade** (*visibility timeout*): enquanto um consumidor processa a mensagem, ela fica invisível aos demais; se ele não a apagar a tempo, ela reaparece [11].

Para falhas temporárias (o banco está lento), o ideal é tentar de novo com espera crescente (backoff), assunto de [resiliência](../03-senior/04-resiliencia.md). Para falhas permanentes, DLQ. Monitore a DLQ: uma DLQ que enche em silêncio é perda de dados disfarçada.

### Ordem

Garantir ordem global entre todas as mensagens exige um único consumidor sequencial, o que mata o paralelismo. Por isso, sistemas oferecem **ordem por chave**: o Kafka, dentro de cada partição; o SQS FIFO, dentro de um **grupo de mensagens** (*message group ID*) [7]. Se você precisa que "pedido criado" venha antes de "pedido cancelado" **do mesmo pedido**, use o ID do pedido como chave. Entre pedidos diferentes, a ordem não importa, e o paralelismo é preservado.

### Backpressure e tamanho da fila

Uma fila crescendo significa que consumidores estão mais lentos que produtores. Um pouco é saudável (o pico sendo absorvido). Crescimento sem fim é um incidente: mensagens ficam velhas, a memória enche. Acompanhe a **profundidade da fila** e a **idade da mensagem mais antiga**, adicione consumidores, e se necessário limite a entrada (*backpressure*, quando o sistema pede ao produtor que desacelere). A [lei de Little](../01-junior/08-numeros-de-latencia.md) ajuda a dimensionar: se chegam 100 mensagens por segundo e cada uma leva 0,5 s para processar, você precisa de cerca de 50 processamentos simultâneos. Para o uso em aplicações de IA, veja [Filas e picos](../../07-producao/04-filas-e-picos.md).

## Na prática

### Sem código

Você usa filas todo dia sem ver. Faça um pedido em um app de delivery e observe a sequência: "pedido recebido", depois "restaurante confirmou", "saiu para entrega". Cada etapa é um evento processado por serviços diferentes, em tempos diferentes. Agora faça um pagamento por Pix ou compre um ingresso em uma venda concorrida: a tela "Você está na fila" é uma fila de espera explícita para proteger o sistema.

### Com código

A simulação abaixo mostra por que idempotência importa e como uma DLQ resolve a mensagem venenosa. Quatro mensagens entram na fila (valores 10, 20, 30 e 40). A mensagem 3 é "venenosa": o consumidor sempre falha com ela. Em 40% das vezes o consumidor processa mas "perde o ack", fazendo a fila reentregar. Há dois consumidores: um ingênuo, que soma sempre, e um idempotente, que guarda os IDs já vistos.

```python
import random
random.seed(3)

fila = [{"id": i, "valor": 10 * (i + 1)} for i in range(4)]   # 4 pedidos
saldo_ingenuo = 0
saldo_idempotente = 0
ja_processados = set()   # ids já vistos (idempotência)
tentativas = {}
DLQ = []
MAX = 3                  # máximo de tentativas antes da DLQ

def consumidor(msg, falhar_ack):
    global saldo_ingenuo, saldo_idempotente
    saldo_ingenuo += msg["valor"]                 # sempre soma, mesmo repetido
    if msg["id"] not in ja_processados:           # só soma se for a primeira vez
        saldo_idempotente += msg["valor"]
        ja_processados.add(msg["id"])
    # processou, mas pode "cair" antes de confirmar (ack): a fila reentrega
    return not falhar_ack

while fila:
    msg = fila.pop(0)
    tentativas[msg["id"]] = tentativas.get(msg["id"], 0) + 1
    if msg["id"] == 3:                            # mensagem venenosa: sempre quebra
        if tentativas[3] >= MAX:
            DLQ.append(msg); print("msg 3 foi para a DLQ"); continue
        fila.append(msg); continue                # volta para a fila e tenta de novo
    ack_perdido = random.random() < 0.4
    if not consumidor(msg, ack_perdido):
        print(f"msg {msg['id']}: ack perdido, reentregue")
        fila.append(msg)

print("soma correta          :", 10+20+30)
print("consumidor ingênuo    :", saldo_ingenuo)
print("consumidor idempotente:", saldo_idempotente)
print("DLQ:", DLQ)
```

Saída real:

```
msg 0: ack perdido, reentregue
msg 2: ack perdido, reentregue
msg 3 foi para a DLQ
soma correta          : 60
consumidor ingênuo    : 100
consumidor idempotente: 60
DLQ: [{'id': 3, 'valor': 40}]
```

As mensagens 0 e 2 foram processadas, tiveram o ack perdido e voltaram. O consumidor ingênuo somou duas vezes cada uma e chegou a 100, errado. O idempotente reconheceu os IDs repetidos e ficou nos 60 corretos. A mensagem 3 foi tentada 3 vezes e acabou na DLQ, sem travar as demais.

Com uma fila real, o equivalente em SQS usa `receive_message`, e só `delete_message` depois de processar com sucesso.

> ⚠ Precisa de conta AWS e uma fila SQS criada (e a biblioteca `boto3`). Código conferido com a documentação oficial, mas não executado.

```python
import boto3
sqs = boto3.client("sqs")
URL = "https://sqs.us-east-1.amazonaws.com/123456789012/pedidos"   # sua fila

resp = sqs.receive_message(
    QueueUrl=URL,
    MaxNumberOfMessages=10,   # lote de até 10
    WaitTimeSeconds=20,       # long polling: espera até 20 s por mensagens
)
for m in resp.get("Messages", []):
    processar(m["Body"])      # sua função; deve ser idempotente
    # só apaga depois de dar certo; se falhar, a mensagem reaparece
    sqs.delete_message(QueueUrl=URL, ReceiptHandle=m["ReceiptHandle"])
```

## Decisões e trade-offs

- **Fila, pub/sub ou log.** Tarefa a ser feita por um trabalhador: fila. Fato a ser anunciado a vários: pub/sub. Histórico que se reprocessa, ou fluxo de altíssimo volume: log.
- **Kafka ou SQS/RabbitMQ.** Kafka exige operar um cluster (ou pagar um serviço gerenciado) e pensar em partições, mas ganha vazão e reprocessamento. SQS elimina a operação e atende a maior parte das filas de tarefas.
- **Assíncrono tem custo.** O cliente não recebe o resultado final na hora; você precisa de um jeito de avisá-lo (polling, webhook, notificação) e de acompanhar o estado. Se o usuário precisa da resposta agora, uma chamada síncrona é mais simples.
- **Tamanho do lote e do paralelismo.** Lotes maiores aumentam a vazão e a latência por mensagem; mais consumidores aumentam a pressão sobre o banco do qual dependem.
- **O que se espera de cada nível.** Júnior: saber o que é uma fila e por que desacoplar. Pleno: distinguir fila, pub/sub e log, explicar at-least-once com idempotência, DLQ e ordem por chave. Sênior: desenhar o fluxo completo com outbox, reprocessamento seguro e evolução de esquema de mensagens, e saber quando uma chamada síncrona basta.

## Erros comuns

- Consumidor não idempotente com entrega pelo menos uma vez, gerando cobranças ou e-mails duplicados.
- Apagar (ack) a mensagem antes de processar, perdendo trabalho em uma queda.
- Sem DLQ, uma mensagem venenosa trava a fila ou fica em ciclo eterno.
- Pedir ordem global e acabar com um consumidor só.
- Gravar no banco e publicar a mensagem como duas ações separadas: se a segunda falhar, o banco e o resto do mundo divergem (a solução é o padrão *outbox*, veja [transações distribuídas](../03-senior/02-transacoes-distribuidas.md)).
- Não monitorar profundidade da fila e idade da mensagem mais antiga.

## Resumo para fixar

- Filas desacoplam produtor e consumidor no tempo, na velocidade e nas falhas, e absorvem picos.
- Fila distribui tarefas, pub/sub avisa vários interessados, e log guarda eventos ordenados que se podem reler.
- Na prática, a entrega é pelo menos uma vez; o efeito exatamente uma vez vem de idempotência.
- DLQ isola mensagens que nunca funcionam; ordem existe por chave ou partição, não global.
- O custo do assíncrono é complexidade: duplicatas, estado intermediário e monitoramento.

## Para ir além

- **Consumer groups e rebalanceamento no Kafka.** Quando um consumidor entra ou sai de um grupo, as partições são redistribuídas, e durante esse intervalo o processamento pode pausar [4].
- **Retenção e compactação.** O Kafka pode manter só a última mensagem de cada chave (*log compaction*), transformando o log em um "estado atual" reconstruível [3].
- **Entrega transacional no Kafka.** Produtor idempotente mais transações permitem semântica de exatamente uma vez em fluxos que leem e escrevem no próprio Kafka [8].
- **Event sourcing e CQRS.** Tratar o log de eventos como fonte da verdade em vez do estado atual, tema do nível sênior: [Event sourcing e CQRS](../03-senior/03-event-sourcing-e-cqrs.md).

## Como estudar

1. Leia a introdução do Kafka e a seção sobre semântica de entrega na documentação oficial [3].
2. Leia o padrão *Competing Consumers* no Azure Architecture Center [2] e a página sobre filas standard do SQS [6].
3. Exercício: rode o código desta página e mude `MAX` para 5 e a probabilidade de ack perdido para 0,7. Resultado esperado: o ingênuo passa bem de 100, o idempotente continua em 60, e a DLQ ainda recebe a mensagem 3.

## Vídeos para estudar

- **"Apache Kafka Fundamentals You Should Know"**, canal ByteByteGo, em inglês. Visão geral dos conceitos do Kafka, boa para quem está começando. https://www.youtube.com/watch?v=-RDyEFvnTXI
- **"RabbitMQ ou Kafka: qual a diferença entre fila e log"**, canal Leo Andrade | Programação e IA, em português. Compara fila e log, o ponto central deste tópico. https://www.youtube.com/watch?v=ZldCIGUpSvo
- **"Kafka Tutorial for Beginners | Everything you need to get started"**, canal TechWorld with Nana, em inglês. Tutorial introdutório para quem quer entender o Kafka do zero. https://www.youtube.com/watch?v=QkdkLdMBuL0

## Conecta com

- [Escalabilidade](../01-junior/06-escalabilidade.md): filas são uma das formas de absorver carga sem escalar tudo ao mesmo tempo.
- [Particionamento](02-particionamento.md): as partições do Kafka seguem a mesma lógica de chave e hash.
- [Replicação](01-replicacao.md): as partições do Kafka também são replicadas.
- [Rate limiting](05-rate-limiting.md): a outra defesa contra picos, na entrada em vez de no meio.
- [Monólito e microsserviços](07-monolito-e-microsservicos.md): comunicação síncrona versus assíncrona entre serviços.
- [Transações distribuídas](../03-senior/02-transacoes-distribuidas.md): outbox, sagas e idempotência em profundidade.
- [Filas e picos em apps de IA](../../07-producao/04-filas-e-picos.md): o mesmo problema com chamadas lentas a modelos.

## Fontes

1. "Queue-Based Load Leveling pattern", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling
2. "Competing Consumers pattern", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/competing-consumers
3. Documentação do Apache Kafka (introdução, tópicos, partições, semântica de entrega). https://kafka.apache.org/documentation/
4. Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 11, "Stream Processing" (O'Reilly, 2017). https://dataintensive.net/
5. Documentação do RabbitMQ (exchanges, filas, confirmações). https://www.rabbitmq.com/docs
6. "Amazon SQS standard queues", Amazon SQS Developer Guide. https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues.html
7. "Exactly-once processing in Amazon SQS" (FIFO), Amazon SQS Developer Guide. https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-exactly-once-processing.html
8. Neha Narkhede, "Exactly-once Semantics are Possible: Here's How Apache Kafka Does it", Confluent. https://www.confluent.io/blog/exactly-once-semantics-are-possible-heres-how-apache-kafka-does-it/
9. "Using dead-letter queues in Amazon SQS", Amazon SQS Developer Guide. https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html
10. "Asynchronism" e "Message queues", System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
11. "Amazon SQS visibility timeout", Amazon SQS Developer Guide. https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html
