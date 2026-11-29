---
titulo: "Observabilidade, SLIs e SLOs"
etapa: 02 · Pleno
ordem: 10
resumo: "Observabilidade é conseguir entender o que o sistema está fazendo por dentro a partir de métricas, logs e traces; SLIs e SLOs transformam isso em metas de confiabilidade com um orçamento de erro para decidir quando correr riscos."
tempo_leitura: "13 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Observabilidade é a capacidade de entender o que acontece dentro de um sistema olhando apenas para o que ele emite para fora: métricas, logs e traces. É o painel do carro. Você não abre o motor para saber se algo vai mal: vê a velocidade, a temperatura e a luz de alerta. Já **SLI**, **SLO** e **SLA** respondem a outra pergunta: "bom o bastante" é quanto? O SLI é a medida (por exemplo, a fração de pedidos que deram certo), o SLO é a meta para essa medida (99,9%) e o SLA é o contrato com consequências caso a meta seja descumprida. Com o SLO vem um **orçamento de erro**: o quanto você pode falhar sem quebrar a promessa, e isso vira uma moeda para decidir entre lançar rápido e ter cuidado.

## Por que isso importa

Num monólito pequeno, você abre o log e acha o problema. Com vários serviços, filas e caches (veja [Monólito e microsserviços](07-monolito-e-microsservicos.md)), uma requisição passa por dez máquinas, e sem instrumentação você só tem palpites.

Imagine uma loja com 10 mil pedidos por dia. Às 14h, as reclamações começam. Sem observabilidade: alguém reinicia servidores "para ver se melhora". Com observabilidade: um gráfico mostra que o p99 do checkout subiu de 300 ms para 4 s às 13h52, um trace revela que a chamada ao serviço de frete está esperando 3,5 s, e os logs mostram um erro de conexão com o provedor externo. Dez minutos, causa encontrada.

A segunda parte, SLOs, resolve um conflito antigo: produto quer lançar funcionalidades, operação quer estabilidade. A abordagem do Google SRE é dar um **número** para a confiabilidade, e deixar que ele arbitre. Se há orçamento de erro sobrando, lance. Se acabou, estabilize [1].

O que se espera de cada nível: o júnior sabe ler um log e um gráfico. O pleno instrumenta um serviço, escolhe bons SLIs, define um SLO e cria alertas que não acordam ninguém à toa. O sênior negocia SLOs com o negócio, conecta o orçamento de erro às decisões de release e desenha a observabilidade do sistema inteiro.

## Como funciona

### Os três pilares: métricas, logs e traces

Cada sinal responde a uma pergunta diferente [2]:

**Métricas** são números agregados ao longo do tempo: requisições por segundo, taxa de erro, uso de CPU, tamanho da fila. São baratas de guardar e rápidas de consultar, ótimas para painéis e alertas. Dizem **que** algo está errado, mas pouco sobre o porquê.

**Logs** são registros de eventos, uma linha por coisa que aconteceu: "pedido 8812 recusado: cartão inválido". Têm o detalhe, mas são volumosos e difíceis de somar. Prefira logs **estruturados** (JSON, com campos como `pedido_id`, `usuario`, `duracao_ms`) a texto livre, porque dá para filtrar e agrupar por campo. Dizem **o que** aconteceu num caso.

**Traces** (rastros) seguem **uma requisição** por todos os serviços por onde ela passou. Cada trecho de trabalho é um **span**, com início, duração e relação com o span que o chamou. Todos os spans da mesma requisição compartilham um identificador (trace ID), propagado nos cabeçalhos das chamadas. Dizem **onde** o tempo foi gasto [3].

Os três funcionam juntos. Exemplo de investigação, em passos:

1. Um **alerta de métrica** avisa que a taxa de erro do checkout passou de 1%.
2. Você abre um **trace** de uma requisição lenta e vê que 3,5 s dos 4 s estão no span "chamar serviço de frete".
3. Você vai aos **logs** desse serviço, filtrando pelo trace ID, e encontra "timeout ao conectar no provedor X".

O truque que liga tudo é colocar o trace ID em cada linha de log. O padrão aberto para coletar os três sinais é o OpenTelemetry, que define APIs e formatos independentes de fornecedor [4].

