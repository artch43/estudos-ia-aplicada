---
titulo: "Estudo de caso: feed de rede social"
etapa: 04 · Estudos de caso
ordem: 2
resumo: "Como desenhar o feed de uma rede social: fan-out na escrita contra fan-out na leitura, o problema das celebridades, caixas de entrada em cache e ranking em duas etapas."
tempo_leitura: "15 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

O feed é o jornal personalizado que cada pessoa recebe ao abrir o app. Imagine uma banca com 100 milhões de assinantes, cada um querendo um jornal só com o que seus amigos publicaram. Há duas formas de montar. Na **escrita**, assim que alguém publica, o sistema entrega uma cópia na caixa de correio de cada seguidor; abrir o feed é só pegar a caixa. Na **leitura**, nada é entregue antes; quando você abre o app, o sistema sai buscando as publicações de todos que você segue e monta o jornal na hora. A primeira torna a leitura rápida e a escrita cara; a segunda, o contrário. O difícil é que as contas reais não são parecidas: a maioria tem poucas centenas de seguidores e algumas têm milhões.

## Por que isso importa

É o caso avançado da etapa porque o problema não é o tamanho, é a **forma** dos dados. Em um encurtador, os acessos se espalham de modo razoavelmente previsível. Em uma rede social, a distribuição é extremamente desigual, e um único "post" de uma celebridade pode gerar mais trabalho que um milhão de posts comuns.

Martin Kleppmann usa exatamente este caso (a linha do tempo do Twitter) no capítulo 1 do livro "Designing Data-Intensive Applications" para ensinar a ideia de **carga** e **parâmetros de carga**: o número que descreve o que realmente pressiona o sistema. Ali, o número decisivo não é "quantos tweets por segundo", e sim "quantos seguidores cada autor tem" [1]. Você vai usar aqui peças de quase todas as etapas: [cache](../01-junior/05-cache.md), [filas](../02-pleno/04-filas-e-eventos.md), [particionamento](../02-pleno/02-particionamento.md), [CDN](../02-pleno/08-armazenamento-de-objetos-e-cdn.md) e [resiliência](../03-senior/04-resiliencia.md).

## 1. Requisitos

**Funcionais:**

- Publicar um post (texto, com imagem ou vídeo opcional).
- Seguir e deixar de seguir outra conta.
- Ver o **feed inicial** (home): posts das contas que sigo, com os mais relevantes e recentes primeiro, paginado.
- Ver o perfil de alguém: só os posts daquela conta, do mais novo ao mais antigo.
- Fora do escopo: comentários, curtidas e notificações (só entram como sinais de ranking), busca, mensagens diretas, anúncios.

**Não funcionais** (valores propostos, que você negocia com o produto):

- **Abrir o feed é rápido:** p99 abaixo de 500 ms. (Percentis em [Números de latência](../01-junior/08-numeros-de-latencia.md).)
- **Frescor:** um post novo aparece no feed dos seguidores em poucos segundos, não em minutos.
- **Disponibilidade alta na leitura.** Mostrar um feed ligeiramente velho é melhor do que mostrar erro. Isso é uma escolha de consistência: aceitamos **consistência eventual** para o feed dos outros ([CAP e consistência](../02-pleno/03-cap-e-consistencia.md)), mas o autor deve ver o próprio post imediatamente ([read-your-writes](../02-pleno/01-replicacao.md)).
- **Tolerar picos:** um evento global (final de Copa) multiplica a carga por vários.

## 2. Estimativas, com conta

Premissas (declaradas, chutes informados):

- **100 milhões de usuários ativos por dia** (DAU).
- Cada um abre o feed **10 vezes por dia**.
- **20 milhões de posts novos por dia** (1 post a cada 5 usuários ativos).
- Cada conta tem em média **200 seguidores**; segue em média 200 contas.
- Um dia tem 86.400 segundos.

