---
titulo: "O que é system design"
etapa: 01 · Júnior
ordem: 1
resumo: "System design é decidir quais peças um sistema tem e como elas se combinam para cumprir requisitos reais; começa por perguntas e contas simples, não por tecnologias."
tempo_leitura: "14 min"
atualizado_em: 2026-11-29
video: videos/system-design/01-junior/o-que-e-system-design.mp4
---

## Em um parágrafo

System design é o planejamento de um sistema de software antes (e enquanto) ele é construído: <mark>quais peças existem, o que cada uma faz e como elas conversam</mark> para atender o que as pessoas precisam. A analogia é a planta de uma casa. Antes de assentar o primeiro tijolo, o arquiteto pergunta quantas pessoas moram ali, se há cadeirante, se vai ter piscina, e só depois desenha. Uma casa de praia para dois e um prédio de 200 apartamentos usam os mesmos materiais, mas têm desenhos completamente diferentes. Com software é igual: o mesmo "cadastro de usuários" tem um desenho para 1 mil pessoas e outro para 100 milhões.

## Por que isso importa

A maior parte dos problemas graves de sistemas não vem de um bug numa linha de código. <mark>Vem de uma decisão de desenho tomada cedo, quando era barata de mudar, e descoberta tarde</mark>, quando já custa meses de trabalho.

Exemplos reais do dia a dia. Uma loja online lança uma promoção e o site cai porque todos os acessos batem num único servidor. Um app guarda fotos de usuários dentro do banco de dados e, dois anos depois, o banco tem 2 TB e cada backup leva uma noite inteira. Um sistema de pagamento cobra duas vezes o mesmo cliente porque ninguém pensou no que acontece quando a rede falha no meio de uma operação. Em todos os casos, o código estava "certo". O desenho é que não previa a realidade.

Pensar em desenho serve também para o contrário: não construir demais. Um site de uma padaria com 200 pedidos por semana não precisa de Kubernetes, fila de mensagens e três regiões. A regra de ouro é <mark>desenhar para o tamanho real do problema, com folga para crescer</mark>, e não para o problema do Google.

## Como funciona

### O que é um "sistema" nesta trilha

Um sistema, aqui, é um conjunto de programas e máquinas que, juntos, entregam um serviço: um app de mensagens, uma loja, um encurtador de links. Ele costuma ter alguns tipos de peças:

- **Clientes**: o app no celular, o navegador.
- **Servidores de aplicação**: programas que executam a lógica ("calcule o frete", "registre o pedido").
- **Armazenamento**: bancos de dados, arquivos.
- **Peças de apoio**: cache (memória rápida), filas, balanceadores, e assim por diante.

System design é decidir quais dessas peças usar, quantas, e como ligá-las. Cada tópico desta etapa apresenta uma dessas peças.

### Passo 1: entender o que se pede (requisitos)

Todo pedido de sistema começa vago: "faça um encurtador de URL". Antes de desenhar, você transforma a frase em **requisitos**, que são as coisas que o sistema precisa fazer e as qualidades que precisa ter. Eles se dividem em dois tipos.

**Requisitos funcionais** dizem o que o sistema faz. São verbos. Para o encurtador:

- O usuário cola uma URL longa e recebe uma curta.
- Quem abre a URL curta é levado à URL longa.
- (Opcional) O usuário escolhe um apelido e vê quantos cliques recebeu.

**Requisitos não funcionais** dizem como bem o sistema faz. São adjetivos e números. Os mais comuns:

| Qualidade | Pergunta que ela responde | Exemplo para o encurtador |
| --- | --- | --- |
| Latência | Quanto tempo leva cada resposta? | Redirecionar em menos de 100 ms para a maioria dos acessos |
| Throughput (vazão) | Quantos pedidos por segundo? | 4 mil redirecionamentos por segundo |
| Disponibilidade | Que fração do tempo o sistema está no ar? | 99,9% |
| Durabilidade | Os dados sobrevivem a falhas? | Nenhum link criado pode ser perdido |
| Consistência | Todos veem o mesmo dado ao mesmo tempo? | Um link recém-criado funciona imediatamente |
| Custo | Quanto pode custar? | Cabe em R$ 5 mil por mês |

