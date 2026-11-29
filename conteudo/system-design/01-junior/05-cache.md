---
titulo: "Cache"
etapa: 01 · Júnior
ordem: 5
resumo: "Cache é guardar perto, e de forma rápida, uma cópia de algo caro de buscar ou calcular; acelera e alivia o banco, mas cobra em dados desatualizados e em complexidade."
tempo_leitura: "13 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Cache é uma cópia de um dado guardada num lugar mais rápido e mais próximo de quem vai usá-lo. Pense numa cozinha de restaurante. O estoque grande fica no depósito, no fim do corredor. Mas o cozinheiro deixa sal, azeite e cebola na bancada, ao alcance da mão, porque os usa o tempo todo. A bancada é pequena e só cabe o que é mais usado; o depósito tem tudo, mas custa uma caminhada. Em software, o depósito é o banco de dados (ou uma API externa, ou um cálculo pesado) e a bancada é uma memória rápida, como o Redis. O preço: a cópia pode ficar velha se o original mudar.

## Por que isso importa

Imagine uma loja online com 10 mil pedidos de página por dia. Cada vez que alguém abre a página de um produto, o servidor pergunta ao banco: "me dê os dados do produto 42". Mas a loja vende só 500 produtos, e 20 deles concentram quase todo o interesse. O banco responde mil vezes por dia, com o mesmo resultado, à mesma pergunta.

Isso é desperdício: cada consulta ocupa uma conexão e leva talvez 20 ms. Se você guardar a resposta na memória por alguns minutos, a segunda pessoa a pedir o produto 42 recebe tudo em 1 ms, e o banco nem fica sabendo.

Os ganhos são três: menor latência (tempo de resposta), menor carga no banco (que é a peça mais difícil de escalar) e menor custo. Um cache também aguenta pequenas quedas do banco, porque continua servindo o que já tem. A própria Amazon relata esse padrão: o cache entra, a latência cai, o banco é reduzido, e depois ninguém lembra como era a vida antes dele [1].


## Como funciona

### A ideia: acerto e erro

Quando o programa precisa de um dado, ele olha primeiro no cache.

- **Cache hit (acerto):** o dado está lá. Devolve na hora.
- **Cache miss (erro):** o dado não está. Vai buscar na fonte original (o banco), devolve e, de quebra, guarda uma cópia no cache para a próxima vez.

A métrica central é a **taxa de acerto** (hit rate): de cada 100 pedidos, quantos foram acertos. A conta mostra por que ela importa tanto. Suponha cache a 1 ms e banco a 20 ms (valores de exemplo):

| Taxa de acerto | Latência média | Consultas que chegam ao banco (a cada 1000 pedidos) |
| --- | --- | --- |
| 0% (sem cache) | 21 ms | 1000 |
| 90% | 3 ms | 100 |
| 99% | 1,2 ms | 10 |

Ir de 90% para 99% parece pouco, mas o banco passa a receber um décimo das consultas. Em sistemas grandes, isso decide se o banco aguenta ou cai.

<!-- diagrama: cache-aside-fluxo — Três caixas em linha: "Aplicação" (centro), "Cache (Redis)" à direita em cima, "Banco de dados" à direita embaixo. Setas numeradas: 1 aplicação pergunta ao cache "produto:42?"; 2a se acerto, cache devolve o dado (seta dourada curta, rótulo "1 ms"); 2b se erro, cache responde vazio, 3 aplicação consulta o banco (rótulo "20 ms"), 4 aplicação grava no cache com TTL de 5 min. Destaque dourado no caminho do acerto. Legenda com o exemplo: produto 42, 10 mil pedidos por dia. -->

### Onde cachear

Cache não é uma coisa só. Existem camadas, da mais próxima do usuário à mais próxima do banco:

1. **Navegador:** guarda imagens, CSS e scripts no computador do usuário, sem nem chegar ao seu servidor. Funciona com cabeçalhos HTTP como `Cache-Control` [2].
2. **CDN (rede de entrega de conteúdo):** servidores pelo mundo com cópias de arquivos estáticos perto de cada usuário (tema da etapa Pleno).
3. **Cache da aplicação:** um serviço como Redis ou Memcached, compartilhado por todos os servidores. É o mais citado em entrevistas.
4. **Cache dentro do processo (local):** um dicionário na memória do próprio servidor. O mais rápido, mas cada servidor tem o seu, e eles podem discordar entre si [1].

Quanto mais perto do usuário, mais rápido e mais barato, porém mais difícil de invalidar (apagar quando o dado muda).