**Leituras de feed.** 100 milhões x 10 = 1 bilhão por dia. 1.000.000.000 / 86.400 ≈ **12.000 por segundo** em média, **35.000** no pico (3x).

**Posts novos.** 20 milhões / 86.400 ≈ **230 por segundo**, pico em torno de 700.

Repare: o feed é **50 vezes** mais lido que escrito (12.000 / 230). Sistemas assim se beneficiam de gastar trabalho na escrita para economizar na leitura. Mas calcule o custo antes de aceitar.

**Custo do fan-out na escrita.** Cada post é copiado para a caixa de cada seguidor: 20 milhões x 200 = **4 bilhões de entregas por dia**, cerca de **46.000 gravações por segundo**. É bem mais que os 230 posts por segundo, mas são gravações pequenas e em lote.

**Custo do fan-out na leitura.** Cada abertura de feed consulta as 200 contas seguidas: 12.000 x 200 = **2,4 milhões de consultas por segundo**. É bem pior, e também aumenta a latência: o p99 depende da consulta mais lenta entre 200.

**Armazenamento.** Um post tem cerca de 1 KB de metadados: 20 milhões x 1 KB = 20 GB por dia, ou **7 TB por ano** (as imagens e vídeos ficam à parte, em armazenamento de objetos). A caixa de entrada guarda só IDs (8 bytes cada) dos últimos 800 posts: 100 milhões x 800 x 8 B = **640 GB**, que cabe em memória em um cluster de Redis com algumas dezenas de máquinas.

**O caso das celebridades.** Uma conta com 10 milhões de seguidores publica um post. No fan-out na escrita, são 10 milhões de gravações para um único post. Se o sistema aguenta 50.000 gravações por segundo, só esse post leva **200 segundos** para chegar a todos. Com 10 celebridades postando na mesma hora, é uma tempestade.

A conta nos diz: o fan-out na escrita é bom para a maioria e ruim para uma minoria que causa a maior parte do custo. Já temos a pista do desenho final.

## 3. API

```
POST /api/v1/posts
Body: { "texto": "...", "midia_ids": ["m123"] }
Resposta 201: { "post_id": "1893234912331", "criado_em": "..." }

POST   /api/v1/seguindo/{usuario_id}      (seguir)
DELETE /api/v1/seguindo/{usuario_id}      (deixar de seguir)

GET /api/v1/feed?cursor=<opaco>&limite=20
Resposta 200: { "posts": [...], "proximo_cursor": "abc..." }

GET /api/v1/usuarios/{id}/posts?cursor=...&limite=20
```

Três pontos.

**Paginação por cursor.** O feed não usa `?pagina=2`: enquanto você lê, novos posts entram no topo, e a página 2 mostraria itens repetidos. O cursor marca "continue a partir deste ponto". Veja [APIs](../01-junior/03-apis.md).

**Mídia à parte.** O cliente sobe a imagem direto para o armazenamento de objetos (URL pré-assinada) e envia só o ID no post. O servidor nunca carrega arquivos grandes. Veja [Armazenamento de objetos e CDN](../02-pleno/08-armazenamento-de-objetos-e-cdn.md).

**IDs ordenáveis no tempo.** O `post_id` embute a hora de criação em seus bits mais altos (a ideia do gerador Snowflake, popular desde o Twitter: tempo + máquina + sequência). Assim, ordenar por ID é ordenar por tempo, sem coluna extra nem índice.

## 4. Modelo de dados

Quatro entidades, com acessos bem diferentes (veja [Bancos de dados](../01-junior/04-bancos-de-dados.md)):

