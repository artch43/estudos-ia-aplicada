---
titulo: "Latência, throughput e números que todo dev deve saber"
etapa: 01 · Júnior
ordem: 8
resumo: "Latência é quanto cada pedido demora, throughput é quantos cabem por segundo; saber a ordem de grandeza de memória, disco e rede e olhar percentis em vez de médias guia qualquer decisão de design."
tempo_leitura: "13 min"
atualizado_em: 2026-11-29
video: videos/system-design/01-junior/numeros-de-latencia.mp4
---

## Em um parágrafo

<mark>Latência é o tempo que um pedido leva do começo ao fim; throughput (vazão) é quantos pedidos o sistema atende por segundo</mark>. Imagine uma estrada. A latência é o tempo para um carro ir de uma ponta à outra; o throughput é quantos carros passam por hora. Uma estrada de 10 faixas não deixa nenhum carro individual mais rápido, mas deixa passar muito mais carros. Para projetar sistemas, você precisa de duas habilidades: saber a ordem de grandeza do custo de cada operação (ler da memória, do disco, atravessar a rede) e saber medir a lentidão do jeito certo, com percentis e não com médias.

## Por que isso importa

Em system design, <mark>quase toda decisão é uma conta de cabeça</mark>. "Vale colocar um cache?" depende de a leitura do cache ser 20 vezes mais rápida que a do banco. "Dá para chamar esse serviço 50 vezes por página?" depende de cada chamada custar 0,5 ms ou 50 ms. Quem conhece os números faz essas contas em segundos e descarta designs que nunca funcionariam.

Os números também protegem de erros de intuição: a diferença entre 100 nanossegundos e 10 milissegundos é de cem mil vezes, e humanos não a sentem.

<mark>E há o segundo problema: a média engana</mark>. Se 98 pedidos em 100 levam 50 ms e 2 levam 1,5 segundo, a média é cerca de 80 ms e parece ótima. Mas 1 usuário em 50 está tendo uma experiência ruim, e é frequentemente o seu cliente mais ativo. A seção de monitoramento do livro de SRE do Google chama atenção para exatamente isso: olhar só a média esconde a cauda da distribuição [1].

## Como funciona

### Latência e throughput

- **Latência:** o tempo de um pedido, medido em ms. É o que o usuário sente.
- **Throughput:** pedidos (ou bytes) por segundo. É o que o sistema aguenta.

São coisas diferentes, e uma não decorre da outra. Um caminhão de mudança cheio de HDs tem throughput altíssimo (terabytes por viagem) e latência horrível (um dia de viagem). Uma chamada de telefone tem latência baixa e throughput pequeno.

Uma analogia útil é a de um cano. A latência é o tempo que uma gota leva para atravessá-lo, e o throughput é a quantidade de água que sai por segundo, que depende da largura. Alargar o cano (mais servidores) aumenta o throughput, mas a gota não anda mais rápido. Para reduzir a latência, é preciso encurtar o caminho (cache, mais perto do usuário) ou fazer menos coisas no caminho.

### A escala humana dos números

Os números abaixo vêm da famosa lista "Latency Numbers Every Programmer Should Know", atribuída a Jeff Dean (a partir de Peter Norvig), mantida em um gist e numa página interativa. Os valores de hardware são de cerca de 2012; as linhas de modelos de linguagem foram acrescentadas em 2026 [2][3]. Hardware moderno é mais rápido em vários pontos (SSDs e redes, principalmente), mas as proporções entre os níveis continuam valendo, e é isso que importa para projetar.

