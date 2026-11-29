---
titulo: "Estudo de caso: encurtador de URL"
etapa: 04 · Estudos de caso
ordem: 1
resumo: "Como desenhar um encurtador de URL do zero: requisitos, contas de capacidade, geração de códigos únicos, cache para um sistema com leitura 100 vezes maior que escrita e os trade-offs de cada escolha."
tempo_leitura: "16 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Um encurtador de URL é uma agenda de apelidos. Você entrega um endereço enorme (`https://loja.com/produtos/categoria/tenis?cor=azul&tam=42&utm_source=email...`) e recebe um apelido curto (`https://enc.to/aZ3kP9x`). Quando alguém procura pelo apelido, o sistema consulta a agenda, acha o endereço grande e manda a pessoa para lá. O trabalho de engenharia está em três coisas: gerar apelidos que nunca se repitam, achar o endereço em poucos milissegundos mesmo com bilhões de apelidos, e aguentar milhares de consultas por segundo.

## Por que isso importa

É o caso clássico para treinar o roteiro de 8 passos, justamente porque o enunciado é curto e as decisões são limpas. Você vai praticar quase tudo da etapa Júnior em um problema só: [estimativa de capacidade](../01-junior/01-o-que-e-system-design.md), [API](../01-junior/03-apis.md), [banco de dados](../01-junior/04-bancos-de-dados.md), [cache](../01-junior/05-cache.md) e [balanceador](../01-junior/07-load-balancer.md).

Ele ensina uma lição geral: antes de escolher tecnologia, descubra a forma da carga. Aqui é "muita leitura, pouquíssima escrita, poucos links concentrando os acessos".

## 1. Requisitos

Comece perguntando. Para este caso, vamos fixar o seguinte.

**Funcionais** (o que o sistema faz):

- Criar um link curto a partir de uma URL longa.
- Abrir o link curto redireciona para a URL original.
- Opcional: o usuário escolhe um apelido personalizado (`enc.to/promo-natal`).
- Opcional: o link expira em uma data.
- Fora do escopo (por enquanto): contas de usuário completas, painel de cliques detalhado, edição de links.

**Não funcionais** (quão bem faz):

- **Disponibilidade alta.** Um link que não abre é um link quebrado em e-mails, impressos e anúncios. Meta: 99,99% para o redirecionamento (cerca de 52 minutos de queda por ano).
- **Latência baixa.** O redirecionamento é um passo no meio da navegação de alguém, então precisa ser quase invisível: p99 abaixo de 100 ms no servidor. (Se p50 e p99 são novidade, veja [Números de latência](../01-junior/08-numeros-de-latencia.md).)
- **Códigos únicos e difíceis de adivinhar.** Dois links não podem receber o mesmo código, e ninguém deveria conseguir listar todos os links apenas contando de 1 em 1.
- **Consistência:** basta que um link novo funcione em poucos segundos. Não precisamos de consistência forte (veja [CAP e consistência](../02-pleno/03-cap-e-consistencia.md)). Mas um código nunca pode apontar para dois destinos.

A disponibilidade vale mais para a leitura do que para a escrita: se criar links parar por um minuto, o prejuízo é pequeno; se redirecionar parar, tudo que já foi publicado quebra.

## 2. Estimativas, com conta

Estimativa não busca precisão, busca ordem de grandeza. Vamos às premissas, que declaramos em voz alta:

- **100 milhões de links novos por mês.**
- **Proporção de leitura para escrita de 100 para 1** (para cada link criado, em média 100 cliques). Esse tipo de razão é um chute informado; um sistema real mede.
- Cada registro ocupa cerca de **500 bytes** (a URL longa pode ter centenas de caracteres, mais código, datas e usuário).
- Guardamos os links por **5 anos**.

Um mês tem cerca de 2,5 milhões de segundos (30 dias x 86.400 s), uma conversão que o System Design Primer popularizou para facilitar a conta [1].

**Escritas por segundo.** 100 milhões / 2,5 milhões de segundos ≈ **40 criações por segundo**. Muito pouco.

**Leituras por segundo.** 100 x 40 = **4.000 redirecionamentos por segundo** em média. O tráfego real tem picos (uma campanha viralizou), então planeje com 3 vezes a média: cerca de **12.000 por segundo** no pico.

**Armazenamento.** 100 milhões x 12 meses x 5 anos = **6 bilhões de links**. Multiplicando por 500 bytes: 3 x 10^12 bytes, cerca de **3 TB**. Não é pouco para uma máquina só (você vai querer réplicas e provavelmente particionamento mais tarde), mas é perfeitamente tratável.