| Entidade | Acesso típico | Onde guardar |
| --- | --- | --- |
| Post: `post_id`, `autor_id`, `texto`, `midia`, `criado_em` | Por `post_id` (buscar muitos de uma vez) e por `autor_id` | Banco particionado por `autor_id`, ou chave-valor |
| Grafo social: `(seguidor_id, seguido_id)` | "Quem sigo?" e "Quem me segue?" | Duas tabelas, particionadas por `seguidor_id` e por `seguido_id` |
| Caixa de entrada (inbox) do feed: lista de `post_id` por usuário | Ler os 50 mais novos; inserir no topo | Cache em memória (Redis), com cópia em disco opcional |
| Mídia | Por ID, leitura pesada | Armazenamento de objetos + CDN |

A caixa guarda **IDs**, não posts inteiros: com cópias, apagar um post exigiria alterar milhões de caixas. Com IDs, o post fica em um só lugar e a leitura faz uma busca em lote.

A caixa de entrada é uma lista ou conjunto ordenado: o Redis tem exatamente esses tipos (listas e sorted sets), com inserção e leitura de faixas em tempo constante ou logarítmico [2]. Cada usuário tem uma chave `feed:<usuario_id>`, truncada nos últimos 800 itens.

O grafo social precisa responder às duas direções. Quando alguém posta, precisamos de "todos os seguidores de A" (para entregar). Quando alguém abre o feed, precisamos de "todos que o usuário segue" (para o caso das celebridades, veja adiante). Por isso duas tabelas espelhadas.

## 5. Desenho de alto nível

Começamos pelo desenho híbrido que as contas apontam. Há dois caminhos.

**Caminho de escrita (publicar):**

1. O cliente chama `POST /posts`. O servidor grava o post no banco de posts e devolve 201 (o autor já vê o seu post).
2. O servidor publica um evento "post criado" em uma **fila** ([Filas e eventos](../02-pleno/04-filas-e-eventos.md)). A resposta ao autor não espera o fan-out.
3. Trabalhadores (fan-out workers) consomem o evento. Se o autor tem **menos de um limite de seguidores** (por exemplo, 100 mil), eles buscam a lista de seguidores e inserem o `post_id` na caixa de entrada de cada um, em lotes.
4. Se o autor tem **mais do que o limite** (celebridade), os trabalhadores **não fazem nada**: o post fica só no banco de posts.

**Caminho de leitura (abrir o feed):**

1. O cliente chama `GET /feed`. O servidor lê a caixa de entrada do usuário no cache (IDs prontos).
2. Busca também os posts recentes das celebridades que o usuário segue (ele segue poucas, digamos 3 de 200) direto do banco ou de um cache de "posts de celebridade".
3. Mescla as duas listas.
4. Aplica o ranking (seção 6) e devolve os 20 primeiros.
5. Busca em lote o conteúdo dos posts por ID e as URLs de mídia (via CDN).

<!-- diagrama: feed-alto-nivel — dois caminhos lado a lado. ESCRITA: Cliente -> Servidor de posts -> Banco de posts (7 TB/ano) e, em paralelo, Fila "post criado" -> Fan-out workers -> Caixas de entrada no Redis (640 GB). Uma bifurcação nos workers rotulada "autor com menos de 100 mil seguidores: push para cada seguidor" e "celebridade: não faz push", esta em tracejado. LEITURA: Cliente -> Servidor de feed -> lê Caixa de entrada (Redis) + posts recentes das celebridades seguidas (banco/cache), seta "mescla" -> Ranking -> resposta com 20 itens -> busca de conteúdo por ID e mídia pela CDN. A mescla das duas fontes fica destacada em dourado, com a nota "o híbrido: push para a maioria, pull para celebridades". -->

Essa combinação evita o pior dos dois mundos. A tabela resume:

| Estratégia | Custo por post | Custo por abertura de feed | Problema |
| --- | --- | --- | --- |
| Fan-out na escrita (push) | Alto, proporcional aos seguidores | Muito baixo | Celebridades: 10 milhões de gravações por post; trabalho desperdiçado para quem nunca abre o app |
| Fan-out na leitura (pull) | Mínimo | Alto, proporcional a quantas contas você segue | 2,4 milhões de consultas por segundo; latência fica refém da consulta mais lenta |
| Híbrido | Baixo (só contas comuns fazem push) | Baixo, mais uma busca pequena de celebridades | Mais complexidade, e um limite a calibrar |

