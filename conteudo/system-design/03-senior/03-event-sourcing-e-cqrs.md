---
titulo: "Event sourcing e CQRS"
etapa: 03 · Sênior
ordem: 3
resumo: "Event sourcing guarda cada mudança como um fato imutável em vez do estado atual; CQRS separa o modelo que escreve do que lê. Juntos dão histórico e leituras rápidas, ao custo de complexidade."
tempo_leitura: "13 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Seu extrato bancário não guarda só o saldo de hoje: guarda cada depósito e cada saque, em ordem. O saldo é a conta que você faz somando essas linhas. **Event sourcing** é exatamente isso aplicado ao sistema inteiro: em vez de guardar o estado atual e sobrescrevê-lo, você guarda a lista de **eventos** (fatos que aconteceram, como "Depositado 100") e calcula o estado a partir deles. **CQRS** (Command Query Responsibility Segregation, "separação de responsabilidade entre comandos e consultas") é uma ideia vizinha: usar um modelo para **escrever** e outro, otimizado, para **ler**. Podem ser usados separados, mas combinam bem.

## Por que isso importa

Num banco tradicional (CRUD: criar, ler, atualizar, apagar), um `UPDATE saldo = 70` apaga o passado. Você não sabe como chegou a 70, nem quando, nem por quê. Para auditoria, depuração ("por que este pedido ficou assim?") e para reconstruir relatórios novos sobre dados antigos, isso é um problema.

Há um segundo problema, de escala. Uma loja com 10 mil pedidos por dia recebe talvez 1 milhão de consultas ("meus pedidos", "status", "dashboard"). Leituras são 100 vezes mais frequentes que escritas, mas o mesmo modelo de dados e o mesmo banco servem aos dois. O modelo bom para validar e gravar (normalizado, com regras) raramente é o bom para exibir (junções, agregações prontas). CQRS e event sourcing atacam esses dois problemas, o do passado perdido e o do modelo único.

Aviso desde já: são padrões poderosos e caros. A literatura (Fowler, Microsoft) insiste que só devem ser usados onde o domínio justifica [2][3][4].

## Como funciona

### Event sourcing, passo a passo

1. **Comando vira evento.** Um comando é um pedido de mudança ("Sacar 30"). O sistema valida (há saldo?) e, se aceita, grava um evento no passado: "Sacado 30". Eventos têm nomes no passado porque já aconteceram.
2. **O evento é imutável.** Eventos só são acrescentados (append-only), nunca editados nem apagados. Corrigir um erro é gravar outro evento ("SaqueEstornado 30"), como um lançamento contábil de correção.
3. **O estado é derivado.** Para saber o saldo, leia os eventos do início e aplique cada um em ordem (a operação de "dobrar" a lista de eventos num estado).
4. **O conjunto de eventos de uma entidade** (uma conta, um pedido) é seu **stream**. A entidade que valida os comandos se chama **agregado** (aggregate), e cada agregado tem seu próprio stream.

Veja o exemplo em Python: uma conta com cinco eventos.

```python
eventos = []
def registrar(tipo, **dados): eventos.append({"seq": len(eventos)+1, "tipo": tipo, **dados})

registrar("ContaAberta", dono="Ana")
registrar("Depositado", valor=100)
registrar("Sacado", valor=30)
registrar("Depositado", valor=50)
registrar("Sacado", valor=20)

def saldo_ate(n):
    s = 0
    for e in eventos[:n]:
        if e["tipo"] == "Depositado": s += e["valor"]
        elif e["tipo"] == "Sacado": s -= e["valor"]
    return s

print("Log de eventos (so se acrescenta, nunca se edita):")
for e in eventos: print(" ", e)
print("Saldo atual:", saldo_ate(len(eventos)))
print("Saldo depois do evento 3 (viagem no tempo):", saldo_ate(3))

# Projeção CQRS: modelo de leitura "totais por tipo", atualizado por evento
leitura = {"depositos": 0, "saques": 0}
for e in eventos:
    if e["tipo"] == "Depositado": leitura["depositos"] += e["valor"]
    if e["tipo"] == "Sacado": leitura["saques"] += e["valor"]
print("Modelo de leitura (projecao):", leitura)
```

Saída:

```
Log de eventos (so se acrescenta, nunca se edita):
  {'seq': 1, 'tipo': 'ContaAberta', 'dono': 'Ana'}
  {'seq': 2, 'tipo': 'Depositado', 'valor': 100}
  {'seq': 3, 'tipo': 'Sacado', 'valor': 30}
  {'seq': 4, 'tipo': 'Depositado', 'valor': 50}
  {'seq': 5, 'tipo': 'Sacado', 'valor': 20}
Saldo atual: 100
Saldo depois do evento 3 (viagem no tempo): 70
Modelo de leitura (projecao): {'depositos': 150, 'saques': 50}
```

Duas coisas para notar. A viagem no tempo (`saldo_ate(3)` devolve 70) sai de graça: basta parar de ler mais cedo. E o saldo atual (100) é só uma função dos eventos; se você perder o saldo e guardar os eventos, recupera tudo. O contrário não vale.

<!-- diagrama: event-sourcing-conta — uma fita horizontal com cinco quadrados numerados 1 a 5 ("ContaAberta Ana", "Depositado 100", "Sacado 30", "Depositado 50", "Sacado 20"), em ordem, com a rotulação "só acrescenta". Uma seta sai da fita para uma caixa "Estado: saldo = 100" e uma segunda seta, em dourado, sai do quadrado 3 para "Saldo no evento 3 = 70". -->

### Snapshots: para não reler a vida inteira

Uma conta com 10 mil eventos não deve ser relida a cada comando. O **snapshot** (foto) guarda o estado calculado até o evento N; ao carregar, o sistema lê o snapshot e só os eventos depois dele. Um padrão comum é tirar um snapshot a cada algumas centenas de eventos. O snapshot é uma otimização descartável: se for apagado, o sistema recalcula a partir dos eventos.

### Concorrência otimista

Dois comandos simultâneos sobre a mesma conta podem estragar o saldo (ambos leem 100, ambos sacam 80). Event sourcing resolve com **versão esperada**: ao gravar, o comando diz "estou escrevendo o evento 6 do stream da conta Ana". Se outro processo já gravou o 6, a gravação é rejeitada e o comando é refeito com o estado novo. É o controle de concorrência otimista, aplicado ao log.

### CQRS, passo a passo

CQRS divide o sistema em dois lados [1][3]:

- **Lado do comando (write model):** recebe pedidos de mudança, valida regras e grava. Otimizado para consistência.
- **Lado da consulta (read model):** responde a leituras. Otimizado para a forma como a tela precisa dos dados, com tabelas já desnormalizadas, um índice de busca ou um cache.

Sem event sourcing, CQRS pode ser simples: duas visões do mesmo banco, ou um banco de escrita e um de leitura. Com event sourcing, o fluxo típico é:

1. O comando grava eventos no **event store** (o banco de eventos).
2. Um processo, o **projetor**, lê os eventos novos e atualiza os modelos de leitura, as **projeções**. Pode haver várias: uma tabela "pedidos do cliente", um índice de busca, um painel de vendas.
3. As consultas leem só as projeções.

Exemplo numérico: os eventos acima alimentam uma projeção `{depositos: 150, saques: 50}`, que responde ao painel em tempo constante, sem varrer o log.

<!-- diagrama: cqrs-fluxo — à esquerda, "Comando: Sacar 30" entrando em "Lado de escrita (valida)", que grava num "Event store" (cilindro dourado, a fonte da verdade). Do event store sai uma seta pontilhada rotulada "eventos, com atraso" para um "Projetor", que alimenta três caixas de leitura: "Tabela pedidos do cliente", "Índice de busca", "Painel de vendas". À direita, "Consulta" lê só dessas caixas. -->

### O preço: consistência eventual

O projetor roda **depois** da gravação, então a projeção fica alguns milissegundos ou segundos atrasada. Um usuário que acabou de sacar atualiza a tela e vê o saldo antigo. É a mesma situação de ler numa réplica atrasada, que você viu em [replicação](../02-pleno/01-replicacao.md) (read-your-writes). Saídas: mostrar o resultado do comando direto na resposta (sem reler), esperar a projeção alcançar a versão do evento gravado, ou ler do lado de escrita nas telas críticas.

### Outros desafios reais

