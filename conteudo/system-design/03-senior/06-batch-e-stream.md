---
titulo: "Processamento em lote e em fluxo (batch e stream)"
etapa: 03 · Sênior
ordem: 6
resumo: "Batch processa montes de dados parados de tempos em tempos; stream processa cada evento assim que chega; a escolha troca latência por simplicidade e custo."
tempo_leitura: "11 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Imagine o setor de cartas de uma empresa. Num modelo, o carteiro junta tudo o que chegou no dia e, às 18h, o setor abre e processa a pilha inteira: isso é **batch** (lote). No outro, cada carta é lida e encaminhada assim que cai na caixa: isso é **stream** (fluxo). O lote é simples e eficiente para volume grande, mas você só sabe o resultado no fim do dia. O fluxo dá a resposta quase na hora, mas obriga você a lidar com cartas que chegam atrasadas, fora de ordem ou duplicadas. Este tópico mostra como cada modelo funciona e como escolher.

## Por que isso importa

Uma loja tem 10 mil pedidos por dia. O financeiro quer um relatório de faturamento por categoria, e o time antifraude quer bloquear um cartão suspeito em segundos. Os dois leem os mesmos pedidos, mas o primeiro pode esperar a madrugada e o segundo não pode esperar nada. Um sistema que tente atender os dois com a mesma ferramenta fica ruim em um dos lados.

Dados também crescem para além do que cabe numa máquina. Contar acessos de um site com bilhões de linhas por dia não roda num laptop. Foi por isso que o Google publicou o MapReduce em 2004, ideia que originou todo o ecossistema de big data [1]. Hoje, a pergunta de design é: quanto atraso o negócio tolera, e quanta complexidade você aguenta pagar para reduzi-lo?

## Como funciona

### Batch: processar dados parados

Dados **limitados** (bounded) têm começo e fim: o arquivo de ontem, a tabela de pedidos do mês. O processamento em lote lê tudo, calcula e escreve o resultado. Se algo falhar, você roda de novo. Essa propriedade é valiosa: o job é **determinístico e repetível**.

#### O modelo MapReduce

O MapReduce divide o trabalho em fases que várias máquinas executam em paralelo [1]:

1. **Map.** Cada máquina pega um pedaço dos dados e emite pares chave-valor. Em "contar palavras", cada palavra vira `(palavra, 1)`.
2. **Shuffle.** O sistema agrupa todos os pares com a mesma chave e os envia à mesma máquina. É a fase cara, pois move dados pela rede.
3. **Reduce.** Cada máquina soma os valores de cada chave e escreve o resultado.

O exemplo trabalhado abaixo, de brinquedo, com três frases, aparece de novo no código: "gato come peixe", "gato bebe leite", "peixe nada". Map emite `(gato,1) (come,1) (peixe,1) (gato,1) ...`. O shuffle junta `gato -> [1,1]`, `peixe -> [1,1]`. O reduce soma: `gato=2`, `peixe=2`, e o resto vale 1.

<!-- diagrama: mapreduce-contar-palavras — Três caixas de entrada à esquerda com as frases "gato come peixe", "gato bebe leite" e "peixe nada", cada uma indo para uma máquina Map. Setas cruzadas (shuffle) levam os pares para duas máquinas Reduce: uma recebe gato->[1,1] e peixe->[1,1]; a outra recebe come, bebe, leite, nada. À direita, o resultado final gato=2, peixe=2, e as demais palavras =1. As setas do shuffle em dourado. -->

#### De MapReduce para Spark

O MapReduce original grava resultados intermediários em disco a cada passo, o que torna lento qualquer cálculo com muitas etapas. O **Apache Spark** manteve a ideia de dividir o trabalho em tarefas paralelas, mas guarda dados intermediários em memória sempre que possível e oferece uma API mais rica (SQL, DataFrames). Hoje, Spark é a escolha padrão para jobs em lote de grande volume. Para volumes pequenos, uma consulta SQL num warehouse costuma ser mais simples do que montar um cluster.

Um job em lote típico roda sob um **orquestrador** (como o Airflow), que o executa em horário fixo, controla dependências ("só rode depois que a extração terminar") e refaz em caso de falha.

### Stream: processar dados que não acabam

Dados **ilimitados** (unbounded) chegam sem fim: cliques, pagamentos, leituras de sensores. Não existe "o arquivo inteiro". O processamento em fluxo trata cada evento, ou pequenos grupos, continuamente. Ferramentas comuns: **Apache Flink**, **Kafka Streams** e o próprio Spark em modo de streaming. A fonte quase sempre é um log durável como o Kafka, que você viu em [filas e eventos](../02-pleno/04-filas-e-eventos.md).

#### Dois tempos diferentes