| Operação | Tempo | "Em escala humana" (1 ns = 1 s) |
| --- | --- | --- |
| Leitura do cache L1 da CPU | 0,5 ns | 0,5 s |
| Leitura da memória principal (RAM) | 100 ns | cerca de 1,7 min |
| Ler 4 KB aleatórios de um SSD | 150 µs | cerca de 1,7 dia |
| Ler 1 MB em sequência da memória | 250 µs | cerca de 2,9 dias |
| Ida e volta dentro do mesmo datacenter | 500 µs | cerca de 5,8 dias |
| Ler 1 MB em sequência do SSD | 1 ms | cerca de 11 dias |
| Seek (busca) em disco rígido | 10 ms | cerca de 116 dias |
| Ler 1 MB em sequência do disco rígido | 20 ms | cerca de 231 dias |
| Pacote Califórnia, Holanda e volta | 150 ms | cerca de 4,8 anos |

Unidades: 1 ms (milissegundo) = 1.000 µs (microssegundos) = 1.000.000 ns (nanossegundos).

A coluna da direita é o truque que faz o número "sentir". Se um acesso à RAM durasse dois minutos, um seek de disco levaria quatro meses, e uma viagem até a Europa e volta, quase cinco anos. Isso explica a regra de ouro: **evite ir longe**. Memória é perto, disco é longe, outro continente é outro planeta.

![Barras em escala logarítmica com o tempo de cada operação e o equivalente humano: L1 0,5 ns (0,5 s), RAM 100 ns (1,7 min), SSD 150 µs (1,7 dia), mesmo datacenter 500 µs (5,8 dias), disco seek 10 ms (116 dias) e Califórnia-Holanda-Califórnia 150 ms (4,8 anos). SSD e mesmo datacenter em dourado: cada ida à rede custa mais que mil acessos à memória.](./img/escada-de-latencia.png)

### O que os números ensinam

1. <mark>**Memória é muito mais rápida que disco e que rede.**</mark> Por isso o cache em RAM (Redis) funciona: uma ida a ele custa uns 500 µs de rede mais o acesso, contra milissegundos de um banco lendo disco.
2. **Leitura sequencial é muito mais barata que aleatória.** Ler 1 MB em sequência do disco (20 ms) é bem melhor do que fazer muitos seeks (10 ms cada). É por isso que bancos e logs preferem gravar em sequência (e por isso o Kafka é rápido).
3. **A rede dentro do datacenter não é de graça.** Cada chamada entre serviços custa na casa de 0,5 ms só de ida e volta. Uma página que faz 100 chamadas em sequência gasta 50 ms só de rede.
4. **A distância física importa.** A velocidade da luz impõe um piso: Califórnia, Holanda e volta leva 150 ms, e nenhum software muda isso. Daí vêm CDNs e regiões múltiplas.
5. **Comprimir e enviar costuma valer a pena.** Comprimir 1 KB leva cerca de 3 µs; enviar 1 KB por uma rede de 1 Gbps leva cerca de 10 µs [2].

E os modelos de linguagem? A versão atual da lista traz linhas de 2026: gerar um token com um modelo de ponta hospedado leva cerca de 20 ms; o tempo até o primeiro token fica em torno de 1 segundo para um prompt curto sem cache; uma resposta curta (cerca de 100 tokens) leva uns 3 segundos [2]. Ou seja, uma chamada a um LLM está na escala de segundos, centenas de vezes acima de uma consulta ao banco. Isso muda o design de apps de IA: cache, streaming e filas importam ainda mais.

### Percentis: p50, p95, p99

Para medir latência, ordene todos os tempos do menor ao maior. O **percentil p50** (mediana) é o valor do meio: metade dos pedidos é mais rápida. O **p95** é o valor abaixo do qual ficam 95% dos pedidos, e 5% são piores. O **p99** deixa só 1% acima.

Veja uma simulação: 1000 pedidos, 98% rápidos (cerca de 50 ms) e 2% lentos (cerca de 1500 ms).

```python
import random, statistics
random.seed(3)
# 1000 pedidos: 98% rápidos (~50 ms), 2% lentos (~1500 ms)
t = [random.gauss(50, 8) if random.random() < 0.98 else random.gauss(1500, 200) for _ in range(1000)]
t.sort()
def p(q): return t[int(q/100*len(t))-1]
print(f"média {statistics.mean(t):.0f} ms | p50 {p(50):.0f} ms | p95 {p(95):.0f} ms | p99 {p(99):.0f} ms | máx {max(t):.0f} ms")
```