- **Evolução de esquema.** Eventos guardados há três anos precisam ser lidos pelo código de hoje. Se você mudar o formato, converte eventos antigos na leitura (upcasting) ou os versiona.
- **Reconstruir projeções.** Uma vantagem: nova projeção? Reproduza todos os eventos desde o início (replay) e ela se preenche. O custo: replay de 100 milhões de eventos leva tempo e precisa ser planejado.
- **Dados pessoais e apagamento.** Eventos imutáveis conflitam com pedidos de exclusão (LGPD). Técnicas: guardar dados pessoais fora do evento, com referência, ou criptografar e destruir a chave ("crypto-shredding").
- **Duplicidade.** Projetores leem pelo menos uma vez; devem ser idempotentes, como no tópico de [transações distribuídas](02-transacoes-distribuidas.md).
- **Ordem.** Garanta ordem dentro de um stream (por agregado). Ordem global entre streams custa caro e raramente é necessária.

## Na prática

### Sem código

Pense em três sistemas do cotidiano e classifique: extrato bancário (event sourcing puro: lista de lançamentos), histórico do Git (cada commit é um evento, o estado do projeto é a soma), e uma planilha onde você sobrescreve células (CRUD, sem histórico). Abra o histórico de um documento no Google Docs: ele guarda as versões e permite voltar no tempo, o que é o efeito de `saldo_ate(3)`.

Exercício de papel: pegue um pedido de e-commerce e liste de 6 a 8 eventos (PedidoCriado, PagamentoAprovado, ItemSeparado...). Desenhe duas telas que precisam de visões diferentes (cliente e logística) e escreva a projeção de cada uma.

### Com código

O código acima já mostra eventos, estado derivado, viagem no tempo e uma projeção. Veja agora a concorrência otimista, com versão esperada:

```python
class Stream:
    def __init__(self): self.eventos = []
    def anexar(self, versao_esperada, evento):
        if versao_esperada != len(self.eventos):
            return f"CONFLITO: esperava {versao_esperada}, stream esta em {len(self.eventos)}"
        self.eventos.append(evento)
        return f"ok, versao agora {len(self.eventos)}"

conta = Stream()
print(conta.anexar(0, {"tipo": "Depositado", "valor": 100}))
# dois comandos leram a versão 1 ao mesmo tempo
print("Comando A:", conta.anexar(1, {"tipo": "Sacado", "valor": 80}))
print("Comando B:", conta.anexar(1, {"tipo": "Sacado", "valor": 80}))
```

Saída:

```
ok, versao agora 1
Comando A: ok, versao agora 2
Comando B: CONFLITO: esperava 1, stream esta em 2
```

O comando B é recusado porque o stream já avançou. Ele deve reler o estado (saldo 20), reavaliar a regra (saldo insuficiente) e falhar com a mensagem certa, em vez de deixar a conta negativa.

## Decisões e trade-offs

- **Júnior:** saber o que é um evento. **Pleno:** saber o que é uma projeção. **Sênior:** saber quando não usar nada disso.
- **Use event sourcing quando** o histórico é requisito de negócio (financeiro, auditoria, jurídico, jogos), quando você precisa responder "o que o sistema sabia naquele dia" ou quando novas visões dos mesmos dados aparecem com frequência.
- **Não use quando** o domínio é um CRUD simples (cadastro, configurações). Fowler e a Microsoft alertam que a complexidade é alta e que a maioria dos sistemas não precisa [2][3][4].
- **CQRS sem event sourcing** é a escolha mais comum e mais barata: uma réplica de leitura, uma view materializada ou um índice de busca como [busca](../02-pleno/09-busca.md). Muito da vantagem vem daí.
- **Aplique por contexto, não no sistema todo.** O padrão é para uma parte do domínio (o carrinho, o razão contábil), não para toda a aplicação [1].
- **Event store dedicado ou tabela comum?** Existem bancos feitos para eventos (por exemplo, o KurrentDB, antigo EventStoreDB), mas uma tabela append-only no Postgres, com índice por stream e versão, atende bem muitos casos.
- **Log de mensagens como event store.** Kafka guarda mensagens em ordem e permite reprocessar, mas não oferece de fábrica a checagem de versão esperada por stream; costuma servir como transporte das projeções, não como event store dos agregados.
- **Equipe.** A curva de aprendizado é real: depurar um sistema assíncrono, com projeções atrasadas, exige boa [observabilidade](../02-pleno/10-observabilidade-e-slos.md).

## Erros comuns