A tradução clássica: <mark>funcionais dizem o que construir; não funcionais dizem como construir, e são eles que mais mudam o desenho</mark>. Um chat precisa entregar a mensagem (funcional), mas se ela chega em 100 ms ou em 10 segundos (não funcional) muda toda a arquitetura.

Um detalhe importante: os requisitos têm tamanho. "Muitos usuários" não ajuda. "10 milhões de usuários ativos por mês" ajuda. Por isso o passo 2 existe.

### Passo 2: estimativas de capacidade ("de guardanapo")

Estimativa de guardanapo (back-of-the-envelope, em inglês) é <mark>uma conta rápida, com números redondos, para descobrir a ordem de grandeza do problema</mark>. Não busca precisão. Busca responder: "é 10, 10 mil ou 10 milhões?". Essa diferença decide se um banco de dados em um servidor resolve ou se você precisa de dezenas de máquinas.

Vamos fazer a conta para o encurtador, em quatro passos.

**1. Defina o volume de escrita.** Suponha 100 milhões de URLs novas por mês.

**2. Converta para por segundo.** Um mês tem cerca de 2,6 milhões de segundos (30 dias × 24 h × 3.600 s). Então 100.000.000 ÷ 2.600.000 ≈ **39 escritas por segundo**. É pouco. Qualquer banco comum aguenta.

**3. Estime a leitura.** Encurtadores são lidos muito mais do que escritos. Suponha 100 cliques para cada URL criada. São 39 × 100 ≈ **3.900 leituras por segundo** na média. E tráfego tem picos: use 3 vezes a média como regra de bolso, o que dá cerca de **11.600 leituras por segundo no pico**. Esse número já pede cuidado (cache, várias cópias do servidor).

**4. Estime o armazenamento.** Cada registro (URL longa, código curto, datas) ocupa uns 500 bytes. Em 1 ano: 100 milhões × 12 × 500 bytes = 600 GB. Em 5 anos: cerca de 3 TB. Cabe em um disco grande, mas é bom já pensar em dividir os dados no futuro.

O que essas contas disseram, sem escrever uma linha de sistema: escrever é fácil, ler é o desafio (proporção 100 para 1), e o volume de dados é moderado. Já dá para começar a desenhar com foco em leitura rápida.

![Conta de guardanapo do encurtador de URLs: 100 milhões de URLs por mês divididos por 2,6 milhões de segundos dão cerca de 39 escritas por segundo; vezes 100 cliques dão 3.900 leituras por segundo, e vezes 3 de pico dão cerca de 11.600 leituras por segundo (em dourado); 100 milhões por 12 meses por 500 bytes dão cerca de 600 GB por ano, e cerca de 3 TB em 5 anos. Conclusão: o desafio é leitura, não escrita.](./img/estimativa-encurtador.png)

### Números úteis para a conta

Algumas aproximações que ajudam a fazer essas contas de cabeça:

- 1 dia tem cerca de 86 mil segundos (arredonde para 100 mil, se for só para ordem de grandeza).
- 1 mês tem cerca de 2,6 milhões de segundos.
- 1 milhão de pedidos por dia dá cerca de 12 por segundo. É contraintuitivo: um número grande por dia vira um número pequeno por segundo.
- 1 KB = mil bytes, 1 MB = mil KB, 1 GB = mil MB, 1 TB = mil GB (aqui usamos base 10 para facilitar).

Os tempos de cada operação (ler da memória, do disco, atravessar uma rede) são tema do tópico [Números de latência](08-numeros-de-latencia.md).

### Disponibilidade e os "noves"

Quando alguém diz "99,9% de disponibilidade", quer dizer que o sistema fica fora do ar, no máximo, 0,1% do tempo. Faça a conta em minutos por ano:

| Disponibilidade | Fora do ar por ano |
| --- | --- |
| 99% | cerca de 5.256 min (3,65 dias) |
| 99,9% | cerca de 526 min (8,8 horas) |
| 99,99% | cerca de 53 min |
| 99,999% | cerca de 5,3 min |