### Estratégias de leitura e escrita

Há cinco padrões clássicos, e o que muda entre eles é quem fala com o banco e quando a escrita acontece. A tabela resume; abaixo, os mais importantes em detalhe. A documentação do ElastiCache descreve variantes parecidas, como carregamento sob demanda (lazy loading) e write-through [9].

| Padrão | Quem busca no banco no erro | Escrita |
| --- | --- | --- |
| Cache-aside | A aplicação | A aplicação grava no banco e apaga o cache |
| Read-through | O próprio cache | Igual ao cache-aside |
| Write-through | (n/a) | Grava no cache e no banco juntos; confirma ao fim dos dois |
| Write-back | (n/a) | Grava só no cache; o banco recebe depois, em lote |
| Write-around | (n/a) | Grava só no banco; o cache só enche na leitura |

**Cache-aside (carregamento sob demanda)** é o padrão mais usado, e o que você deve saber de cor. Funciona assim, passo a passo, com o produto 42:

1. A aplicação pede `produto:42` ao cache.
2. Erro: o cache não tem.
3. A aplicação consulta o banco e recebe o produto (20 ms).
4. A aplicação grava `produto:42` no cache, com um prazo de validade (TTL, explico já).
5. Na próxima vez, acerto em 1 ms.

Na escrita, quando o preço do produto 42 muda, a aplicação atualiza o banco e **apaga** a chave do cache. O próximo leitor causa um erro e recarrega o valor novo. Apagar costuma ser mais seguro do que reescrever o cache, porque evita que duas atualizações simultâneas deixem o cache com o valor antigo. O guia do Azure sobre o padrão descreve o mesmo caminho e alerta que o dado pode ficar desatualizado [3].

Vantagem: simples, e se o cache cair a aplicação continua funcionando (mais lenta). Desvantagem: o primeiro pedido de cada dado é sempre lento ("cache frio").

**Read-through** parece igual, mas a aplicação só fala com o cache, e é ele que busca no banco no erro. A Amazon chama esses de caches embutidos (inline), em oposição aos laterais (side), como o cache-aside [1].

**Write-through** grava no cache e no banco antes de confirmar. O cache nunca fica velho, mas cada escrita fica mais lenta.

**Write-back** grava só no cache e manda para o banco depois. É muito rápido, mas arriscado: se o cache cair antes, você perde dados. Só serve onde perder alguns segundos de escrita é aceitável (contador de visualizações).

### TTL: prazo de validade

**TTL** (time to live) é o tempo que uma entrada fica no cache antes de expirar sozinha. "Guarde por 5 minutos" significa que, depois disso, a entrada some e o próximo pedido recarrega do banco.

O TTL é sua rede de segurança: mesmo que você esqueça de invalidar, o erro some sozinho em, no máximo, o tempo do TTL. Escolher o valor é decidir quanta defasagem o negócio tolera. Preço de produto: talvez 1 minuto. Foto de perfil: horas. Saldo bancário: provavelmente nem cachear.

### Invalidação: o problema difícil

Invalidar é garantir que, quando o dado muda na fonte, o cache deixe de servir a versão antiga. A piada famosa diz que só há duas coisas difíceis em ciência da computação: invalidar cache e dar nomes às coisas. Martin Fowler registra a frase, atribuída a Phil Karlton [4].

Por que é difícil? Porque cache e banco são dois lugares, e nenhuma operação muda os dois ao mesmo tempo. As abordagens, da mais simples à mais cuidadosa: **só TTL** (aceitar defasagem de até N minutos); **apagar ao escrever** (o código que altera o dado apaga a chave); **evento de mudança** (um serviço publica "produto 42 mudou" e quem cacheia se atualiza).

### Eviction: quando o cache enche

Memória é cara, então o cache tem tamanho fixo. Quando enche e chega um dado novo, algo precisa sair. A regra de escolha se chama **política de eviction** (despejo):

- **LRU** (least recently used): sai quem foi usado há mais tempo. A lógica: o que você não usa faz tempo, provavelmente não usará agora. É o padrão mais popular.
- **LFU** (least frequently used): sai quem foi usado menos vezes no total.
- **FIFO e aleatório:** sai o mais antigo a entrar, ou qualquer um. Simples, e razoáveis em alguns casos.

O Redis oferece várias políticas pelo parâmetro `maxmemory-policy`, entre elas `allkeys-lru`, `allkeys-lfu`, `volatile-lru` (só entre chaves que têm TTL) e `noeviction` (recusa novas escritas quando cheio). A documentação diz que `allkeys-lru` é uma boa opção padrão quando você não tem motivo para preferir outra [5].