Saída:

```
média 79 ms | p50 51 ms | p95 65 ms | p99 1582 ms | máx 1867 ms
```

A média (79 ms) e o p50 (51 ms) dizem que está tudo bem [6]. O p95 também. Mas o p99, 1,6 segundo, mostra o problema: 1 pedido em 100 é trinta vezes mais lento que o normal. Quem mede só a média não vê.

Por que olhar a cauda (tail latency)? <mark>Porque ela é multiplicada</mark>. Uma página que faz 100 chamadas internas, cada uma com 1% de chance de ser lenta, tem 63% de chance de pelo menos uma lenta atrasar a página inteira. A conta é `1 - 0,99^100`. Este é o argumento do artigo "The Tail at Scale", de Jeffrey Dean e Luiz André Barroso (Google): em sistemas com muito fan-out (um pedido que dispara muitos outros), o p99 de cada peça vira a experiência típica do usuário [4].

```python
# Probabilidade de pegar pelo menos 1 lento numa página com N chamadas (cada uma com 1% de chance de ser lenta)
for n in [1, 10, 50, 100]:
    print(f"{n:>3} chamadas: {1-0.99**n:.0%} de chance de a página sentir um p99")
```

```
  1 chamadas: 1% de chance de a página sentir um p99
 10 chamadas: 10% de chance de a página sentir um p99
 50 chamadas: 39% de chance de a página sentir um p99
100 chamadas: 63% de chance de a página sentir um p99
```

Na prática, serviços definem metas como "p99 abaixo de 300 ms". Isso se liga a SLOs (objetivos de nível de serviço), assunto do tópico de observabilidade na etapa Pleno. Duas regras: nunca tire a média de percentis (a média do p99 de vários servidores não é o p99 do conjunto), e use histogramas para agregar.

### Lei de Little

A **lei de Little** relaciona três grandezas de qualquer sistema estável com fila: `L = λ × W`, em que L é o número médio de pedidos dentro do sistema ao mesmo tempo, λ (lambda) é a taxa de chegada (pedidos por segundo) e W é o tempo médio que cada pedido passa no sistema (a latência). Foi demonstrada por John Little em 1961 [5].

Em português: se chegam 100 pedidos por segundo e cada um leva 0,2 segundo, há em média 100 × 0,2 = 20 pedidos em andamento ao mesmo tempo. É útil para dimensionar:

```python
# Lei de Little: L = lambda * W
for rps, w in [(100, 0.2), (1000, 0.05), (500, 0.5)]:
    print(f"{rps} req/s x {w*1000:.0f} ms de latência = {rps*w:.0f} pedidos em andamento ao mesmo tempo")
```

```
100 req/s x 200 ms de latência = 20 pedidos em andamento ao mesmo tempo
1000 req/s x 50 ms de latência = 50 pedidos em andamento ao mesmo tempo
500 req/s x 500 ms de latência = 250 pedidos em andamento ao mesmo tempo
```

Usos práticos:

- **Dimensionar conexões e threads:** se há em média 250 pedidos em andamento e cada servidor atende 50 por vez, você precisa de pelo menos 5 servidores (com folga, mais).
- **Entender o efeito da lentidão:** se a latência dobra de 50 ms para 100 ms com o mesmo tráfego, o número de pedidos em andamento também dobra. Isso consome memória e conexões, e é como uma lentidão vira queda.
- **Tamanho de pools:** o pool de conexões ao banco deve ser coerente com λ × W das consultas.

### O que se espera de cada nível

**Júnior:** diferencia latência de throughput, conhece a ordem de grandeza (RAM, SSD, rede, disco) e sabe por que a média engana. **Pleno:** usa p95/p99 como métrica, faz estimativas com a lei de Little e identifica onde está o tempo. **Sênior:** raciocina sobre a cauda, entende como fan-out, filas e retries amplificam a latência, e projeta para o pior caso, não para a média.