<!-- diagrama: tres-pilares — uma requisição "POST /checkout" atravessando três caixas (API, Frete, Pagamento). Abaixo, três faixas: "Métricas" (gráfico de p99 subindo, rótulo "que está lento"), "Traces" (barras de spans: API 4,0 s, Frete 3,5 s em dourado, Pagamento 0,3 s; rótulo "onde"), "Logs" (linha "timeout ao conectar no provedor X, trace=ab12"; rótulo "por quê"). Setas ligando as três com o mesmo trace ID. -->

### Os quatro sinais dourados

Se você só pudesse medir quatro coisas num serviço, o livro de SRE do Google recomenda estas, os **quatro sinais dourados** (golden signals) [5]:

| Sinal | Pergunta | Exemplo |
| --- | --- | --- |
| Latência | Quanto tempo leva para responder? | p50 e p99 do checkout, separando sucesso de erro |
| Tráfego | Quanta demanda está chegando? | 120 requisições por segundo |
| Erros | Quantos pedidos falham? | 0,4% de respostas 5xx, mais respostas "corretas" porém erradas |
| Saturação | O quanto o sistema está cheio? | CPU a 85%, fila com 3 mil mensagens, pool de conexões a 95% |

Dois detalhes do livro valem ouro. Primeiro, a latência de requisições que **falharam** deve ser medida à parte: um erro 500 rápido pode "melhorar" a média e esconder um problema. Segundo, a saturação costuma dar o primeiro aviso: a latência do percentil 99 sobe antes de o sistema falhar de vez [5].

### Percentis: a média mente

Imagine 10 mil requisições, das quais 98% levam cerca de 80 ms e 2% travam por 1,5 a 3 s. A média fica em torno de 123 ms, o que parece ótimo. Mas 1 em cada 50 usuários espera mais de 1,5 s. Por isso se olha para percentis: o **p50** (mediana) é o que a metade dos usuários vê no máximo, o **p99** é o que 99% veem no máximo. Um programa mostra o contraste:

```
média = 123 ms | p50 = 80 ms | p99 = 2244 ms | p99.9 = 2901 ms
```

A média escondeu a cauda lenta. Cuidado com o fato de que **percentis não se somam nem se tiram a média**: o p99 de dois servidores não é a média dos dois p99. Para agregar, guarde **histogramas** (contagens por faixa de tempo) e calcule o percentil sobre o total, como faz o Prometheus [6]. O tópico [Latência, throughput e números que todo dev deve saber](../01-junior/08-numeros-de-latencia.md) explica por que a cauda importa tanto.

### SLI, SLO e SLA

Os três termos se confundem com frequência. Vamos separá-los, com a pergunta que cada um responde [1]:

- **SLI (Service Level Indicator):** a **medida** da qualidade, em geral uma razão entre eventos bons e eventos totais. Exemplos: "fração de requisições com resposta 2xx ou 3xx em menos de 500 ms", "fração de mensagens processadas em até 1 minuto".
- **SLO (Service Level Objective):** a **meta** para o SLI, numa janela de tempo. Exemplo: "99,9% das requisições bem-sucedidas e rápidas nos últimos 30 dias".
- **SLA (Service Level Agreement):** o **contrato** com o cliente, com consequências (devolução de dinheiro, créditos) se o nível não for atingido. O SLA é, em geral, mais frouxo que o SLO interno, para dar margem.

Bons SLIs medem a experiência do **usuário**, não só da máquina. "CPU a 40%" não é um bom SLI; "99,5% dos checkouts completam em menos de 2 s" é. E o SLO nunca deveria ser 100%: é impossível e caríssimo, e o próprio usuário não percebe a diferença entre 99,99% e 100% (a sua rede doméstica já falha mais do que isso) [1].

### Orçamento de erro, com conta

Se o SLO é 99,9% sobre 30 dias, o orçamento de erro é os 0,1% restantes. Veja a conta para um serviço com 10 requisições por segundo (25,92 milhões em 30 dias):

- 0,1% de 25.920.000 = **25.920 requisições** podem falhar.
- Em tempo: 0,1% de 30 dias = **43,2 minutos** de indisponibilidade total por mês.