### Cache stampede: a manada

Imagine que o produto mais popular da loja tem 100 acessos por segundo, e seu TTL expira. Os próximos 100 pedidos veem erro ao mesmo tempo, e todos vão ao banco recalcular a mesma coisa. Esse fenômeno se chama **cache stampede** (debandada). Se a consulta é pesada, o banco fica lento, a recarga demora, mais pedidos chegam, e tudo piora.

Defesas comuns:

1. **Trava por chave (lock):** só o primeiro pedido recarrega; os outros esperam o resultado. Na simulação abaixo isso reduz 100 consultas a 1.
2. **Jitter no TTL:** em vez de todas as chaves expirarem em 300 s, use 300 s mais um valor aleatório. Assim elas não caem juntas. É uma prática comum e barata.
3. **Renovar antes de vencer**, ou **servir o velho enquanto recarrega** (stale-while-revalidate): um processo em segundo plano atualiza a chave.

### Redis ou Memcached?

Os dois guardam dados em memória por chave. **Memcached** é minimalista e multithread [6]. **Redis** faz o mesmo e oferece estruturas de dados (listas, conjuntos, mapas), expiração por chave, persistência opcional e replicação [7]. Hoje o Redis é a escolha padrão; Memcached ainda aparece onde a simplicidade pesa.

**Júnior:** explica hit/miss, cache-aside e TTL. **Pleno:** invalida com cuidado e previne stampede. **Sênior:** sabe quando não usar cache e o que acontece quando ele cai (o banco aguenta a carga cheia?).

## Na prática

### Sem código

Você pode ver o cache do navegador funcionando agora.

1. Abra qualquer site, por exemplo o da sua cidade, e aperte F12 para abrir as ferramentas do desenvolvedor. Vá na aba **Network** (Rede).
2. Recarregue a página normalmente (F5). Olhe a coluna **Size** (Tamanho): alguns arquivos mostram "(disk cache)" ou "(memory cache)". Esses nem foram à rede.
3. Clique em um arquivo, como uma imagem ou um `.js`, e abra os **Headers** (Cabeçalhos) da resposta. Procure `Cache-Control` (ele diz por quanto tempo guardar) e `ETag` (um carimbo de versão).
4. Agora recarregue forçando (Ctrl+Shift+R, ou Cmd+Shift+R no Mac). O navegador ignora o cache e baixa tudo de novo; compare a coluna Time.

O que observar: arquivos que mudam pouco ficam em cache por muito tempo; a página em si, quase nunca. É a regra do TTL aplicada a uma camada que você usa todo dia.

### Com código

Três simulações curtas, em Python puro. A primeira implementa o cache LRU com o padrão cache-aside e mostra quem sai quando o cache (capacidade 3) enche.

```python
from collections import OrderedDict

class CacheLRU:
    """Cache com capacidade fixa: quando enche, remove o menos usado recentemente."""
    def __init__(self, capacidade):
        self.capacidade = capacidade
        self.dados = OrderedDict()   # a ordem guarda quem foi usado por último (fim = mais recente)
        self.acertos = 0
        self.erros = 0

    def get(self, chave):
        if chave in self.dados:
            self.dados.move_to_end(chave)   # usou: vira o mais recente
            self.acertos += 1
            return self.dados[chave]
        self.erros += 1
        return None

    def put(self, chave, valor):
        self.dados[chave] = valor
        self.dados.move_to_end(chave)
        if len(self.dados) > self.capacidade:
            saiu, _ = self.dados.popitem(last=False)   # remove o mais antigo
            print(f"  (cache cheio: saiu {saiu})")

banco = {f"produto:{i}": f"dados do produto {i}" for i in range(1, 8)}

def buscar(cache, chave):
    """Padrão cache-aside: olha no cache; se não tem, vai ao banco e guarda."""
    valor = cache.get(chave)
    if valor is None:
        valor = banco[chave]        # leitura lenta
        cache.put(chave, valor)
    return valor

cache = CacheLRU(capacidade=3)
for n in [1, 2, 3, 1, 4, 2, 1, 5]:
    chave = f"produto:{n}"
    antes = cache.acertos
    buscar(cache, chave)
    print(f"pediu {chave}: {'ACERTO' if cache.acertos > antes else 'erro  '}  cache={list(cache.dados)}")
total = cache.acertos + cache.erros
print(f"taxa de acerto: {cache.acertos}/{total} = {cache.acertos/total:.0%}")
```