## 6. Aprofundamentos e gargalos

### O limite de celebridade, com números

<!-- diagrama: feed-push-contra-pull — três colunas comparando as estratégias, cada uma com o post de uma celebridade de 10 milhões de seguidores e o de uma conta comum de 200. PUSH: uma seta de 1 post para 10.000.000 caixas de entrada (para a celebridade) e para 200 caixas (comum), selo "leitura: 1 consulta". PULL: seta de cada feed aberto para 200 contas seguidas, selo "leitura: 200 consultas, 2,4 milhões por segundo". HÍBRIDO (destacado em dourado): conta comum com push de 200 gravações, celebridade sem push e lida na hora, selo "99,6% menos gravações no exemplo". -->

A simulação mais adiante mede o efeito. Com 1.000 posts em um minuto, sendo 1% de celebridades com 5 milhões de seguidores e o resto com cerca de 200, o push puro faz mais de 50 milhões de gravações; o híbrido, menos de 200 mil. É uma redução de 99,6%. Na prática, o corte fica em algum ponto entre milhares e centenas de milhares de seguidores, ajustado olhando custo e latência reais.

### Usuários inativos

Entregar posts na caixa de quem não abre o app há 30 dias é desperdício. Entregue apenas para quem esteve ativo recentemente e, quando alguém inativo voltar, **reconstrua** a caixa pelo modo pull (busca nas contas seguidas) uma vez. Isso poupa uma fração grande das 46.000 gravações por segundo.

### Ranking em duas etapas

<!-- diagrama: feed-ranking-em-duas-etapas — funil da esquerda para a direita. Entrada: caixa de entrada (800 IDs) mais posts recentes de 3 celebridades. Etapa 1 "candidatos": cerca de 500 posts. Etapa 2 "ranqueamento por modelo" com os sinais frescor, afinidade, tipo de mídia e engajamento vindos de uma feature store em cache, destacada em dourado. Saída: 20 posts na página 1, com o cursor para a página 2 apontando para uma foto da lista ranqueada guardada por alguns minutos. -->

O feed não é só cronológico. A abordagem comum é em dois estágios.

1. **Geração de candidatos:** juntar os cerca de 500 posts mais recentes da caixa de entrada mais os das celebridades. É barato e já está pronto.
2. **Ranqueamento:** dar uma nota a cada candidato com um modelo (probabilidade de curtir, comentar, tempo de leitura, afinidade com o autor, frescor, tipo de mídia) e devolver os 20 melhores. Os sinais por usuário e por post vêm de um armazenamento rápido (feature store em cache).

O ranking pode ser tão simples quanto "nota = frescor + afinidade" no início, e crescer para um modelo de aprendizado de máquina. O importante para o desenho é que ele opera sobre **centenas** de candidatos, não sobre milhões de posts, e por isso cabe na meta de 500 ms.

A paginação complica com o ranking: se a ordem muda a cada pedido, a página 2 repete itens da 1. A saída é **fixar uma foto** da lista ranqueada no cache por alguns minutos e usar o cursor como posição dentro dela.

### Cache e hot keys

O post de uma celebridade é lido por milhões ao mesmo tempo. Uma única chave no cache vira ponto quente (hot key, veja [Particionamento](../02-pleno/02-particionamento.md)). Soluções: manter cópias da chave em vários nós do cache, com uma pequena sobra de TTL aleatória, e cachear localmente por alguns segundos em cada servidor de aplicação.

### Falhas e atrasos do fan-out