Cada "nove" a mais é muito mais caro: exige redundância, automação de falhas e operação 24 horas. Por isso a pergunta "qual disponibilidade precisamos?" faz parte dos requisitos. Um blog pessoal vive bem com 99%. Um sistema de pagamentos pede bem mais. O tema volta com mais profundidade em [Observabilidade e SLOs](../02-pleno/10-observabilidade-e-slos.md).

### Passo 3: um desenho simples primeiro

Com requisitos e números, desenhe a versão mais simples que poderia funcionar: um cliente, um servidor, um banco. Pergunte, para cada requisito não funcional: "essa versão aguenta?". Se o pico é 11.600 leituras por segundo e um servidor aguenta, digamos, 1 mil, você já sabe que precisa de várias cópias e de um balanceador. Se cada leitura vai ao banco e o banco aguenta 5 mil por segundo, precisa de cache.

Cada gargalo identificado gera um componente novo. É assim que o desenho cresce de forma justificada, e não porque "todo mundo usa Kafka".

### Passo 4: aprofundar e discutir trade-offs

**Trade-off** significa que ganhar uma coisa custa outra. Quase toda decisão de desenho é trade-off: cache acelera leituras, mas pode mostrar dado velho. Vários servidores dão disponibilidade, mas complicam a consistência. Em system design, não existe "a resposta certa", existe "a escolha mais adequada aos requisitos, e o preço dela".

Uma boa discussão de desenho diz: "escolho X porque o requisito Y pede; o custo é Z; se Y mudar para W, eu revisaria". Essa frase vale mais que o nome de qualquer tecnologia.

### Um roteiro de abordagem

Resumindo os passos acima em um roteiro que serve tanto no trabalho quanto numa entrevista:

1. **Esclareça o escopo.** Pergunte o que entra e o que fica de fora. Liste os requisitos funcionais.
2. **Defina os requisitos não funcionais** com números: latência, disponibilidade, volume.
3. **Estime capacidade**: requisições por segundo, armazenamento, banda.
4. **Defina a API e o modelo de dados**: quais operações existem e que dados guardar.
5. **Desenhe o alto nível**: caixas e setas, a versão mais simples.
6. **Aprofunde nos gargalos**: onde o sistema quebra primeiro? Cache, balanceador, divisão de dados.
7. **Discuta trade-offs e evolução**: o que mudaria com 10 vezes mais tráfego? E se uma peça cair?

Os estudos de caso desta trilha seguem exatamente esse roteiro; veja o [Encurtador de URL](../04-estudos-de-caso/01-encurtador-de-url.md).

## Na prática

### Sem código

Faça uma estimativa de guardanapo com papel e caneta (ou uma planilha) para um app de mensagens com 1 milhão de usuários ativos por dia. Suponha que cada pessoa envia 40 mensagens por dia e cada mensagem ocupa 200 bytes.

1. Quantas mensagens por dia? 1 milhão × 40 = 40 milhões.
2. Quantas por segundo? 40 milhões ÷ 86 mil ≈ 465 por segundo (média).
3. Quanto de armazenamento por dia? 40 milhões × 200 bytes = 8 GB. Por ano: cerca de 2,9 TB.

O que observar: <mark>465 mensagens por segundo é um número pequeno, que um servidor comum aguenta</mark>. O que pesa é guardar 2,9 TB por ano e entregar cada mensagem em tempo real. Agora troque 1 milhão por 100 milhões de usuários e refaça: os números mudam por um fator de 100, e o desenho deixa de caber numa máquina. Esse exercício é o coração do tópico: o desenho depende do tamanho.

Outro exercício, mais leve: escolha um app que você usa (por exemplo, um app de entrega) e liste cinco requisitos funcionais e cinco não funcionais que você imagina que ele tem. Pergunte-se, para cada um, quanto custaria garantir.

### Com código

O código abaixo faz a conta de guardanapo do encurtador e a tabela de disponibilidade. Ele só usa a biblioteca padrão do Python e, ao rodar, imprime os números que você viu acima. Vale transformá-lo em uma "calculadora" que você reaproveita trocando os valores.

