#!/usr/bin/env python3
"""Mapas de fluxo (skill arch-maps) dos tópicos de System Design, no tema do site (preto + dourado).
Cada fluxo vira flows/<nome>.svg; render.sh gera o PNG 2x, que é copiado para conteudo/.../img/.
Rodar: docs/architecture/render.sh"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from draw import box, arrow, legend, svg
import html
def group(x, y, w, h, label):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" class="g"/><text x="{x + 14}" y="{y + 20}" class="gl">{html.escape(label)}</text>'

OUT = os.path.join(os.path.dirname(__file__), "flows")
os.makedirs(OUT, exist_ok=True)
def save(name, w, h, title, sub, parts):
    open(os.path.join(OUT, name + ".svg"), "w").write(svg(w, h, title, sub, "".join(parts)))

# 01-junior/05-cache · cache-aside
save("cache-aside-fluxo", 1120, 500, "Cache-aside · produto 42",
     "A aplicação olha primeiro no cache; só no erro vai ao banco e guarda a resposta com TTL.", [
    box(40, 190, "Cliente", "navegador", "slate", icons=("laptop",)),
    box(440, 190, "Aplicação", "API da loja", "indigo", icons=("terminal",)),
    box(860, 190, "Cache Redis", "chave produto:42", "sand", icons=("box",)),
    box(860, 380, "Banco", "tabela produtos", "red", icons=("database",)),
    arrow([(260, 222), (440, 222)], "GET /produto/42", flow="req", dy=-22),
    arrow([(660, 206), (860, 206)], "1. GET produto:42", flow="req", dy=-22),
    arrow([(860, 238), (660, 238)], "2a. acerto · 1 ms", flow="hit", dy=22),
    arrow([(600, 190), (600, 120), (970, 120), (970, 190)], "4. SET produto:42 · TTL 5 min", flow="miss", at=0.5),
    arrow([(920, 254), (920, 310), (620, 310), (620, 254)], "2b. erro · vazio", flow="miss", at=0.5),
    arrow([(520, 254), (520, 412), (860, 412)], "3. SELECT · 20 ms", flow="miss", at=0.55),
    legend(40, 476, [("req", "pedido"), ("hit", "acerto (cache tem)"), ("miss", "erro (cache não tem)")]),
])


# 01-junior/07-load-balancer
save("load-balancer-fluxo", 1080, 560, "Load balancer · loja.com",
     "Um endereço só; o balanceador reparte os pedidos e tira da rotação quem falha no health check.", [
    box(40, 240, "Usuários", "pedidos 1 a 4", "slate", icons=("users",)),
    box(400, 240, "Load balancer", "loja.com", "sand", icons=("workflow",), caption="health check a cada 5 s"),
    box(820, 110, "Servidor A", "na rotação", "indigo", icons=("cpu",)),
    box(820, 240, "Servidor B", "fora da rotação", "red", icons=("cpu",), caption="falhou no health check"),
    box(820, 370, "Servidor C", "na rotação", "indigo", icons=("cpu",)),
    arrow([(260, 272), (400, 272)], "pedidos 1 a 4", flow="req"),
    arrow([(620, 252), (660, 252), (660, 142), (820, 142)], "pedidos 1 e 3", flow="ok"),
    arrow([(620, 272), (820, 272)], "health check: falhou", flow="bad"),
    arrow([(620, 292), (660, 292), (660, 402), (820, 402)], "pedidos 2 e 4", flow="ok"),
    legend(40, 520, [("req", "pedidos chegando"), ("ok", "repartidos entre A e C"), ("bad", "B saiu da rotação")]),
])

# 02-pleno/01-replicacao
save("replicacao-lider-seguidor", 1080, 540, "Líder e seguidores · o lag",
     "A escrita vai ao líder; os seguidores recebem o log com atraso, e uma leitura neles pode voltar velha.", [
    box(40, 270, "Cliente", "app da Ana", "slate", icons=("laptop",)),
    box(420, 270, "Líder", "perfil:ana = Ana Lima", "sand", icons=("database",)),
    box(820, 150, "Seguidor 1", "ainda: Ana Souza", "red", icons=("database",), caption="lag = 1 escrita pendente"),
    box(820, 390, "Seguidor 2", "perfil:ana = Ana Lima", "indigo", icons=("database",)),
    arrow([(260, 302), (420, 302)], "1. escreve Ana Lima", flow="req"),
    arrow([(640, 290), (660, 290), (660, 182), (820, 182)], "2. replica", flow="miss"),
    arrow([(640, 314), (660, 314), (660, 422), (820, 422)], "2. replica", flow="miss"),
    arrow([(150, 270), (150, 110), (930, 110), (930, 150)], "3. lê no Seguidor 1 → Ana Souza (velho)", flow="bad"),
    legend(40, 510, [("req", "escrita"), ("miss", "replicação"), ("bad", "leitura desatualizada")]),
])

# 02-pleno/08-armazenamento-de-objetos-e-cdn
save("upload-presignado", 1220, 520, "Upload com URL pré-assinada",
     "O servidor só autoriza; os 3 MB vão do cliente direto ao storage, e o banco guarda apenas a chave.", [
    box(40, 200, "Cliente", "app", "slate", icons=("smartphone",)),
    box(520, 200, "Servidor", "API", "indigo", icons=("terminal",)),
    box(960, 200, "Banco", "tabela fotos", "red", icons=("database",)),
    box(520, 400, "Storage", "bucket de objetos", "sand", icons=("folder",)),
    arrow([(260, 210), (520, 210)], "1. quero enviar gato.jpg", flow="req", dy=-24),
    arrow([(520, 232), (260, 232)], "2. URL assinada · 15 min", flow="hit"),
    arrow([(260, 254), (520, 254)], "4. pronto", flow="req", dy=24),
    arrow([(150, 264), (150, 432), (520, 432)], "3. PUT 3 MB direto", flow="miss"),
    arrow([(740, 232), (960, 232)], "5. grava a chave", flow="req"),
    '<text x="1070" y="290" text-anchor="middle" class="c">fotos/u42/gato.jpg</text>',
    legend(40, 496, [("req", "pedidos ao servidor"), ("hit", "permissão"), ("miss", "bytes do arquivo")]),
])

# 02-pleno/09-busca
save("banco-para-indice", 1220, 520, "Do banco ao índice de busca",
     "O índice é uma cópia derivada: as mudanças chegam por CDC em 1 a 3 s, e uma reindexação noturna corrige divergências.", [
    box(40, 130, "API", "grava o pedido", "slate", icons=("terminal",)),
    box(500, 130, "PostgreSQL", "fonte da verdade", "red", icons=("database",), caption="log de transações ou outbox"),
    box(960, 130, "Debezium", "CDC", "purple", icons=("branch",)),
    box(960, 340, "Tópico", "eventos de pedido", "orange", icons=("queue",)),
    box(500, 340, "Consumidor", "idempotente", "indigo", icons=("cpu",)),
    box(40, 340, "Elasticsearch", "índice de pedidos", "sand", icons=("search",), caption="3 shards · 1 réplica"),
    arrow([(260, 162), (500, 162)], "INSERT pedido", flow="req"),
    arrow([(720, 162), (960, 162)], "lê as mudanças", flow="evt"),
    arrow([(1070, 194), (1070, 340)], "publica", flow="evt"),
    arrow([(960, 372), (720, 372)], "consome", flow="evt"),
    arrow([(500, 372), (260, 372)], "atualiza o documento", flow="hit"),
    legend(40, 490, [("req", "escrita"), ("evt", "evento de mudança"), ("hit", "atualização do índice")]),
])

# 03-senior/03-event-sourcing-e-cqrs
save("cqrs-fluxo", 1160, 790, "CQRS com event sourcing",
     "A escrita grava eventos; o projetor atualiza, com atraso, as visões que as consultas leem.", [
    box(40, 110, "Comando", "Sacar 30", "slate", icons=("user",)),
    box(320, 110, "Lado de escrita", "valida e grava", "indigo", icons=("terminal",)),
    box(600, 110, "Event store", "fonte da verdade", "sand", icons=("database",)),
    box(600, 300, "Projetor", "eventos → visões", "purple", icons=("workflow",)),
    box(300, 490, "Pedidos do cliente", "tabela", "teal", icons=("database",)),
    box(600, 490, "Índice de busca", "texto", "teal", icons=("search",)),
    box(900, 490, "Painel de vendas", "totais", "teal", icons=("monitor",)),
    box(600, 660, "Consulta", "lê só das visões", "slate", icons=("laptop",)),
    arrow([(260, 142), (320, 142)], flow="req"),
    arrow([(540, 142), (600, 142)], flow="req"),
    arrow([(710, 174), (710, 300)], "eventos · com atraso", flow="evt"),
    arrow([(650, 364), (650, 420), (410, 420), (410, 490)], flow="evt"),
    arrow([(710, 364), (710, 490)], "atualiza", flow="evt"),
    arrow([(770, 364), (770, 420), (1010, 420), (1010, 490)], flow="evt"),
    arrow([(650, 660), (650, 600), (410, 600), (410, 554)], flow="hit"),
    arrow([(710, 660), (710, 554)], "lê", flow="hit"),
    arrow([(770, 660), (770, 600), (1010, 600), (1010, 554)], flow="hit"),
    legend(40, 768, [("req", "comando"), ("evt", "eventos"), ("hit", "consulta")]),
])

# 03-senior/02-transacoes-distribuidas
save("saga-pedido", 1080, 320, "Saga do pedido",
     "Cada passo é uma transação local; se um falha, as compensações desfazem os anteriores, da direita para a esquerda.", [
    box(40, 150, "Estoque", "T1 · reserva camiseta", "indigo", icons=("box",)),
    box(440, 150, "Pagamento", "T2 · cobra 40", "indigo", icons=("key",)),
    box(840, 150, "Envio", "T3 · falhou", "red", icons=("mail",)),
    arrow([(260, 166), (440, 166)], "T1 ok", flow="ok", dy=-26),
    arrow([(660, 166), (840, 166)], "T2 ok", flow="ok", dy=-26),
    arrow([(840, 198), (660, 198)], "C2 · estornar 40", flow="bad", dy=26),
    arrow([(440, 198), (260, 198)], "C1 · liberar camiseta", flow="bad", dy=26),
    legend(40, 296, [("ok", "caminho feliz"), ("bad", "compensações")]),
])

# 03-senior/02-transacoes-distribuidas
save("outbox-relay", 1180, 440, "Outbox e consumidor idempotente",
     "Pedido e evento entram na mesma transação; o relay publica, e o consumidor descarta o que já processou.", [
    group(40, 240, 540, 120, "uma transação local"),
    box(200, 100, "Serviço de pedidos", "cria o pedido 1", "indigo", icons=("terminal",)),
    box(60, 276, "tabela pedidos", "pedido 1", "red", icons=("database",)),
    box(340, 276, "tabela outbox", "evento 1 · não enviado", "red", icons=("database",)),
    box(660, 276, "Relay", "lê o outbox", "purple", icons=("workflow",)),
    box(940, 276, "Fila", "pode entregar 2×", "orange", icons=("queue",)),
    box(940, 100, "Faturamento", "já tinha 1: descarta", "sand", icons=("cpu",)),
    arrow([(260, 164), (260, 240)], "grava", flow="req"),
    arrow([(370, 164), (370, 240)], "grava", flow="req"),
    arrow([(560, 308), (660, 308)], flow="evt"),
    arrow([(880, 308), (940, 308)], flow="evt"),
    arrow([(1050, 276), (1050, 164)], "msg 1, msg 2, msg 1", flow="evt"),
    legend(40, 414, [("req", "mesma transação"), ("evt", "evento publicado")]),
])

# 04-estudos-de-caso/01-encurtador-de-url
save("encurtador-alto-nivel", 1220, 560, "Encurtador de URL · alto nível",
     "Leitura 100 vezes maior que escrita: cache primeiro, banco no erro, e os cliques fora do caminho crítico.", [
    box(40, 260, "Cliente", "enc.to/aZ3kP9x", "slate", icons=("globe",)),
    box(330, 260, "Load balancer", "distribui", "sand", icons=("workflow",)),
    box(620, 260, "Servidores", "3 sem estado", "indigo", icons=("cpu",)),
    box(960, 110, "Cache Redis", "35 GB · links quentes", "sand", icons=("box",), caption="redirecionar 4.000/s · pico 12.000/s"),
    box(960, 260, "Banco de links", "3 TB em 5 anos", "red", icons=("database",), caption="réplicas de leitura · criar 40/s"),
    box(960, 410, "Fila", "cliques", "orange", icons=("queue",)),
    box(620, 410, "Análise", "em lote", "purple", icons=("monitor",)),
    arrow([(260, 292), (330, 292)], flow="req"),
    arrow([(550, 292), (620, 292)], flow="req"),
    arrow([(840, 276), (890, 276), (890, 142), (960, 142)], "1. busca", flow="hit"),
    arrow([(840, 296), (960, 296)], "2. erro", flow="miss"),
    arrow([(840, 316), (880, 316), (880, 426), (960, 426)], "clique", flow="evt"),
    arrow([(960, 458), (840, 458)], flow="evt"),
    legend(40, 530, [("req", "pedido"), ("hit", "cache"), ("miss", "banco"), ("evt", "cliques")]),
])

# 04-estudos-de-caso/02-feed-de-rede-social
save("feed-alto-nivel", 1180, 580, "Feed de rede social · alto nível",
     "Escrita: o post é gravado e entregue às caixas por fan-out. Leitura: a caixa é mesclada com celebridades e ordenada.", [
    box(40, 110, "Autor", "publica", "slate", icons=("user",)),
    box(330, 110, "Servidor de posts", "API", "indigo", icons=("terminal",)),
    box(620, 110, "Banco de posts", "grava · 7 TB por ano", "red", icons=("database",)),
    box(330, 270, "Fila", "post criado", "orange", icons=("queue",)),
    box(620, 270, "Fan-out workers", "push se < 100 mil", "purple", icons=("workflow",)),
    box(910, 270, "Caixas de entrada", "Redis · 640 GB", "sand", icons=("box",)),
    box(40, 450, "Leitor", "abre o feed", "slate", icons=("smartphone",)),
    box(330, 450, "Servidor de feed", "caixa + celebridades", "indigo", icons=("terminal",)),
    box(620, 450, "Ranking", "nota · os 20 melhores", "teal", icons=("sparkles",)),
    box(910, 450, "Conteúdo e mídia", "por ID · CDN", "teal", icons=("globe",)),
    arrow([(260, 142), (330, 142)], flow="req"),
    arrow([(550, 142), (620, 142)], flow="req"),
    arrow([(440, 174), (440, 270)], flow="evt"),
    arrow([(550, 302), (620, 302)], flow="evt"),
    arrow([(840, 302), (910, 302)], flow="evt"),
    arrow([(1020, 334), (1020, 390), (500, 390), (500, 450)], "lê a caixa", flow="hit"),
    arrow([(260, 482), (330, 482)], flow="hit"),
    arrow([(550, 482), (620, 482)], flow="hit"),
    arrow([(840, 482), (910, 482)], flow="hit"),
    legend(40, 556, [("req", "escrita"), ("evt", "fan-out"), ("hit", "leitura")]),
])
print("flows ok")