A tabela abaixo mostra como cada "nove" a mais aperta a conta, para 30 dias:

| SLO | Erros permitidos | Indisponibilidade total por mês |
| --- | --- | --- |
| 99% | 1% | 7 h 12 min |
| 99,9% | 0,1% | 43 min |
| 99,99% | 0,01% | 4 min 19 s |

O orçamento vira regra de decisão. Há orçamento sobrando? Pode lançar mudanças com mais risco e fazer experimentos. Orçamento acabando ou esgotado? Congela lançamentos de funcionalidades e investe em estabilidade, até recuperar. O Google documenta isso como uma **política de erro** (error budget policy), acordada entre produto e engenharia antes de a crise acontecer [8].

### Alertas: acorde só quando importa

Um mau alerta acorda uma pessoa à toa ("CPU a 90% por 1 minuto"); um bom alerta avisa de algo que ameaça o usuário e exige ação humana. Duas regras: alerte sobre **sintomas** (usuários afetados), não sobre causas possíveis, e quem recebe a página deve ter algo a fazer.

Como ligar o alerta ao SLO? Com a **taxa de queima** (burn rate): quão rápido o orçamento está sendo gasto. Burn rate 1 significa gastar o orçamento exatamente no ritmo de durar os 30 dias. Burn rate 14,4 significa que o orçamento acaba em cerca de 2 dias:

```
erro 0.05% -> burn rate   0.5 -> orçamento de 30 dias acaba em  60.0 dias (1440 h)
erro 0.10% -> burn rate   1.0 -> orçamento de 30 dias acaba em  30.0 dias (720 h)
erro 1.44% -> burn rate  14.4 -> orçamento de 30 dias acaba em   2.1 dias (50 h)
erro 5.00% -> burn rate  50.0 -> orçamento de 30 dias acaba em   0.6 dias (14 h)
```

O livro do Google sugere alertas em **várias janelas**: por exemplo, chamar alguém se, em 1 hora, 2% do orçamento mensal for consumido (burn rate 14,4), ou se 5% for consumido em 6 horas (burn rate 6); e abrir um ticket, sem acordar ninguém, se 10% for consumido em 3 dias (burn rate 1) [9]. Assim, um estouro grave e rápido chama a atenção na hora, e um vazamento lento vira uma tarefa para o dia útil.

<!-- diagrama: burn-rate-alertas — gráfico de linha do "orçamento de erro restante" (eixo Y de 100% a 0%) ao longo de 30 dias. Três linhas inclinadas: burn rate 1 (reta chegando a 0 no dia 30), burn rate 6 (chega a 0 no dia 5) e burn rate 14,4 (chega a 0 em ~2 dias, em dourado). À direita, uma tabela de regras: "14,4 em 1 h: pagina", "6 em 6 h: pagina", "1 em 3 dias: ticket". -->

## Na prática

### Sem código

Abra a página de status de um serviço que você usa (muitas empresas têm uma, como `status.<empresa>.com`). Procure o histórico de incidentes dos últimos 90 dias e calcule: se um serviço teve 3 incidentes de 20 minutos num trimestre (cerca de 129.600 minutos), qual a disponibilidade? São 60 minutos fora, ou 0,046%, cerca de 99,95%. Agora compare com o que prometem: o contrato diz 99,9%? A conta mostra quanto do orçamento já foi gasto.

### Com código

O programa abaixo calcula o orçamento de erro de um SLO de 99,9% para 10 requisições por segundo, mostra a diferença entre média e percentis numa amostra com 2% de requisições lentas e calcula a taxa de queima para quatro níveis de erro. Os números são os que apareceram acima.