## Na prática

### Sem código

1. Abra o DevTools (F12) em qualquer site, aba Network, e recarregue a página. Olhe a coluna **Time** e, ao clicar em um pedido, a aba **Timing**. Veja como o tempo se divide em espera pelo servidor, download e conexão.
2. Recarregue 10 vezes e anote o tempo total de cada carregamento. Ordene os valores. A mediana é o p50, e o maior é próximo do p90. Você vai notar que quase sempre há um valor bem pior que os demais: a sua cauda.
3. Experimento de papel: use a escala humana da tabela. Se um acesso à RAM dura 100 segundos, quantos dias dura uma ida e volta no datacenter? E quantos anos uma ida à Europa e volta? Confira com a tabela.

### Com código

Os blocos de código ao longo do texto (percentis, cauda e lei de Little) são simulações autocontidas. Para medir algo real, este script mede a latência de um pedido HTTP várias vezes e calcula p50, p95 e p99.

> ⚠ Precisa de acesso à internet e do pacote `requests`. Código conferido, mas não executado contra um site real.

```python
import time, statistics, requests   # pip install requests

URL = "https://example.com"
tempos = []
for _ in range(50):
    ini = time.perf_counter()
    requests.get(URL, timeout=5)
    tempos.append((time.perf_counter() - ini) * 1000)   # em ms

tempos.sort()
def pct(q): return tempos[min(len(tempos) - 1, int(q / 100 * len(tempos)))]
print(f"média {statistics.mean(tempos):.0f} ms | p50 {pct(50):.0f} | p95 {pct(95):.0f} | p99 {pct(99):.0f}")
```

<mark>Com 50 amostras, o p99 é praticamente o maior valor medido</mark>. Para um p99 confiável, você precisa de centenas ou milhares de amostras.

## Decisões e trade-offs

- **Latência ou throughput:** muitas vezes um sobe à custa do outro. Agrupar pedidos em lote (batching) aumenta o throughput, mas faz cada pedido esperar o lote encher.
- <mark>**Meça percentis, não médias.**</mark> Escolha qual percentil representa a experiência que você quer garantir (p95 para uso geral, p99 ou p99,9 para serviços críticos).
- **Orçamento de latência:** divida a meta (por exemplo, 300 ms) entre as etapas: rede, balanceador, aplicação, banco. Se uma etapa gasta tudo, as outras não têm margem.
- **Reduzir chamadas costuma ganhar de acelerar chamadas:** <mark>cinquenta chamadas de 1 ms perdem para uma única de 5 ms</mark>.

## Erros comuns

- Reportar só a média ou só o p50 e declarar o sistema saudável.
- Calcular a média dos percentis de vários servidores.
- Medir a latência no servidor, sem incluir fila, rede e navegador; o usuário sente o total.
- Esquecer que a lentidão se acumula: com a lei de Little, o dobro da latência é o dobro de pedidos em andamento.

## Resumo para fixar

- Latência é o tempo de cada pedido; throughput é quantos por segundo. São coisas diferentes.
- RAM (100 ns) é milhares de vezes mais rápida que SSD (150 µs) e milhões de vezes mais que ir a outro continente (150 ms).
- Evite ir longe: rede e disco custam muito mais que memória.
- A média esconde a cauda; use p50, p95 e p99, e lembre que o fan-out multiplica a chance de pegar a cauda.
- Lei de Little: pedidos em andamento = taxa de chegada × latência. Serve para dimensionar.

## Para ir além

- **Números atualizados.** A página interativa de Colin Scott projeta os valores por ano, a partir de tendências de hardware, e é útil para ver como as proporções mudam [3].
- **Latência de cauda e hedged requests.** O artigo The Tail at Scale descreve técnicas como enviar o mesmo pedido a duas réplicas e usar a primeira resposta [4].
- **Coordinated omission.** Erro comum em testes de carga: o gerador de carga espera uma resposta lenta antes de enviar o próximo pedido e, sem querer, deixa de registrar a lentidão real.
- **Utilização e filas.** Perto de 100% de uso, a latência explode (a fila cresce de forma não linear). Por isso, como regra de bolso, se dimensiona com folga e não para 100% de uso.