**Cache.** Se cerca de 20% dos links geram 80% do tráfego (a regra de Pareto, que usamos como chute e vamos conferir na simulação mais adiante), podemos cachear os links mais quentes. O tráfego diário é 4.000 x 86.400 ≈ 345 milhões de leituras. Cachear 20% disso em 500 bytes dá 345 milhões x 0,2 x 500 B ≈ **35 GB**. Isso cabe na memória de uma máquina grande, ou de algumas pequenas.

**Quantos caracteres tem o código?** Usando letras maiúsculas, minúsculas e dígitos, temos 62 símbolos. Com 7 caracteres: 62^7 = 3.521.614.606.208, cerca de **3,5 trilhões** de códigos. Com 6 bilhões de links, usamos 0,17% do espaço. Sete caracteres é suficiente com folga; seis (56 bilhões) caberiam, mas com menos margem.

A conclusão das contas: **o sistema é pequeno em escritas, moderado em leituras e dominado por cache.** Um banco bem escolhido com cache na frente resolve. Não precisamos começar com microsserviços.

## 3. API

Duas operações principais, em REST (veja [APIs](../01-junior/03-apis.md)):

**Criar link.**

```
POST /api/v1/links
Body: { "url": "https://loja.com/produtos/...", "alias": "promo-natal" (opcional), "expira_em": "2027-01-31" (opcional) }
Resposta 201: { "codigo": "aZ3kP9x", "url_curta": "https://enc.to/aZ3kP9x" }
Erros: 400 (URL inválida), 409 (apelido já usado), 429 (limite de criações excedido)
```

**Redirecionar.**

```
GET /aZ3kP9x
Resposta 301 ou 302, com o cabeçalho  Location: https://loja.com/produtos/...
Erros: 404 (código não existe), 410 (link expirado ou removido)
```

Duas decisões já aparecem.

**301 ou 302?** O status 301 significa "movido permanentemente" e pode ser guardado pelo navegador; o 302 significa "encontrado, temporariamente" e não deveria ser reaproveitado do mesmo jeito. As definições estão na especificação HTTP e na documentação da MDN [2][3]. Com 301, o navegador de quem já abriu o link pula o seu servidor na próxima vez: menos carga para você, mas você perde a contagem de cliques e não consegue mudar o destino depois (o navegador "lembra"). Com 302, todo clique passa pelo seu servidor: mais carga, mas você mede tudo e pode trocar o destino. Se análise de cliques é requisito (e quase sempre é, é o que o cliente paga), use 302.

**Idempotência de criar.** Se o cliente repetir o `POST` por falha de rede, deve receber o mesmo código ou criar dois? Uma saída: se o mesmo usuário enviar a mesma URL longa de novo, devolva o código existente. Outra: aceitar duplicatas, mais simples. Aqui escolhemos aceitar duplicatas, com chave de idempotência opcional (veja [Transações distribuídas](../03-senior/02-transacoes-distribuidas.md)).

## 4. Modelo de dados

O padrão de acesso é simples: **dado um código, devolva a URL.** Não há junções, nem consultas por intervalo, nem relacionamentos complexos. Isso é o pesadelo ideal para um banco chave-valor: a chave é o código, o valor é o registro.

```
links
  codigo       (chave primária, texto de 7 caracteres)
  url_longa    (texto)
  criado_em    (data/hora)
  expira_em    (data/hora, pode ser nulo)
  usuario_id   (opcional)
```

Cabe em banco relacional ou chave-valor. A escolha honesta depende da equipe:

- **Relacional (PostgreSQL, MySQL).** Com 40 escritas por segundo e 3 TB, um banco relacional com réplicas de leitura aguenta, e você ganha uma restrição `UNIQUE` na chave primária, que impede dois links com o mesmo código no nível do banco [4]. Para um time pequeno, é a escolha mais segura. Detalhes em [Bancos de dados](../01-junior/04-bancos-de-dados.md).
- **Chave-valor ou documento (DynamoDB, Cassandra, MongoDB).** Particiona sozinho por chave e escala por adição de máquinas; o custo é que você abre mão de consultas ricas. Combina bem se você espera crescer muito além deste cenário.

Para análise de cliques, **não** coloque um contador na mesma tabela: cada clique viraria uma escrita (4.000 por segundo, 100 vezes mais que a criação). Registre cada clique como um evento em uma fila e agregue depois, fora do caminho do redirecionamento. Veja [Filas e eventos](../02-pleno/04-filas-e-eventos.md) e [Batch e stream](../03-senior/06-batch-e-stream.md).