Se os trabalhadores ficarem atrasados (fila crescendo), o feed fica velho, mas não quebra: é o trade-off de disponibilidade que aceitamos. Mitigações: **idempotência** (processar o mesmo evento duas vezes não duplica o ID na caixa, usando um conjunto ordenado em vez de lista), reprocessamento via DLQ, e [load shedding](../03-senior/04-resiliencia.md) (descartar o fan-out para usuários inativos primeiro quando há sobrecarga). Monitore o atraso entre "post criado" e "post na caixa" como um SLI, com um SLO (por exemplo, 99% em até 5 segundos), como descrito em [Observabilidade e SLOs](../02-pleno/10-observabilidade-e-slos.md).

### Apagar, editar e seguir

Como a caixa guarda só IDs, apagar é marcar o post como removido e filtrar na leitura; as caixas se limpam sozinhas. Ao seguir alguém, insira os últimos posts dele na caixa; ao deixar de seguir, o filtro ignora seus IDs.

## 7. Evolução em escala

1. **Fase 1 (centenas de milhares de usuários):** um banco relacional com réplicas, e feed por pull com uma consulta com `JOIN`. Simples e suficiente. Nada de fila nem fan-out.
2. **Fase 2 (milhões):** cache de feed por usuário e fan-out na escrita via fila. Aqui aparecem as caixas de entrada em Redis.
3. **Fase 3 (dezenas de milhões e as primeiras celebridades):** o híbrido, com limite de seguidores. Particionamento do banco de posts por `autor_id` e do grafo por usuário, com [consistent hashing](../02-pleno/02-particionamento.md).
4. **Fase 4 (global):** [multi-região](../03-senior/05-multi-regiao-e-dr.md), com caixas de entrada replicadas por região, CDN para mídia, ranking com modelos mais ricos e testes A/B constantes.

Cada fase só se justifica quando a anterior quebra.

## 8. Trade-offs

| Decisão | Ganha | Paga |
| --- | --- | --- |
| Push para contas comuns | Leitura do feed muito rápida | 46 mil gravações por segundo; trabalho jogado fora para inativos |
| Pull para celebridades | Evita 10 milhões de gravações por post | Leitura um pouco mais lenta e complexa |
| IDs na caixa, não cópias | Apagar e editar é barato | Leitura precisa de busca em lote por ID |
| Consistência eventual no feed | Alta disponibilidade, escala | O feed pode mostrar um post com alguns segundos de atraso |
| Ranking em duas etapas | Latência controlada, relevância | Duas peças para manter e avaliar |
| Cache em memória para caixas | Leitura em microssegundos | 640 GB de RAM e custo; perde-se se não houver cópia |

E se o requisito mudasse? Para ordem estritamente cronológica e instantânea, a consistência mais forte pesa mais e o ranking some. Para um feed de recomendações, o grafo social perde importância e o gargalo vira gerar candidatos por similaridade.

**O que se espera em cada nível:**

- **Pleno:** reconhecer a oposição entre push e pull, fazer as contas e propor o híbrido.
- **Sênior:** quantificar o limite de celebridade, tratar usuários inativos, pensar em hot keys, atraso do fan-out e SLOs, e dizer o que construiria depois.

## Na prática

### Sem código

Abra uma rede social e conte quantas contas você segue. Abra o feed duas vezes, com minutos de intervalo: entraram itens novos no topo? A ordem mudou? Isso é caixa de entrada e ranking em ação. Depois, numa planilha, liste 4 perfis (comum, médio, grande, celebridade) com seguidores e posts por dia e calcule as gravações por dia no push. O resultado esperado é que a coluna da celebridade domina o total mesmo com poucos posts, e é isso que o limite de seguidores resolve.

### Com código

O programa simula 1.000 posts em um minuto (99% de contas comuns com 50 a 350 seguidores, 1% celebridades com 5 milhões) e compara quantas gravações o push puro e o híbrido fazem. Depois monta um feed híbrido a partir de uma caixa de entrada e de posts de celebridades. É autocontido.