## Como estudar

1. Leia a lista de números [2] e a seção de monitoramento do livro de SRE do Google, na parte sobre a cauda e percentis [1].
2. Decore as ordens de grandeza: RAM 100 ns, SSD 100 µs, datacenter 500 µs, disco 10 ms, continente 100 ms.
3. Exercício: uma página do seu produto faz 8 consultas ao banco em sequência, cada uma de 5 ms, mais uma chamada a uma API de 80 ms. Qual a latência total? Resultado esperado: 8 × 5 + 80 = 120 ms. Agora suponha que as 8 consultas possam ser paralelas: 5 + 80 = 85 ms. E com 200 req/s, quantos pedidos em andamento (lei de Little, usando 120 ms)? Resultado: 200 × 0,12 = 24.
4. Rode a simulação de percentis e mude a fração de pedidos lentos de 2% para 0,5%. Observe o que acontece com a média, o p95 e o p99.

## Vídeos para estudar

- **"Latency Numbers Programmer Should Know: Crash Course System Design #1"**, canal ByteByteGo, cerca de 6 minutos, em inglês. Apresenta os números e a intuição por trás deles, com desenhos. https://www.youtube.com/watch?v=FqR5vESuKe0
- **"Latency Numbers Every Programmer Should Know - 1000x slow-down"**, canal Gaurav Sen, cerca de 6 minutos, em inglês. Outra explicação da lista, boa para fixar as proporções. https://www.youtube.com/watch?v=4JSN0VpEv2I
- **"Percentile Tail Latency Explained (95%, 99%) Monitor Backend performance with this metric"**, canal Hussein Nasser, cerca de 6 minutos, em inglês. Explica percentis e latência de cauda para quem monitora serviços. https://www.youtube.com/watch?v=3JdQOExKtUY
- **"Percentis explicados: por que P95 e P99 importam mais que a média"**, canal Bits Conceituais, cerca de 7 minutos, em português. Introdução em português aos percentis. https://www.youtube.com/watch?v=yOV_xAmcs4I

## Conecta com

- [O que é system design](01-o-que-e-system-design.md): usa esses números nas estimativas de guardanapo.
- [Caminho de uma requisição](02-caminho-de-uma-requisicao.md): onde o tempo de um pedido é gasto, etapa por etapa.
- [Bancos de dados](04-bancos-de-dados.md): por que índices evitam leituras caras de disco.
- [Cache](05-cache.md): a aplicação direta do abismo entre memória e disco.
- [Escalabilidade](06-escalabilidade.md): throughput cresce com servidores, latência não.
- [Observabilidade e SLOs](../02-pleno/10-observabilidade-e-slos.md): percentis como metas.
- [Observabilidade em apps de IA](../../07-producao/01-observabilidade.md): medir latência e custo de chamadas a modelos.

## Fontes

1. "Monitoring Distributed Systems", Google SRE Book (seção sobre cauda e percentis). https://sre.google/sre-book/monitoring-distributed-systems/
2. "Latency Numbers Every Programmer Should Know", gist de Jonas Bonér (Jeff Dean, Peter Norvig). https://gist.github.com/jboner/2841832
3. "Numbers Every Programmer Should Know By Year", Colin Scott. https://colin-scott.github.io/personal_website/research/interactive_latency.html
4. Dean, J. e Barroso, L. A., "The Tail at Scale", Communications of the ACM, 2013. https://research.google/pubs/the-tail-at-scale/
5. "Little's law", Wikipédia. https://en.wikipedia.org/wiki/Little%27s_law
6. Designing Data-Intensive Applications, Martin Kleppmann (capítulo 1, descrição de carga e desempenho, percentis). https://dataintensive.net/