```python
# Estimativa "de guardanapo" para um encurtador de URL
novas_por_mes = 100_000_000          # 100 milhões de URLs novas por mês
leituras_por_escrita = 100           # 100 cliques para cada URL criada
segundos_mes = 30 * 24 * 3600        # ~2,6 milhões de segundos

escritas_s = novas_por_mes / segundos_mes
leituras_s = escritas_s * leituras_por_escrita
pico_s = leituras_s * 3              # pico = 3x a média

bytes_por_url = 500                  # URL longa + curta + metadados
armazenamento_ano_gb = novas_por_mes * 12 * bytes_por_url / 1e9
armazenamento_5anos_tb = armazenamento_ano_gb * 5 / 1000

print(f"escritas/s (média):  {escritas_s:,.0f}")
print(f"leituras/s (média):  {leituras_s:,.0f}")
print(f"leituras/s (pico):   {pico_s:,.0f}")
print(f"armazenamento/ano:   {armazenamento_ano_gb:,.0f} GB")
print(f"armazenamento 5 anos: {armazenamento_5anos_tb:,.1f} TB")

# Disponibilidade: quanto tempo fora do ar cada "nove" permite por ano
for nines in ["99%", "99.9%", "99.99%", "99.999%"]:
    d = 1 - float(nines.strip("%")) / 100
    print(f"{nines:>8}: {d*365*24*60:,.1f} min/ano")
```

Saída:

```
escritas/s (média):  39
leituras/s (média):  3,858
leituras/s (pico):   11,574
armazenamento/ano:   600 GB
armazenamento 5 anos: 3.0 TB
     99%: 5,256.0 min/ano
   99.9%: 525.6 min/ano
  99.99%: 52.6 min/ano
 99.999%: 5.3 min/ano
```

Perceba que a leitura por segundo (3.858) já sai exata da conta, enquanto no texto arredondamos para 3.900. Em estimativas de guardanapo, o arredondamento é permitido: o que importa é a ordem de grandeza.

## Decisões e trade-offs

- **Quanto detalhe dar à estimativa?** O suficiente para decidir. Se a conta dá 40 escritas por segundo, não importa se são 39 ou 45. Se der 400 mil, você precisa pensar diferente.
- **Desenhar para hoje ou para o futuro?** Desenhe para cerca de 10 vezes o tamanho atual, e deixe o caminho de crescimento claro. Mais que isso costuma ser desperdício; menos, retrabalho.
- **Simples ou "profissional"?** Comece simples. Um banco, um servidor e um cache cobrem muito mais sistemas do que se imagina. <mark>Cada peça nova é mais uma coisa para operar, monitorar e que pode quebrar</mark>.
- **O que se espera de cada nível?** Júnior: levantar requisitos e fazer a conta de guardanapo com ajuda. Pleno: conduzir o roteiro sozinho e justificar as escolhas. Sênior: questionar os requisitos (às vezes o requisito é o problema), propor a solução mais barata que cumpre o essencial e prever o que muda com o crescimento.
- **Escolher tecnologia cedo?** Adie. Primeiro decida o que a peça precisa fazer ("um armazenamento chave-valor com leitura em menos de 5 ms"); só depois escolha a ferramenta.

## Erros comuns

- Pular direto para as caixas e setas sem perguntar o que o sistema precisa fazer.
- Requisitos sem número: "rápido", "escalável", "disponível".
- Esquecer que tráfego tem pico e que a média engana.
- Fazer a conta em "por dia" e tomar decisões em "por segundo", ou o contrário.
- Escolher tecnologia por moda e justificar com "a empresa X usa".
- Tratar o desenho como definitivo. Sistemas evoluem; <mark>um bom desenho diz o que mudar quando o número mudar</mark>.
- Confundir estimativa com promessa: o número serve para decidir a direção, não para ser exato.

## Resumo para fixar