Saída:

```
pediu produto:1: erro    cache=['produto:1']
pediu produto:2: erro    cache=['produto:1', 'produto:2']
pediu produto:3: erro    cache=['produto:1', 'produto:2', 'produto:3']
pediu produto:1: ACERTO  cache=['produto:2', 'produto:3', 'produto:1']
  (cache cheio: saiu produto:2)
pediu produto:4: erro    cache=['produto:3', 'produto:1', 'produto:4']
  (cache cheio: saiu produto:3)
pediu produto:2: erro    cache=['produto:1', 'produto:4', 'produto:2']
pediu produto:1: ACERTO  cache=['produto:4', 'produto:2', 'produto:1']
  (cache cheio: saiu produto:4)
pediu produto:5: erro    cache=['produto:2', 'produto:1', 'produto:5']
taxa de acerto: 2/8 = 25%
```

Veja o que aconteceu no pedido do `produto:4`. O cache estava cheio com 2, 3 e 1, mas o `produto:1` tinha sido consultado de novo logo antes, então virou o mais recente. O mais antigo era o `produto:2`, e foi ele que saiu. É o LRU em ação: o `produto:1`, pedido três vezes, sobrevive. A taxa de 25% é baixa porque a sequência é curta e o cache é minúsculo; com acessos reais, em que poucos itens concentram a maioria dos pedidos, ela sobe muito.

A segunda simulação mostra o cache stampede: 100 threads pedem a mesma chave logo depois de ela expirar, uma vez sem proteção e outra com trava por chave.

```python
import threading, time
banco_chamadas = 0
trava_contagem = threading.Lock()

def consulta_cara():
    global banco_chamadas
    with trava_contagem:
        banco_chamadas += 1
    time.sleep(0.2)          # consulta lenta ao banco
    return "resultado"

def sem_protecao(cache, chave):
    if chave not in cache:
        cache[chave] = consulta_cara()

travas = {}
def com_protecao(cache, chave):
    if chave in cache: return
    trava = travas.setdefault(chave, threading.Lock())
    with trava:                       # só um recalcula; os outros esperam
        if chave not in cache:        # confere de novo depois de esperar
            cache[chave] = consulta_cara()

def rodar(funcao, nome):
    global banco_chamadas
    banco_chamadas = 0
    cache = {}                         # cache acabou de expirar (vazio)
    ts = [threading.Thread(target=funcao, args=(cache, "home")) for _ in range(100)]
    [t.start() for t in ts]; [t.join() for t in ts]
    print(f"{nome}: 100 pedidos simultâneos -> {banco_chamadas} consultas ao banco")

rodar(sem_protecao, "sem proteção")
rodar(com_protecao, "com trava   ")
```

Saída:

```
sem proteção: 100 pedidos simultâneos -> 100 consultas ao banco
com trava   : 100 pedidos simultâneos -> 1 consultas ao banco
```

Num sistema com vários servidores, a trava precisa ser distribuída (por exemplo, uma chave no próprio Redis com `SET chave valor NX EX 10`, que só grava se a chave não existir). A ideia é a mesma.

## Decisões e trade-offs

- **Cachear:** dado lido muito mais do que escrito, caro de obter e que tolera defasagem (catálogo, perfil público). **Não cachear:** dado que muda o tempo todo, que exige valor exato (saldo, estoque final) ou lido uma vez só.
- **TTL curto ou longo:** TTL curto reduz defasagem e aumenta carga no banco; TTL longo faz o oposto. Comece com o maior valor que o negócio aceita.
- **Cache local ou compartilhado:** local é mais rápido, porém cada servidor tem o seu e eles podem divergir; compartilhado (Redis) dá uma visão única, ao custo de uma ida à rede. Muitos sistemas usam os dois em camadas.
- **O cache vira dependência crítica.** Se o banco só aguenta 10% do tráfego e o cache absorve 90%, uma queda ou reinício do cache derruba o banco. Planeje aquecimento, limite de carga e alternativas, tema que reaparece em resiliência na etapa Sênior [1].

## Erros comuns

- Cachear sem TTL e sem plano de invalidação, e descobrir dados velhos meses depois.
- Guardar dados de um usuário numa chave que serve a todos (por exemplo, `perfil` sem o ID), mostrando o dado de uma pessoa a outra. É um problema de segurança, não só de bug.
- Esquecer de cachear a ausência: pedir um ID que não existe faz o banco ser consultado toda vez. Guarde também o "não existe", por pouco tempo.
- Tratar o cache como fonte da verdade e guardar nele o único exemplar de um dado.