## 5. Desenho de alto nível

O desenho mais simples que atende aos requisitos:

1. O cliente chama `enc.to/aZ3kP9x`.
2. Um [balanceador de carga](../01-junior/07-load-balancer.md) distribui para um dos servidores de aplicação. Eles são sem estado ([stateless](../01-junior/06-escalabilidade.md)), então qualquer um atende qualquer pedido.
3. O servidor procura o código no **cache** (Redis, por exemplo). Se achar, devolve o redirecionamento direto.
4. Se não achar, consulta o **banco**, grava no cache e devolve o redirecionamento. É o padrão cache-aside, descrito em [Cache](../01-junior/05-cache.md) e na documentação de padrões do Azure [5].
5. Para criar, o servidor gera um código (próxima seção), grava no banco e devolve a URL curta.
6. Cada clique também é publicado em uma fila para a análise, sem atrasar a resposta.

<!-- diagrama: encurtador-alto-nivel — fluxo da esquerda para a direita. Cliente seta para Balanceador de carga, que distribui para 3 Servidores de aplicação (stateless). Servidores consultam primeiro "Cache Redis (35 GB)" e, em caso de miss, o "Banco de links (3 TB em 5 anos, réplicas de leitura)". Seta do servidor para uma "Fila de cliques" que leva a "Análise (agregação em lote)". Dois caminhos rotulados: "Redirecionar: 4.000/s, pico 12.000/s" na cor padrão e "Criar: 40/s" idem. O Cache fica destacado em dourado com a nota "resolve a maior parte das leituras". -->

Criar e redirecionar são caminhos independentes: dá para escalar cada um separadamente.

## 6. Aprofundamentos e gargalos

### Como gerar o código único

Este é o coração do problema. Há três abordagens comuns.

**Opção A: hash da URL e cortar.** Calcule um hash (MD5, SHA-256) da URL longa e use os 7 primeiros caracteres em base 62. Simples, mas cortar o hash aumenta a chance de duas URLs diferentes terminarem no mesmo código (colisão). Você precisa checar o banco e, se já existir, gerar de novo com um sufixo. 

**Opção B: código aleatório e verificação.** Sorteie 7 caracteres em base 62 e tente inserir. Se a chave já existe, a restrição `UNIQUE` do banco recusa; você sorteia de novo. Qual o risco? Com 6 bilhões de links no espaço de 3,5 trilhões, a chance de um sorteio novo cair em um código já usado é 6 x 10^9 / 3,5 x 10^12 ≈ 0,17%: um retry a cada 600 criações, no pior momento do ciclo de 5 anos. É barato. É o que se chama de paradoxo do aniversário aplicado a códigos: a chance de alguma colisão aparece cedo, mas a chance de uma colisão em cada sorteio específico continua minúscula [6].

**Opção C: contador e conversão para base 62.** Um número sequencial (o ID da linha, 1, 2, 3...) é convertido para base 62. Nunca colide, porque cada número é único. O defeito: previsível. Quem vê `aZ3kP9x` consegue achar o vizinho. Mitigação: embaralhar o contador com uma permutação reversível, ou começar de um número grande. Além disso, um contador central único é gargalo e ponto de falha. A saída clássica é **distribuir blocos**: um coordenador (veja [Consenso](../03-senior/01-consenso.md)) entrega a cada servidor um bloco de 1.000 IDs, que ele usa localmente. Se o servidor cai, perde-se o resto do bloco, o que é aceitável num espaço de 3,5 trilhões.

**Qual escolher?** Com 40 criações por segundo, **a opção B (aleatório + restrição UNIQUE) é a mais simples e suficiente**. A opção C vence se você precisa de zero retries ou de ordenação por criação. Em entrevista, o ponto é mostrar que conhece as três e escolhe com motivo.

<!-- diagrama: encurtador-geracao-de-codigo — três faixas horizontais comparando as opções A, B e C para gerar o código. A: "URL longa -> hash -> cortar 7 chars -> checar colisão". B: "sortear 7 chars em base 62 -> INSERT com UNIQUE -> se erro, sortear de novo" (destacada em dourado como escolha para 40 criações por segundo). C: "Coordenador entrega bloco 1.000-1.999 ao Servidor 1 e 2.000-2.999 ao Servidor 2 -> contador local -> base 62". Abaixo de cada faixa, um selo com "colisão: possível / rara (0,17% com 6 bilhões) / nunca" e "previsível: não / não / sim". -->