- System design é escolher peças e conexões a partir de requisitos, não de tecnologias.
- Requisitos funcionais dizem o que o sistema faz; os não funcionais (latência, vazão, disponibilidade, durabilidade, custo) dizem o quão bem, e mais influenciam o desenho.
- A conta de guardanapo transforma "muitos usuários" em requisições por segundo e bytes, e mostra onde está o desafio.
- Comece pelo desenho mais simples e adicione uma peça apenas quando um número mostrar um gargalo.
- Toda decisão é um trade-off: sempre diga o que se ganha e o que se paga.

## Para ir além

- **Leitura versus escrita.** A proporção entre elas guia quase tudo. Sistemas com muita leitura se beneficiam de cache e réplicas; os com muita escrita precisam pensar em dividir os dados.
- **Confiabilidade, escalabilidade e manutenibilidade.** O livro de Kleppmann organiza os objetivos de um sistema de dados nesses três eixos, que ajudam a pensar além da velocidade [2].
- **Percentis em vez de média.** Requisitos de latência costumam ser dados em p99 ("99% das respostas em menos de 200 ms"). O tópico de números de latência aprofunda.
- **SLI, SLO e SLA.** Formas de transformar requisitos não funcionais em metas medidas e acordos. O livro de SRE do Google tem um capítulo dedicado [3].
- **Documento de design.** Em empresas, o desenho vira um texto curto com contexto, requisitos, alternativas e decisão, revisado por colegas antes de codar. Veja o tópico [Trade-offs e entrevista](../03-senior/08-trade-offs-e-entrevista.md).

## Como estudar

1. Leia o capítulo introdutório do System Design Primer, que dá o roteiro e as perguntas iniciais [1].
2. Leia o início do capítulo 1 de Kleppmann sobre confiabilidade, escalabilidade e manutenibilidade [2].
3. Exercício: pegue um app que você usa (um serviço de streaming, um app de transporte) e escreva, em meia página, requisitos funcionais, requisitos não funcionais com números chutados e uma estimativa de requisições por segundo. Resultado esperado: um quadro com 5 funcionais, 5 não funcionais e 3 contas, que mostre onde está o gargalo.
4. Rode o script de estimativa deste tópico trocando os parâmetros (por exemplo, 1 bilhão de URLs por mês) e veja em que ponto o problema deixa de caber em um servidor.

## Vídeos para estudar

- **"8 Most Important System Design Concepts You Should Know"**, canal ByteByteGo, cerca de 6 minutos, em inglês. Apanhado visual dos conceitos que aparecem em toda conversa de desenho; serve como primeira visão geral. https://www.youtube.com/watch?v=BTjxUS_PylA
- **"System Design Course – APIs, Databases, Caching, CDNs, Load Balancing & Production Infra"**, canal freeCodeCamp.org, cerca de 125 minutos, em inglês. Curso longo e gratuito; serve para quem quer uma imersão contínua depois de ler os tópicos desta etapa. https://www.youtube.com/watch?v=C842vFY5kRo

## Conecta com

- [O caminho de uma requisição](02-caminho-de-uma-requisicao.md): a primeira peça do desenho, vista por dentro.
- [Escalabilidade](06-escalabilidade.md): o que fazer quando a conta de guardanapo dá um número grande.
- [Números de latência](08-numeros-de-latencia.md): os tempos que alimentam as estimativas.
- [Observabilidade e SLOs](../02-pleno/10-observabilidade-e-slos.md): como medir os requisitos não funcionais depois de construir.
- [Encurtador de URL](../04-estudos-de-caso/01-encurtador-de-url.md): o exemplo deste tópico, desenhado por completo.
- [Rate limits em apps de IA](../../07-producao/03-rate-limits.md): requisitos de capacidade aplicados a um sistema com IA.

## Fontes

1. "System Design Primer", Donne Martin. https://github.com/donnemartin/system-design-primer
2. "Designing Data-Intensive Applications", Martin Kleppmann, O'Reilly, capítulo 1. https://dataintensive.net/
3. "Service Level Objectives", Site Reliability Engineering, Google. https://sre.google/sre-book/service-level-objectives/
4. "Web API design best practices", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design
5. ByteByteGo, material de system design de Alex Xu. https://bytebytego.com/
6. "Choose a data store", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/data-store-decision-tree