```python
import random
random.seed(42)

# Parte 1: orçamento de erro
slo = 0.999
req_mes = 30 * 24 * 3600 * 10          # 10 req/s o mês inteiro = 25,92 milhões
orcamento = req_mes * (1 - slo)
print(f"SLO {slo*100}% sobre {req_mes:,} requisições -> pode falhar {orcamento:,.0f}")
print(f"em tempo: {(1-slo)*30*24*60:.1f} min por mês")

# Parte 2: percentis mostram o que a média esconde
lat = [random.gauss(80, 15) for _ in range(9800)] + [random.uniform(1500, 3000) for _ in range(200)]
lat = [max(5, x) for x in lat]; lat.sort()
pct = lambda p: lat[int(len(lat) * p / 100) - 1]
print(f"\nmédia = {sum(lat)/len(lat):.0f} ms | p50 = {pct(50):.0f} ms | p99 = {pct(99):.0f} ms | p99.9 = {pct(99.9):.0f} ms")

# Parte 3: burn rate. 1,0 = gastando o orçamento exatamente no ritmo do SLO
def burn(taxa_erro): return taxa_erro / (1 - slo)
for taxa in (0.0005, 0.001, 0.0144, 0.05):
    b = burn(taxa)
    dias = 30 / b
    print(f"erro {taxa*100:.2f}% -> burn rate {b:5.1f} -> orçamento de 30 dias acaba em {dias:5.1f} dias ({dias*24:.0f} h)")
```

Saída:

```
SLO 99.9% sobre 25,920,000 requisições -> pode falhar 25,920
em tempo: 43.2 min por mês

média = 123 ms | p50 = 80 ms | p99 = 2244 ms | p99.9 = 2901 ms
erro 0.05% -> burn rate   0.5 -> orçamento de 30 dias acaba em  60.0 dias (1440 h)
erro 0.10% -> burn rate   1.0 -> orçamento de 30 dias acaba em  30.0 dias (720 h)
erro 1.44% -> burn rate  14.4 -> orçamento de 30 dias acaba em   2.1 dias (50 h)
erro 5.00% -> burn rate  50.0 -> orçamento de 30 dias acaba em   0.6 dias (14 h)
```

Note que o p99 (2.244 ms) está na faixa lenta porque 2% das requisições são lentas, mais que o 1% que o p99 isola. A média de 123 ms esconde isso.

> ⚠ Precisa de Prometheus. Consulta conferida com a documentação oficial, mas não executada.

Num sistema real, o SLI de disponibilidade costuma ser calculado assim em PromQL (o nome da métrica varia conforme a sua instrumentação):

```
sum(rate(http_requests_total{status!~"5.."}[30d])) / sum(rate(http_requests_total[30d]))
```

E o p99 a partir de um histograma [6]:

```
histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))
```

## Decisões e trade-offs

- **Quantos SLOs?** Poucos, por jornada crítica do usuário (login, checkout, busca), não um por microsserviço. Muitos SLOs viram ruído.
- **Rigor do SLO.** Cada nove a mais custa muito (redundância, multi-região, mais gente de plantão) e deixa pouquíssimo espaço para lançar mudanças. Escolha o SLO que o usuário realmente percebe, não o maior possível.
- **Custo de observabilidade.** Guardar tudo é caro. Use amostragem em traces (guardar, por exemplo, 1% das requisições normais e todas as com erro), retenção curta para logs detalhados e agregação em métricas. Cuidado com métricas de **alta cardinalidade** (um rótulo por usuário gera milhões de séries e derruba o armazenamento de métricas).
- **Observabilidade na IA.** Aplicações com modelos de linguagem somam sinais próprios (tokens, custo, qualidade das respostas); veja [Observabilidade em apps de IA](../../07-producao/01-observabilidade.md).

## Erros comuns

- Alertar sobre CPU alta e acordar alguém sem que nenhum usuário tenha sido afetado.
- Olhar só médias e perder a cauda lenta, onde moram os usuários mais irritados.
- Logs em texto livre, sem trace ID, impossíveis de ligar a uma requisição.
- SLO de 100%, ou escolhido "por chute" sem olhar o histórico e o que o usuário percebe.
- Medir só a saúde dos servidores e não o resultado do usuário (a requisição voltou certa, rápida e completa?).
- Escrever dados pessoais ou segredos nos logs.

## Resumo para fixar

- Métricas dizem que há um problema, traces dizem onde, logs dizem por quê; o trace ID liga os três.
- Os quatro sinais dourados são latência, tráfego, erros e saturação.
- Use percentis (p50, p99), nunca só a média; histogramas permitem agregar percentis.
- SLI é a medida, SLO é a meta, SLA é o contrato; o SLO nunca deve ser 100%.
- O orçamento de erro (1 menos o SLO) transforma confiabilidade em regra de decisão de lançamento.
- Alertas bons se baseiam em burn rate e sintomas, com janelas curtas para o grave e longas para o lento.