### Cache e links quentes

Com 12.000 leituras por segundo no pico, vale cachear. O que cachear? O mapeamento código para URL, com TTL (tempo de vida) de, por exemplo, 24 horas. Quando o cache enche, a política mais comum é descartar o menos usado recentemente (LRU). Esses termos estão em [Cache](../01-junior/05-cache.md). A documentação do Redis descreve as políticas de remoção disponíveis.

Se o cache reiniciar vazio, 12.000 requisições por segundo batem no banco de uma vez (o stampede do tópico de cache). Mitigação: aquecer o cache antes de voltar ao ar.

Para links muito quentes (um anúncio de TV), uma [CDN](../02-pleno/08-armazenamento-de-objetos-e-cdn.md) pode guardar o redirecionamento na borda, mas isso conflita com a contagem de cliques, como no 301.

### Links expirados

Dois mecanismos juntos. **Preguiçoso:** na leitura, se `expira_em` já passou, devolve 410 e remove. **Faxina:** um processo em segundo plano, noturno, apaga os expirados do banco em lotes pequenos, para não segurar o banco. 

### Abuso: spam e malware

Encurtadores são usados para esconder links maliciosos. Defesas: validar o formato da URL, consultar uma lista de URLs perigosas (como a API Safe Browsing do Google) antes de aceitar [7], e aplicar [rate limiting](../02-pleno/05-rate-limiting.md) na criação por IP e por conta. Assim, um atacante não cria 100 mil links por minuto. A mesma ideia vale para quem chama IAs: veja [Rate limits em apps de IA](../../07-producao/03-rate-limits.md).

## 7. Evolução em escala

O desenho acima cobre 4.000 a 12.000 leituras por segundo. E se multiplicar por 10?

1. **Fase 1 (hoje):** 1 banco primário + 2 réplicas de leitura, 3 servidores de aplicação, 1 Redis. Aguenta com folga.
2. **Fase 2 (10x, 40 mil leituras por segundo):** mais servidores atrás do balanceador (são stateless, basta adicionar), um cluster de Redis com várias máquinas, mais réplicas de leitura. O banco ainda é um primário, porque as escritas continuam em 400 por segundo.
3. **Fase 3 (3 TB não cabem mais confortavelmente, ou escritas explodem):** [particionar](../02-pleno/02-particionamento.md) o banco pela chave `codigo`, com hash e consistent hashing. Como o código já é aleatório, a distribuição é uniforme e não há partição quente. Esse é um bônus da opção B: códigos sequenciais (opção C sem embaralhar) concentrariam as escritas na última partição.
4. **Fase 4 (usuários no mundo todo):** [multi-região](../03-senior/05-multi-regiao-e-dr.md), com leitura servida da região mais próxima e escrita em uma região só (ou em várias, se você aceitar o custo dos conflitos). A [CDN](../02-pleno/08-armazenamento-de-objetos-e-cdn.md) entra para links muito quentes.


## 8. Trade-offs

| Decisão | Ganha | Paga |
| --- | --- | --- |
| 302 em vez de 301 | Conta todos os cliques, permite trocar o destino | Mais carga no servidor, menos cache no navegador |
| Código aleatório (B) | Simples, não adivinhável, partições uniformes | Pode precisar de retry; sem ordem de criação |
| Banco chave-valor | Escala por chaves, simples de particionar | Menos consultas flexíveis |
| Banco relacional | Familiaridade, `UNIQUE`, junções | Particionar mais tarde dá trabalho |
| Cache com TTL de 24 h | Tira 80% ou mais da carga do banco | Um link removido pode continuar abrindo até o TTL acabar |
| Análise por fila | Não atrasa o redirecionamento | Contagem com atraso de segundos ou minutos |

E se um requisito mudasse? Se os links forem privados, o redirecionamento passa a exigir autenticação e perde a CDN. Se os cliques tiverem de ser em tempo real, a fila vira um fluxo de stream.

**O que se espera em cada nível, neste caso:**

- **Júnior:** fazer as contas, desenhar cliente, servidor, banco e cache.
- **Pleno:** justificar o método de geração de código, discutir 301 contra 302, particionar por código.
- **Sênior:** apontar o que não vale construir ainda, calcular o impacto do cache vazio e ligar cada escolha a um requisito.

## Na prática

### Sem código