## Resumo para fixar

- Cache é uma cópia rápida de um dado caro; acerto devolve na hora, erro vai à fonte e guarda.
- A taxa de acerto manda: subir de 90% para 99% corta a carga do banco por dez.
- Cache-aside é o padrão base: ler do cache, no erro ler do banco e gravar; ao escrever, apagar a chave.
- TTL limita a defasagem; eviction (LRU é o padrão) decide quem sai quando enche.
- Stampede acontece quando muitos erros simultâneos batem no banco; trava, jitter e renovação antecipada ajudam.
- Cache troca frescor por velocidade, e você precisa saber quanto atraso o negócio tolera.

## Para ir além

- **Negative caching.** Guardar respostas "não encontrado" com TTL curto protege o banco de buscas repetidas por IDs inexistentes.
- **Aquecimento (cache warming).** Preencher o cache antes de abrir o tráfego, para evitar uma onda de erros após um deploy.
- **Hot keys.** Uma chave muito popular pode saturar um único nó do cache. Soluções: cópia local por servidor ou várias réplicas da chave.
- **Cache HTTP.** Os cabeçalhos `Cache-Control`, `ETag` e `Vary` deixam navegador e CDN fazer parte do trabalho [2].

## Como estudar

1. Leia a seção sobre cache do System Design Primer [8] e o artigo da Amazon [1].
2. Faça o experimento do DevTools em três sites e anote o `Cache-Control` de um arquivo estático e da página principal.
3. Exercício: rode a simulação LRU e mude a capacidade de 3 para 5, depois repita a mesma sequência. Resultado esperado: a taxa de acerto sobe, porque menos itens são despejados. Depois, troque a sequência por uma em que o `produto:1` aparece em 70% dos pedidos e veja a taxa subir ainda mais.

## Vídeos para estudar

- **"CACHE-ASIDE: Escalabilidade, Performance e Arquitetura de Software pra Mandar Bem na Entrevista!"**, canal Renato Augusto, cerca de 30 minutos, em português. Percorre o padrão cache-aside com foco em entrevistas de system design. https://www.youtube.com/watch?v=vRO0UfvsbDw
- **"Caching Pitfalls Every Developer Should Know"**, canal ByteByteGo, cerca de 7 minutos, em inglês. Resumo visual dos problemas clássicos de cache, serve como revisão rápida depois da leitura. https://www.youtube.com/watch?v=wh98s0XhMmQ
- **"What Is Redis Really About? Why Is It So Popular?"**, canal ByteByteGo, cerca de 9 minutos, em inglês. Apresenta o Redis e por que ele virou o cache padrão. https://www.youtube.com/watch?v=z_NbVtbgBJw

## Conecta com

- [Bancos de dados](04-bancos-de-dados.md): a fonte original que o cache protege.
- [Caminho de uma requisição](02-caminho-de-uma-requisicao.md): as camadas por onde o cache do navegador e da CDN atuam.
- [Escalabilidade](06-escalabilidade.md): cache é a forma mais barata de aguentar mais leituras.
- [Números de latência](08-numeros-de-latencia.md): por que memória é muito mais rápida que disco e rede.
- [Replicação](../02-pleno/01-replicacao.md): outra forma de espalhar leituras, com seus próprios atrasos.
- [Armazenamento de objetos e CDN](../02-pleno/08-armazenamento-de-objetos-e-cdn.md): cache na borda, perto do usuário.
- [Retries e fallbacks em apps de IA](../../07-producao/02-retries-e-fallbacks.md): o que fazer quando uma dependência falha.

## Fontes

1. "Caching challenges and strategies", Jas Chhabra, Amazon Builders' Library. https://aws.amazon.com/builders-library/caching-challenges-and-strategies/
2. "HTTP caching", MDN Web Docs. https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching
3. "Cache-Aside pattern", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside
4. "TwoHardThings", Martin Fowler. https://martinfowler.com/bliki/TwoHardThings.html
5. "Key eviction", documentação do Redis. https://redis.io/docs/latest/develop/reference/eviction/
6. Memcached, site oficial. https://memcached.org/
7. "Redis patterns", documentação do Redis. https://redis.io/docs/latest/develop/use/patterns/
8. System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
9. "Caching strategies", Amazon ElastiCache, documentação da AWS. https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/Strategies.html