```python
import random
random.seed(7)

# 1000 posts em um minuto: 99% de contas comuns (~200 seguidores), 1% de celebridades (5 milhões)
posts = [("comum", random.randint(50, 350)) if random.random() < 0.99 else ("celebridade", 5_000_000)
         for _ in range(1000)]
n_cel = sum(1 for t, _ in posts if t == "celebridade")

push = sum(s for _, s in posts)                       # copia o post para a caixa de cada seguidor
hibrido = sum(s for t, s in posts if t == "comum")    # só contas comuns fazem push
print("posts:", len(posts), "| de celebridades:", n_cel)
print("push puro:  ", f"{push:,}", "gravações na caixa de entrada")
print("híbrido:    ", f"{hibrido:,}", "gravações (celebridades ficam para a hora da leitura)")
print(f"redução: {100*(1-hibrido/push):.1f}%")

# tempo para espalhar UM post de celebridade a 50 mil gravações por segundo
print("1 post de celebridade a 50 mil gravações/s:", 5_000_000/50_000, "s")

# Leitura no híbrido: o usuário segue 200 contas, 3 são celebridades
inbox = [f"post{i}" for i in range(50)]                             # caixa pronta (push)
celebs = {c: [f"c{c}-p{j}" for j in range(5)] for c in range(3)}   # últimos posts de cada celebridade
feed = inbox + [p for c in celebs.values() for p in c]              # mescla na hora da leitura
print("itens no feed antes de ranquear:", len(feed), "(50 da caixa + 15 puxados de 3 celebridades)")
```

Saída real da execução:

```
posts: 1000 | de celebridades: 10
push puro:   50,192,679 gravações na caixa de entrada
híbrido:     192,679 gravações (celebridades ficam para a hora da leitura)
redução: 99.6%
1 post de celebridade a 50 mil gravações/s: 100.0 s
itens no feed antes de ranquear: 65 (50 da caixa + 15 puxados de 3 celebridades)
```

Leia assim: 10 posts de celebridade, ou 1% do total, responderam por 99,6% das gravações no push puro. O custo está quase todo em quem tem mais seguidores. No híbrido, a mesma carga cai para menos de 200 mil gravações, e o preço é uma leitura que junta 65 itens de duas origens (aqui, 50 da caixa e 15 de celebridades) antes do ranking. Os 100 segundos são para um post de 5 milhões a 50 mil gravações por segundo (na seção 2, o exemplo era de 10 milhões, e levava 200).

## Erros comuns

- Escolher push ou pull "para tudo" sem olhar a distribuição de seguidores.
- Guardar cópias inteiras dos posts em cada caixa de entrada.
- Fazer o fan-out de forma síncrona dentro do `POST /posts`, fazendo o autor esperar.
- Paginar por número de página em um feed que muda o tempo todo.
- Tratar o atraso do fan-out como detalhe e não medi-lo.

## Resumo para fixar

- Conta-chave: 12.000 leituras e 230 posts por segundo; push comum gera 46.000 gravações por segundo; pull gera 2,4 milhões de consultas por segundo.
- O parâmetro de carga que decide é a distribuição de seguidores, não o número de posts.
- Híbrido: push para contas comuns, pull para celebridades, mescla na leitura.
- Caixas de entrada guardam IDs em memória, e o conteúdo é buscado em lote.
- Ranking em duas etapas: candidatos baratos, depois nota.
- Aceitar consistência eventual no feed é o que torna o sistema disponível e escalável.

## Para ir além

- **O exemplo do Twitter na literatura.** Kleppmann descreve que a segunda abordagem (caixas de entrada pré-calculadas) venceu no Twitter porque as leituras de timeline superavam muito as publicações, e que o fan-out de contas com muitos seguidores acabou tratado à parte, em um modelo híbrido [1].
- **Contas e distribuição.** O System Design Primer traz um exercício de Twitter com 100 milhões de usuários ativos e 500 milhões de tweets por dia, e recomenda um armazenamento rápido para o fan-out, como NoSQL ou cache em memória [3].
- **Estruturas do Redis.** Listas, conjuntos ordenados e hashes servem de base para caixas e contadores [2].
- **Mídia.** Vídeo exige transcodificação em várias resoluções e entrega adaptativa; é outro estudo de caso inteiro.