Aqui mora a ideia mais importante do tópico. Cada evento tem dois instantes:

- **Tempo do evento** (event time): quando a coisa aconteceu, por exemplo a hora do clique no celular.
- **Tempo de processamento** (processing time): quando o sistema a viu.

Eles diferem. O celular do usuário ficou sem sinal no metrô, e o clique das 12h58 só chegou às 13h07. Se você agrupar por tempo de processamento, esse clique cai na hora errada. Por isso sistemas sérios agrupam por tempo do evento, o que gera o problema seguinte. O modelo Dataflow, do Google, popularizou essa distinção [2].

#### Janelas

Como não dá para esperar o "fim" de um fluxo, você corta o fluxo em **janelas**, pedaços de tempo sobre os quais calcula [3]:

- **Tumbling (fixa):** blocos consecutivos sem sobreposição, como "faturamento por minuto".
- **Sliding (deslizante):** blocos que se sobrepõem, como "média dos últimos 5 minutos, atualizada a cada 1 minuto".
- **Session (de sessão):** agrupa eventos de um usuário e fecha quando há um intervalo de inatividade, como "uma visita ao site".

#### Watermark: quando fechar a janela?

Se eventos podem chegar atrasados, quando você sabe que a janela das 13h00 a 13h01 está completa? A resposta é o **watermark** (marca d'água): uma estimativa do tipo "já vi todos os eventos até o instante T". Uma regra comum é watermark = maior tempo de evento visto menos um atraso tolerado. Quando o watermark passa do fim da janela, ela fecha e emite o resultado. O Flink documenta esse mecanismo em detalhe [3].

O que fazer com o evento que chega depois da janela fechar? Há três saídas: descartar (e contar quantos foram descartados), reabrir a janela e corrigir o resultado (com "allowed lateness", atraso permitido), ou mandar para um canal de "tardios" para tratar à parte. Não existe opção grátis: tolerar mais atraso significa resposta mais lenta; tolerar menos significa perder dados.

No experimento mais abaixo você vê isso acontecer: um evento de R$ 100 chega tarde demais e é descartado.

<!-- diagrama: janelas-tumbling-watermark — Linha do tempo horizontal em segundos (0 a 130) dividida em janelas tumbling de 60 s: [0,60), [60,120), [120,180). Eventos como pontos: 5, 30, 55, 62, 70, 58 (este com seta tracejada vinda de depois, chegada no segundo 75), 130. Uma linha vertical em dourado marca o watermark em 60 quando o evento 70 chegou, fechando a janela [0,60) com total R$ 35. O ponto de 58 (R$ 100) aparece riscado, "descartado: tardio". -->

### Estado e exatidão em streams

Um cálculo contínuo como "total por usuário" precisa de **estado**: valores guardados entre eventos. O Flink e o Kafka Streams guardam esse estado localmente e o salvam periodicamente em **checkpoints** (fotografias consistentes). Se uma máquina cai, o job volta ao último checkpoint e reprocessa os eventos a partir dali. Combinado com gravações idempotentes ou transacionais, isso permite entregar o efeito de "exatamente uma vez", o tema de [transações distribuídas](02-transacoes-distribuidas.md) e de [filas e eventos](../02-pleno/04-filas-e-eventos.md).

### Lambda e Kappa

Quando uma empresa precisa de respostas rápidas **e** de resultados exatos, surgem duas arquiteturas clássicas.

- **Arquitetura Lambda** (Nathan Marz): duas trilhas em paralelo. Uma de lote, lenta e exata, reprocessa todo o histórico. Outra de fluxo, rápida e aproximada, cobre os últimos minutos. Uma camada de consulta junta as duas respostas. O problema: você mantém **duas bases de código** que precisam produzir o mesmo resultado.
- **Arquitetura Kappa** (Jay Kreps): só uma trilha, de fluxo, sobre um log durável. Quando precisa reprocessar, você relê o log desde o começo com o código novo. Uma única base de código, ao custo de exigir um log longo e um motor de stream capaz de reprocessar em grande velocidade.

Hoje, muitas equipes usam motores que fazem batch e stream com a mesma API (Flink e Spark oferecem as duas formas), o que enfraquece o argumento pela Lambda.

### Data lake, data warehouse e lakehouse

Onde os dados analíticos ficam guardados?

| Tipo | Ideia | Exemplo de uso |
| --- | --- | --- |
| **Data warehouse** | Dados limpos e estruturados, otimizados para SQL analítico (armazenamento colunar) | Relatórios de negócio, dashboards |
| **Data lake** | Arquivos brutos de qualquer formato num armazenamento barato de objetos | Dados crus para ciência de dados e reprocessamento |
| **Lakehouse** | Camada de tabelas com transações sobre o lake, unindo as duas ideias | Um só lugar para BI e ML |

O fluxo mais comum é **ELT**: extrair do sistema operacional, carregar bruto no lake ou warehouse, e transformar lá dentro com SQL. Antigamente, o padrão era **ETL**, em que a transformação vinha antes da carga. Sistemas de produção (OLTP, muitas transações pequenas) ficam separados dos analíticos (OLAP, poucas consultas gigantes), para que um relatório pesado não derrube o checkout. A diferença está no capítulo sobre armazenamento e recuperação do livro de Kleppmann [4].

## Na prática

### Sem código

Pense em três apps do seu dia a dia e classifique cada um como batch, stream ou os dois. A fatura do cartão (fecha uma vez por mês, batch). A notificação de "compra aprovada" no celular (stream). O extrato do banco, que mostra o saldo na hora mas só concilia tudo à noite (os dois). Para cada caso, escreva quanto atraso o usuário toleraria. Isso é a primeira coisa que um engenheiro pergunta antes de escolher a ferramenta.

Faça também um experimento com planilha: monte uma coluna com horários de vendas e outra com a hora em que cada uma foi "registrada", com algumas registradas bem depois. Some por hora do evento e depois por hora do registro. Compare os totais e observe como o atraso mexe nos números.

### Com código

O script abaixo faz duas coisas sem bibliotecas externas: um MapReduce de brinquedo para contar palavras e uma janela tumbling de 60 segundos com watermark que tolera 10 segundos de atraso. Cada evento é `(instante do evento, instante de chegada, valor)`.

```python
from collections import defaultdict
# --- MapReduce de brinquedo: contar palavras ---
docs = ["gato come peixe", "gato bebe leite", "peixe nada"]
mapeado = [(p, 1) for d in docs for p in d.split()]            # map
grupos = defaultdict(list)
for k, v in mapeado: grupos[k].append(v)                        # shuffle
print({k: sum(v) for k, v in sorted(grupos.items())})           # reduce

# --- Stream: janela tumbling de 60 s com watermark ---
eventos = [(5,6,10),(30,31,20),(55,57,5),(62,63,40),(58,75,100),(70,71,15),(130,131,1)]
ATRASO_PERMITIDO = 10   # watermark = maior tempo de evento visto - 10
janelas = defaultdict(int); fechadas = set(); descartados = []
maior = 0
for ev, chegada, v in sorted(eventos, key=lambda e: e[1]):      # na ordem de chegada
    maior = max(maior, ev)
    wm = maior - ATRASO_PERMITIDO
    j = ev // 60                                                 # número da janela
    if j in fechadas:
        descartados.append((ev, v)); continue                   # janela fechada: tardio
    janelas[j] += v
    for jj in list(janelas):                                     # fecha janelas com fim <= watermark
        if (jj + 1) * 60 <= wm and jj not in fechadas:
            fechadas.add(jj)
            print(f"janela [{jj*60},{(jj+1)*60}) fechou com total {janelas[jj]} (watermark {wm})")
print("em aberto:", dict(janelas)); print("descartados por tardios:", descartados)
```

Saída real:

```
{'bebe': 1, 'come': 1, 'gato': 2, 'leite': 1, 'nada': 1, 'peixe': 2}
janela [0,60) fechou com total 35 (watermark 60)
janela [60,120) fechou com total 55 (watermark 120)
em aberto: {0: 35, 1: 55, 2: 1}
descartados por tardios: [(58, 100)]
```

Leia assim: a primeira linha é o resultado do contador de palavras. A janela `[0,60)` só fechou quando chegou o evento de tempo 70, que levou o watermark a 60, e ela somou 10 + 20 + 5 = 35. O evento do tempo 58, no valor de 100, chegou no segundo 75, depois do fechamento, e foi descartado. Aumente `ATRASO_PERMITIDO` para 20 e rode de novo: a janela fecha mais tarde, o evento de 100 entra, e o total passa para 135. Esse é o trade-off em miniatura: mais atraso tolerado, resposta mais lenta, mas menos dado perdido.

## Decisões e trade-offs

- **Latência exigida.** Se horas bastam, use batch: é mais simples, barato e fácil de reprocessar. Se precisa de segundos, stream. Sênior: perguntar o quanto de atraso o negócio de fato tolera, porque "tempo real" muitas vezes significa "a cada 5 minutos".
- **Complexidade.** Stream traz estado, janelas, ordem, duplicatas e operação 24 horas. O Azure Architecture Center resume as opções de big data e seus custos [5].
- **Micro-batch.** Um meio-termo é processar pequenos lotes a cada poucos segundos. Perde um pouco de latência e ganha simplicidade.
- **Reprocessamento.** Corrigir um bug exige recalcular o passado. Batch faz isso naturalmente; stream precisa de log retido (Kappa) ou de trilha de lote (Lambda).
- **Aproximação.** Para contagens enormes, estruturas probabilísticas (HyperLogLog para contar únicos, Count-Min Sketch para frequências) trocam exatidão por memória pequena.

## Erros comuns

- Escolher stream por moda quando o negócio aceitaria um relatório por hora.
- Agrupar por tempo de processamento e tirar conclusões sobre tempo real dos fatos.
- Ignorar eventos tardios, sem nem contar quantos foram descartados.
- Manter Lambda com duas lógicas divergentes e descobrir que os números das duas trilhas não batem.
- Fazer consultas analíticas pesadas no banco de produção.
- Jobs em lote não idempotentes: rodar duas vezes duplica os resultados.

## Resumo para fixar

- Batch processa dados limitados e parados, com resultado exato e fácil de refazer; stream processa dados ilimitados com baixa latência.
- MapReduce tem três fases (map, shuffle, reduce); Spark manteve a ideia usando memória.
- Em stream, tempo do evento e tempo de processamento são diferentes; janelas e watermarks lidam com o atraso.
- Lambda mantém duas trilhas; Kappa usa uma só, sobre um log durável.
- Warehouse guarda dados estruturados para SQL, lake guarda dados brutos baratos, lakehouse junta os dois.

## Para ir além

- **Modelo Dataflow.** O artigo de Akidau e coautores formalizou janelas, watermarks e gatilhos, e influenciou Beam, Flink e Spark [2].
- **Tipos de janela e gatilhos.** Além de tumbling, sliding e session, existem janelas globais e gatilhos que emitem resultados parciais antes do watermark.
- **Backpressure em streams.** Quando o consumidor é mais lento que a fonte, o motor precisa frear a leitura. Conecta com [resiliência](04-resiliencia.md).
- **Formatos colunares.** Parquet e ORC guardam dados por coluna, o que acelera consultas analíticas.
- **Change data capture (CDC).** Transformar o log de um banco em fluxo de eventos, útil para alimentar o lake sem sobrecarregar o banco.

## Como estudar

1. Leia o artigo do MapReduce, que é curto e claro [1].
2. Leia a página de tempo e watermarks da documentação do Flink [3].
3. Exercício: rode o script e varie `ATRASO_PERMITIDO` entre 0, 10 e 20. Anote para cada valor o total das janelas e quantos eventos foram descartados. Resultado esperado: com 0 e com 10, o evento de R$ 100 é descartado; com 20, nenhum é descartado e a primeira janela fecha com 135.
4. Leia o capítulo 10 (batch) e o 11 (stream) de Designing Data-Intensive Applications [4].

## Vídeos para estudar

- **"Windowing and Watermarks in Flink"**, canal Confluent, an IBM Company, cerca de 7 minutos, em inglês. Explica janelas e watermarks no Flink; serve para quem já leu sobre tempo de evento. https://www.youtube.com/watch?v=j1Ud8blbMKo
- **"What is Stream Processing? | Batch vs Stream Processing | Data Pipelines | Real-Time Data Processing"**, canal BI Insights Inc, cerca de 6 minutos, em inglês. Introdução à diferença entre os dois modelos, boa para iniciantes. https://www.youtube.com/watch?v=ya4298V8Mqo

## Conecta com

- [Filas e eventos](../02-pleno/04-filas-e-eventos.md): o log que alimenta streams.
- [Particionamento](../02-pleno/02-particionamento.md): como jobs paralelos dividem os dados.
- [Transações distribuídas](02-transacoes-distribuidas.md): exatamente uma vez na prática.
- [Event sourcing e CQRS](03-event-sourcing-e-cqrs.md): o log de eventos como fonte da verdade.
- [Resiliência](04-resiliencia.md): backpressure e falhas em pipelines.
- [Observabilidade e SLOs](../02-pleno/10-observabilidade-e-slos.md): medir atraso de pipelines.

## Fontes

1. Dean e Ghemawat, "MapReduce: Simplified Data Processing on Large Clusters" (OSDI 2004). https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/
2. Akidau et al., "The Dataflow Model" (VLDB 2015). https://research.google/pubs/the-dataflow-model-a-practical-approach-to-balancing-correctness-latency-and-cost-in-massive-scale-unbounded-out-of-order-data-processing/
3. "Timely Stream Processing" e "Windows", documentação do Apache Flink. https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/ e https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/operators/windows/
4. Martin Kleppmann, "Designing Data-Intensive Applications", O'Reilly (2017), caps. 3, 10 e 11. https://dataintensive.net/
5. "Big data architecture style", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/big-data
6. Jay Kreps, "Questioning the Lambda Architecture", O'Reilly Radar (2014). https://www.oreilly.com/radar/questioning-the-lambda-architecture/
7. System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