- Aplicar event sourcing em tudo porque "é moderno".
- Eventos que descrevem a tabela ("PedidoAtualizado") em vez do fato de negócio ("EnderecoDeEntregaAlterado").
- Editar ou apagar eventos antigos "só dessa vez".
- Ler as projeções logo após o comando e se surpreender com o dado velho.
- Projetores que não suportam replay (dependem de relógio, de chamadas externas ou de estado que mudou).
- Eventos gordos, com o estado inteiro dentro, o que torna a evolução do esquema dolorosa.

## Resumo para fixar

- Event sourcing guarda fatos imutáveis e deriva o estado deles; ganha-se histórico, auditoria e viagem no tempo.
- CQRS separa o modelo de escrita do de leitura; as projeções são feitas sob medida para cada tela.
- O elo é o projetor, que transforma eventos em visões; ele roda depois, então a leitura é eventualmente consistente.
- Snapshots e versão esperada resolvem desempenho e concorrência.
- Os custos: esquema de eventos, replay, privacidade e complexidade operacional.
- CQRS sem event sourcing costuma ser o melhor primeiro passo.

## Para ir além

- **Event sourcing vs. event-driven.** Não são sinônimos. Um sistema orientado a eventos troca mensagens entre serviços; event sourcing é como um serviço guarda seu estado. Dá para ter um sem o outro [3].
- **Sagas sobre eventos.** Os eventos de um event store podem disparar as etapas de uma saga, e o log serve de trilha de auditoria da saga.
- **Streams derivados.** Kleppmann descreve o log de eventos como a "fonte da verdade" e todos os bancos, índices e caches como visões derivadas dele [5].
- **Event store em SQL.** Uma tabela com colunas de stream, versão, tipo e payload, com chave única em (stream, versão), implementa a versão esperada sozinha.

## Como estudar

1. Leia a página de event sourcing do Fowler e a de CQRS; compare os alertas finais.
2. Rode o código dos eventos e acrescente um evento "SaqueEstornado" com valor 30. Esperado: o saldo atual sobe para 130 e o log continua mostrando o saque original.
3. Crie uma segunda projeção: "saldo por mês" (adicione um campo `mes` nos eventos).
4. Opcional: assista a uma palestra completa sobre ES com CQRS (vídeos abaixo).

## Vídeos para estudar

- **"What is Event Sourcing and CQRS? (EDA - part 3)"**, canal A Dev' Story, cerca de 8 minutos, em inglês. Introdução curta aos dois conceitos, boa como primeira exposição. https://www.youtube.com/watch?v=i2eVTk2Fb40
- **"CQRS  e EVENT SOURCING | Design de Software Maduro"**, canal Augusto Galego, cerca de 23 minutos, em português. Explica os dois padrões em português, com foco em quando usar cada um. https://www.youtube.com/watch?v=0B20k31Gyq0
- **"In-Depth Look at Event Sourcing with CQRS Architecture & Design • Sebastian von Conrad • YOW! 2017"**, canal GOTO Conferences, cerca de 47 minutos, em inglês. Palestra de conferência para quem quer ir fundo no desenho e nas dificuldades reais. https://www.youtube.com/watch?v=8eNhJPjZSsY

## Conecta com

- [Replicação](../02-pleno/01-replicacao.md): o atraso das projeções é o mesmo atraso das réplicas.
- [Filas e eventos](../02-pleno/04-filas-e-eventos.md): o log como estrutura de dados e o transporte dos eventos.
- [Transações e isolamento](../02-pleno/06-transacoes-e-isolamento.md): o que se perde e o que se ganha ao abrir mão de uma transação única.
- [Busca](../02-pleno/09-busca.md): um índice de busca é a projeção mais comum.
- [Transações distribuídas](02-transacoes-distribuidas.md): sagas, outbox e idempotência para projetores.
- [Batch e stream](06-batch-e-stream.md): processar o fluxo de eventos em tempo real.

## Fontes

1. Martin Fowler, "CQRS". https://martinfowler.com/bliki/CQRS.html
2. Martin Fowler, "Event Sourcing". https://martinfowler.com/eaaDev/EventSourcing.html
3. "Event Sourcing pattern", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing
4. "CQRS pattern", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs
5. Martin Kleppmann, "Designing Data-Intensive Applications", capítulo 11 (Stream Processing). https://dataintensive.net/
6. Kurrent (antigo EventStoreDB), "What is event sourcing". https://www.kurrent.io/event-sourcing