Faça com papel e calculadora (ou uma planilha). Refaça as estimativas com 10 milhões de links por mês e razão de leitura de 20 para 1. Calcule: escritas por segundo, leituras por segundo, armazenamento em 5 anos, tamanho do código. O resultado esperado: cerca de 4 escritas e 80 leituras por segundo, 600 milhões de links (300 GB) e um código de 6 caracteres que já basta (56 bilhões de combinações). Você deve concluir que, nessa escala, **um banco e um servidor** resolvem, sem cache. Essa é a lição de que desenho depende de números.

Depois, abra as ferramentas de desenvolvedor do navegador (F12), aba Network, e clique em um link curto recebido por mensagem. Veja a primeira requisição: o status será 301 ou 302 e o cabeçalho `Location` mostra o destino.

### Com código

O programa abaixo mostra três coisas: converter um número para base 62 (a opção C), contar colisões com códigos aleatórios (a opção B) e medir a taxa de acerto de um cache LRU quando poucos links concentram os acessos. É autocontido, sem bibliotecas externas.

```python
import random
from collections import OrderedDict

ALFABETO = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"  # 62 símbolos

def base62(n):
    """Converte um inteiro (o ID da linha no banco) em código curto."""
    if n == 0:
        return ALFABETO[0]
    s = ""
    while n:
        n, r = divmod(n, 62)   # resto = próximo símbolo, quociente = o que falta converter
        s = ALFABETO[r] + s
    return s

for n in [1, 61, 62, 1_000_000, 3_521_614_606_207]:
    print(n, "->", base62(n))
print("62^7 =", 62**7)

# Opção B: códigos aleatórios de 7 caracteres, contando colisões
random.seed(1)
vistos, colisoes = set(), 0
N = 1_000_000
for _ in range(N):
    c = "".join(random.choices(ALFABETO, k=7))
    if c in vistos:
        colisoes += 1
    vistos.add(c)
print(f"{N} códigos aleatórios de 7 chars: {colisoes} colisões")

# Cache LRU: 100 mil links, acessos concentrados (Zipf: o link de posição i tem peso 1/i)
random.seed(2)
links = 100_000
pesos = [1 / (i + 1) for i in range(links)]
acessos = random.choices(range(links), weights=pesos, k=200_000)

def taxa_de_acerto(tamanho):
    cache, acertos = OrderedDict(), 0
    for a in acessos:
        if a in cache:
            acertos += 1
            cache.move_to_end(a)              # usou agora: vira o mais recente
        else:
            cache[a] = 1
            if len(cache) > tamanho:
                cache.popitem(last=False)     # joga fora o menos recente
    return acertos / len(acessos)

for pct in [0.001, 0.01, 0.05]:
    print(f"cache com {pct*100:.1f}% dos links: acerto {taxa_de_acerto(int(links*pct))*100:.0f}%")
```

Saída real da execução:

```
1 -> 1
61 -> Z
62 -> 10
1000000 -> 4c92
3521614606207 -> ZZZZZZZ
62^7 = 3521614606208
1000000 códigos aleatórios de 7 chars: 0 colisões
cache com 0.1% dos links: acerto 29%
cache com 1.0% dos links: acerto 51%
cache com 5.0% dos links: acerto 66%
```

Leia assim: o maior número de 7 caracteres vira `ZZZZZZZ`, confirmando os 3,5 trilhões. Um milhão de códigos aleatórios deu zero colisões, como a conta previa (cerca de 0,14 colisão esperada, pela aproximação n² / 2N). E cachear só 1% dos links já resolveu metade das leituras. O resultado depende de quão concentrado é o acesso (aqui, uma distribuição Zipf simples) e não confirma o "80/20" às cegas: dimensione o cache com dados reais.

## Erros comuns

- Começar pelo diagrama sem perguntar nem calcular nada.
- Contar cliques com uma escrita síncrona no banco dentro do redirecionamento.
- Usar 301 e depois descobrir que o navegador não volta mais ao servidor, e que o destino não pode mais mudar.

## Resumo para fixar

- Ordem de grandeza deste caso: 40 criações e 4.000 leituras por segundo, 6 bilhões de links, 3 TB em 5 anos, código de 7 caracteres em base 62.
- Leitura 100 vezes maior que escrita significa: cache primeiro, banco depois.
- Gerar o código é o gargalo conceitual: hash e corte, aleatório com `UNIQUE` ou contador em blocos, cada um com um trade-off claro.
- 301 poupa carga e perde dados de clique; 302 faz o contrário.
- Análise de cliques fica fora do caminho crítico, via fila.
- O desenho evolui por peças (mais servidores, mais cache, particionamento), não por reescrita.