## Para ir além

- **Métodos RED e USE.** RED (Rate, Errors, Duration) para serviços e USE (Utilization, Saturation, Errors) para recursos são variações dos sinais dourados.
- **Janelas e regras de burn rate.** A tabela completa do livro de SRE traz 2% em 1 hora (14,4), 5% em 6 horas (6) e 10% em 3 dias (1), com janelas curtas associadas para reduzir falsos alarmes [9].
- **Amostragem de traces.** "Head-based" decide ao começar a requisição; "tail-based" decide no final e pode guardar todos os traces com erro ou lentos, ao custo de mais memória no coletor.
- **Cardinalidade e exemplares.** Rótulos com muitos valores distintos explodem o custo; "exemplares" ligam um ponto de métrica a um trace de exemplo.

## Como estudar

1. Leia os capítulos "Service Level Objectives" e "Monitoring Distributed Systems" do livro de SRE do Google [7][5].
2. Leia o "Observability primer" do OpenTelemetry para fixar métricas, logs e traces [2].
3. Exercício: escolha um serviço que você conhece, defina 2 SLIs (um de disponibilidade e um de latência), um SLO para cada e calcule o orçamento de erro em minutos por mês. Resultado esperado: números como "99,9% = 43,2 minutos por mês".

## Vídeos para estudar

- **"Monitoramento e Observabilidade (Logs, Métricas e Traces)"**, canal O Back Dev, cerca de 19 minutos, em português. Apresenta os três pilares da observabilidade. Serve de introdução em português. https://www.youtube.com/watch?v=qffRr6b908w
- **"Aprenda de vez SLI, SLO e SLA"**, canal Fabricio Veronez, cerca de 10 minutos, em português. Explica a diferença entre os três termos. Serve a quem confunde as siglas. https://www.youtube.com/watch?v=JQTaWPEE80w
- **"SLO vs SLI vs SLA vs Error Budget | Google SRE in Plain English"**, canal Tech Tutorials with Piyush, cerca de 19 minutos, em inglês. Explica os termos e o orçamento de erro com base na abordagem do Google SRE. Serve como complemento em inglês. https://www.youtube.com/watch?v=Akri1BlGp10

## Conecta com

- [Latência, throughput e números que todo dev deve saber](../01-junior/08-numeros-de-latencia.md): percentis e a cauda de latência.
- [Monólito e microsserviços](07-monolito-e-microsservicos.md): por que traces e métricas viram obrigatórios.
- [Filas, pub/sub e eventos](04-filas-e-eventos.md): a profundidade da fila é um sinal de saturação.
- [Resiliência: timeouts, retries, circuit breaker e backpressure](../03-senior/04-resiliencia.md): o que fazer quando os alertas disparam.
- [Observabilidade em apps de IA](../../07-producao/01-observabilidade.md): sinais específicos de aplicações com LLM.

## Fontes

1. "Introduction" e "Embracing Risk", *Site Reliability Engineering*, Google. https://sre.google/sre-book/embracing-risk/
2. "Observability primer", documentação do OpenTelemetry. https://opentelemetry.io/docs/concepts/observability-primer/
3. "Traces", documentação do OpenTelemetry. https://opentelemetry.io/docs/concepts/signals/traces/
4. OpenTelemetry, documentação oficial. https://opentelemetry.io/docs/
5. "Monitoring Distributed Systems" (os quatro sinais dourados), *Site Reliability Engineering*, Google. https://sre.google/sre-book/monitoring-distributed-systems/
6. "Histograms and summaries", documentação do Prometheus. https://prometheus.io/docs/practices/histograms/
7. "Service Level Objectives", *Site Reliability Engineering*, Google. https://sre.google/sre-book/service-level-objectives/
8. "Error Budget Policy for Service Reliability", *The Site Reliability Workbook*, Google. https://sre.google/workbook/error-budget-policy/
9. "Alerting on SLOs", *The Site Reliability Workbook*, Google. https://sre.google/workbook/alerting-on-slos/