## Como estudar

1. Leia só o enunciado e responda: push ou pull? Anote por quê. Só então avance.
2. Refaça as contas da seção 2 com 10 milhões de DAU e 50 seguidores por conta. Resultado esperado: cerca de 2 milhões de posts por dia e 100 milhões de entregas por dia (1.200 por segundo), um volume em que o push puro funciona. O ponto é perceber que, nesse tamanho, só uma celebridade força o híbrido.
3. Exercício de código: altere a simulação para uma distribuição com 5% de celebridades e depois com 0,01%. Resultado esperado: a vantagem do híbrido cresce e encolhe junto com essa fração.
4. Exercício de desenho: acrescente curtidas ao sistema e liste o que muda na fila, no cache e no ranking.
5. Compare este caso com o encurtador: em um, o cache é a peça central; no outro, a fila é. Por quê?

## Vídeos para estudar

- **"Twitter Timeline Architecture |  Fanout | System Design"**, canal ByteMonk, cerca de 6 minutos, em inglês. Explica o fan-out na escrita e na leitura da timeline, serve como revisão curta antes do caso. https://www.youtube.com/watch?v=FEkXjNFrL1o
- **"System Design Interview Walkthrough: Design Twitter"**, canal Hello Interview, cerca de 23 minutos, em inglês. Resolve o desenho de uma rede social em formato de entrevista, bom para comparar com o roteiro deste caso. https://www.youtube.com/watch?v=Nfa-uUHuFHg
- **"Design the Facebook/Twitter News Feed | Systems Design Questions 3.0 With Ex-Google SWE"**, canal Jordan has no life, cerca de 11 minutos, em inglês. Passa pelos trade-offs entre as estratégias de feed. https://www.youtube.com/watch?v=qogwP78LzAk

## Conecta com

- [Cache](../01-junior/05-cache.md): onde as caixas de entrada vivem e como lidar com hot keys.
- [APIs](../01-junior/03-apis.md): paginação por cursor.
- [Replicação](../02-pleno/01-replicacao.md): read-your-writes para o autor.
- [Particionamento](../02-pleno/02-particionamento.md): dividir posts e grafo social.
- [Filas e eventos](../02-pleno/04-filas-e-eventos.md): o fan-out assíncrono.
- [Armazenamento de objetos e CDN](../02-pleno/08-armazenamento-de-objetos-e-cdn.md): mídia dos posts.
- [Resiliência](../03-senior/04-resiliencia.md): backpressure e load shedding no fan-out.
- [Filas e picos em apps de IA](../../07-producao/04-filas-e-picos.md): a mesma ideia de absorver picos com fila.
- [Encurtador de URL](01-encurtador-de-url.md): o caso anterior, com outra forma de carga.

## Fontes

1. "Designing Data-Intensive Applications", Martin Kleppmann, O'Reilly (cap. 1, exemplo da timeline do Twitter). https://dataintensive.net/
2. "Redis data types" (listas e sorted sets), documentação do Redis. https://redis.io/docs/latest/develop/data-types/
3. "Design the Twitter timeline and search", The System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/twitter/README.md
4. "Amazon Builders' Library", Amazon Web Services (artigos sobre filas, retries e backoff). https://aws.amazon.com/builders-library/
5. "Cloud design patterns", Azure Architecture Center, Microsoft (padrões Cache-Aside e Queue-Based Load Leveling). https://learn.microsoft.com/en-us/azure/architecture/patterns/
6. "Site Reliability Engineering", Google (SLIs, SLOs e métricas). https://sre.google/sre-book/table-of-contents/