## Para ir além

- **Outras estratégias de ID.** Além das três vistas, há geradores de ID ordenáveis por tempo (família Snowflake, que combina tempo, máquina e sequência em um número de 64 bits) e bancos que entregam sequências por partição. O trade-off é o mesmo: ordem e previsibilidade contra distribuição.
- **Colisões com a fórmula do aniversário.** A probabilidade aproximada de alguma colisão ao sortear n códigos em um espaço de N é 1 - e^(-n²/2N). Com n = 6 bilhões e N = 3,5 trilhões ela é praticamente 1, ou seja, colisões vão acontecer; o que importa é tratá-las com retry [6].
- **Variação do problema.** O Pastebin do System Design Primer usa o mesmo molde, com conteúdo grande em armazenamento de objetos [1].
- **Contagem aproximada.** Para contar visitantes únicos de links muito quentes, estruturas probabilísticas como HyperLogLog trocam precisão por memória.

## Como estudar

1. Leia o enunciado e os requisitos, feche o texto e faça as estimativas sozinho em uma folha. Compare com os números acima.
2. Desenhe o alto nível de memória e confira com o desenho do passo 5.
3. Exercício: implemente a opção C em um arquivo, com dois "servidores" que pegam blocos de 1.000 IDs de um coordenador falso e geram códigos. Resultado esperado: os dois servidores produzem códigos diferentes, sem nunca repetir, sem se falarem a cada geração.
4. Exercício de trade-off: escreva em 5 linhas por que você escolheria 301 ou 302 para um produto de marketing, e para um sistema de links internos de uma empresa. As respostas costumam ser diferentes.

## Vídeos para estudar

- **"Encurtador de URLs: system design do zero"**, canal Dev Junior Alves, cerca de 21 minutos, em português. Resolve o encurtador de URL desde o início, bom para quem prefere ver o desenho sendo construído em português. https://www.youtube.com/watch?v=9Hpde0BDRDU
- **"System Design: Encurtador de URL - Desafio Real de Entrevista RESOLVIDO"**, canal Leonardo Zamariola, cerca de 50 minutos, em português. Versão longa, em formato de entrevista, para quem quer ver o raciocínio completo. https://www.youtube.com/watch?v=JHavVCLQT4k
- **"Design a URL Shortener (TinyURL, Bit.ly) | Systems Design Questions 3.0 With Ex-Google SWE"**, canal Jordan has no life, em inglês. Resolve o mesmo problema com bastante foco em trade-offs, bom para comparar com o caminho tomado aqui. https://www.youtube.com/watch?v=xFeWVugaouk

## Conecta com

- [O que é system design](../01-junior/01-o-que-e-system-design.md): requisitos e estimativas de guardanapo.
- [APIs](../01-junior/03-apis.md): REST, status HTTP e idempotência.
- [Bancos de dados](../01-junior/04-bancos-de-dados.md): relacional contra chave-valor.
- [Cache](../01-junior/05-cache.md): cache-aside, TTL, LRU e stampede.
- [Particionamento](../02-pleno/02-particionamento.md): como dividir os 3 TB.
- [Rate limiting](../02-pleno/05-rate-limiting.md): proteger a criação de links.
- [Filas e eventos](../02-pleno/04-filas-e-eventos.md): análise de cliques fora do caminho crítico.
- [Rate limits em apps de IA](../../07-producao/03-rate-limits.md): a mesma ideia aplicada a chamadas de modelo.
- [Feed de rede social](02-feed-de-rede-social.md): o próximo caso, com outra forma de carga.

## Fontes

1. "The System Design Primer" e solução "Design Pastebin.com (or Bit.ly)", Donne Martin (GitHub). https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/pastebin/README.md
2. "RFC 9110: HTTP Semantics", IETF (seção sobre códigos 301 e 302). https://www.rfc-editor.org/rfc/rfc9110.html
3. "301 Moved Permanently" e "302 Found", MDN Web Docs, Mozilla. https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/301 e https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/302
4. "Constraints" (UNIQUE e chaves primárias), documentação do PostgreSQL. https://www.postgresql.org/docs/current/ddl-constraints.html
5. "Cache-Aside pattern", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside
6. "Birthday problem", Wikipedia. https://en.wikipedia.org/wiki/Birthday_problem
7. "Safe Browsing", Google for Developers. https://developers.google.com/safe-browsing
8. "Designing Data-Intensive Applications", Martin Kleppmann, O'Reilly. https://dataintensive.net/
