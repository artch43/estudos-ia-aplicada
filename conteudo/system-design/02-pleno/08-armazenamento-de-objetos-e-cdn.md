---
titulo: "Armazenamento de objetos e CDN"
etapa: 02 · Pleno
ordem: 8
resumo: "Arquivos grandes vão para um armazenamento de objetos barato e durável, enviados direto pelo cliente com URLs pré-assinadas, e são entregues pela borda de uma CDN, perto de quem acessa."
tempo_leitura: "13 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Um **armazenamento de objetos** (como o Amazon S3) é um depósito gigante de arquivos: você guarda "objetos" (uma foto, um vídeo, um PDF) dentro de "baldes" (buckets), cada um com um nome, e pede de volta pelo nome. Ele não é um banco de dados nem um disco: não edita um pedaço do arquivo, só guarda e devolve o arquivo inteiro. Uma **CDN** (Content Delivery Network, rede de entrega de conteúdo) é uma rede de cópias espalhadas pelo mundo. Pense num livro raro guardado numa biblioteca central (o armazenamento) e em filiais de bairro que mantêm cópias dos livros mais pedidos (a CDN). Quem mora longe da central pega o livro na filial mais próxima.

## Por que isso importa

Quase todo produto tem arquivos: fotos de perfil, comprovantes, vídeos, anexos. Guardá-los no banco de dados (como uma coluna `BLOB`) funciona só em escala minúscula. Um banco relacional é feito para linhas pequenas e consultas, e arquivos pesados inflam backups, lotam a memória e disputam a banda com as consultas importantes.

Pense numa rede de fotos com 1 milhão de usuários enviando 2 fotos por dia, de 3 MB cada. São 2 milhões de uploads por dia, cerca de 6 TB por dia. Nenhum banco comum aguenta isso de forma barata. Um armazenamento de objetos foi projetado exatamente para isso: capacidade praticamente ilimitada, custo baixo por GB e durabilidade alta, com réplicas em vários locais.

Há um segundo problema, a distância. Se o seu servidor está em São Paulo e o usuário está em Tóquio, cada arquivo viaja milhares de quilômetros, e a latência não tem como diminuir só com código (veja [Latência, throughput e números que todo dev deve saber](../01-junior/08-numeros-de-latencia.md)). A CDN resolve isso trazendo o arquivo para perto.

O que se espera de cada nível: o júnior sabe que arquivos não vão no banco e o que é uma CDN. O pleno desenha o fluxo de upload direto com URL pré-assinada e escolhe a política de cache. O sênior projeta invalidação, custos de saída de dados e comportamento em falha da origem.

## Como funciona

### Armazenamento de objetos

O modelo é simples: **bucket** (balde, um contêiner de alto nível), **chave** (o nome do objeto, como `fotos/2026/gato.jpg`) e **objeto** (os bytes mais metadados, como tipo e tamanho). Os "diretórios" são só uma convenção: a chave inteira é um nome só, e a barra é um caractere como outro.

As operações básicas são `PUT` (gravar), `GET` (ler), `DELETE` e `LIST`. Não existe "alterar o byte 500": para mudar um objeto, você grava de novo o objeto inteiro. Em compensação, o S3 oferece consistência forte de leitura após escrita: depois de um `PUT` bem-sucedido, qualquer `GET` ou `LIST` já vê o resultado [1].

Outros recursos comuns: **versionamento** (guarda versões antigas de cada chave), **regras de ciclo de vida** (mover arquivos antigos para classes de armazenamento mais baratas ou apagá-los depois de N dias) e **criptografia em repouso** [2]. Também há limites. No S3, por exemplo, em nov/2026, um objeto pode ter até 48,8 TiB, e um upload em partes aceita no máximo 10.000 partes, de 5 MiB a 5 GiB cada [3].

### O padrão: banco guarda o ponteiro, o objeto vive no storage

Uma regra prática: o banco guarda **metadados e a chave** (quem enviou, quando, nome original, `chave = fotos/u42/gato.jpg`), e o armazenamento de objetos guarda os **bytes**. O banco continua pequeno e rápido; o storage cresce sem limite.

### Upload com URL pré-assinada

A forma ingênua de receber um upload é: o cliente envia o arquivo ao seu servidor, e o servidor o repassa ao storage. Funciona, mas o seu servidor vira um funil por onde passam todos os bytes, consumindo banda, memória e conexões. Com 6 TB por dia, você precisaria de uma frota só para repassar bytes.

A solução é o **upload direto** com **URL pré-assinada** (presigned URL). Veja o fluxo, passo a passo:

1. O cliente (app) pede ao seu servidor: "quero enviar `gato.jpg`".
2. O servidor, que tem as credenciais do storage, confere se o usuário pode enviar e gera uma URL especial para **aquele** objeto, **aquele** método (`PUT`) e **um prazo curto** (por exemplo, 15 minutos). A URL carrega uma assinatura criptográfica.
3. O cliente envia o arquivo **direto para o storage** usando essa URL. Seus servidores não tocam nos bytes.
4. O storage confere a assinatura e o prazo e aceita o arquivo.
5. O cliente avisa o servidor (ou o storage dispara um evento) de que terminou, e o servidor grava o ponteiro no banco.

A assinatura funciona como um ingresso com data e lugar marcados. O servidor "assina" os dados (método, caminho, prazo) com uma chave secreta que só ele e o storage conhecem. Se qualquer parte for alterada, a assinatura não confere. No S3, uma URL pré-assinada feita com credenciais de um usuário IAM pode valer por até 7 dias usando a assinatura versão 4 [4].

<!-- diagrama: upload-presignado — três participantes: Cliente (app), Servidor (nossa API + banco) e Storage (S3). Setas numeradas: 1 "quero enviar gato.jpg" (cliente→servidor); 2 "URL assinada, válida 15 min" (servidor→cliente); 3 "PUT dos bytes (3 MB) direto" (cliente→storage, em dourado, destacando que os bytes não passam pelo servidor); 4 "pronto" (cliente→servidor); 5 "grava chave fotos/u42/gato.jpg no banco". -->

### Arquivos grandes: upload multipart

Enviar um arquivo de 1 GB numa requisição só é frágil: se a conexão cair aos 99%, recomeça do zero. O **upload multipart** divide o arquivo em partes, envia cada uma em separado (e em paralelo) e, no fim, pede ao storage para juntá-las. Se uma parte falha, só ela é reenviada. No S3, a documentação recomenda multipart para objetos de 100 MB ou mais, e ele permite pausar e retomar o envio [5].

Conta de exemplo: 1 GB com partes de 8 MB dá 128 partes, bem abaixo do limite de 10.000. Se uma parte falha, você reenvia 8 MB, não 1 GB.

### CDN: a borda e o cache

Uma CDN mantém servidores chamados **PoPs** (points of presence, pontos de presença) em muitas cidades. Chamamos de **borda** (edge) o conjunto desses servidores perto do usuário. Seu servidor ou bucket original é a **origem**. O fluxo de um pedido:

1. O navegador pede `https://cdn.loja.com/fotos/gato.jpg`. O DNS (veja [O caminho de uma requisição](../01-junior/02-caminho-de-uma-requisicao.md)) devolve o endereço do PoP mais próximo.
2. O PoP olha se tem a cópia em cache. Se tem (**cache hit**), responde na hora, em poucas dezenas de milissegundos.
3. Se não tem (**cache miss**), o PoP busca na origem, devolve ao usuário **e guarda uma cópia** para os próximos.
4. Os próximos usuários da região recebem a cópia do cache, e a origem quase não é tocada.

O ganho vem de duas fontes: **latência menor** (o arquivo vem de perto) e **alívio da origem** (a maior parte do tráfego nunca chega até ela). Uma CDN também absorve picos e ajuda a mitigar ataques de negação de serviço.

<!-- diagrama: cdn-hit-miss — mapa simplificado com três PoPs (São Paulo, Frankfurt, Tóquio) e uma origem (bucket em São Paulo). Primeiro pedido de Tóquio: seta "miss" até a origem e de volta, rotulada "~250 ms"; segundo pedido de Tóquio: seta curta "hit", rotulada "~20 ms", em dourado. Legenda: "taxa de acerto 76% = 76 de cada 100 pedidos nunca chegam à origem". -->

### Como a CDN decide o que guardar e por quanto tempo

A resposta vem dos **cabeçalhos HTTP de cache**, que a origem envia junto com o arquivo. Os mais importantes, descritos na especificação de cache HTTP (RFC 9111) e na documentação da MDN [6][7]:

- `Cache-Control: public, max-age=31536000` diz que qualquer cache (inclusive CDN) pode guardar o arquivo por 31.536.000 segundos (um ano).
- `Cache-Control: private` diz que só o navegador do usuário pode guardar, nunca uma CDN (para dados pessoais).
- `Cache-Control: no-store` proíbe guardar.
- `ETag` e `Last-Modified` permitem **revalidar**: o cache pergunta "mudou?", e a origem responde `304 Not Modified` sem reenviar o corpo.
- `stale-while-revalidate` (RFC 5861) deixa o cache servir uma cópia velha enquanto busca a nova em segundo plano [8].

A CDN tem regras padrão para decidir o que cachear sem cabeçalhos; por exemplo, a Cloudflare, por padrão, guarda certas extensões de arquivo estático e não guarda HTML nem JSON [9]. Não confie no padrão: defina os cabeçalhos.

### O grande dilema: invalidação

"Há apenas duas coisas difíceis em ciência da computação: invalidação de cache e dar nomes às coisas." É uma frase famosa, atribuída a Phil Karlton, e é verdade. Se você trocar `logo.png` na origem, as cópias nos PoPs continuam velhas até o prazo expirar. Há três saídas, da melhor para a pior:

1. **Nomes com versão (cache busting).** Em vez de trocar `logo.png`, publique `logo.a1b2c3.png`, com um hash do conteúdo no nome. Um arquivo novo tem nome novo, então não há nada velho para limpar. Com isso, você pode usar `max-age` de um ano e `immutable` sem medo. É o padrão para JavaScript, CSS e imagens.
2. **TTL curto.** Para o que muda sem trocar de nome (a página inicial), use prazos curtos, como 60 segundos, ou `stale-while-revalidate`.
3. **Invalidação explícita (purge).** Você manda a CDN apagar certos caminhos. É útil para emergências (um arquivo errado publicado), mas é lenta, tem custo e limites por provedor, e não chega instantaneamente a todos os PoPs. A documentação do CloudFront descreve como invalidar caminhos [10].

### Conteúdo privado atrás da CDN

Para vídeos pagos ou comprovantes, a CDN também aceita URLs assinadas, como no upload, mas para leitura, com prazo curto validado na borda.

## Na prática

### Sem código

Abra o site de qualquer loja grande no navegador, aperte F12 e vá à aba Network (Rede). Recarregue a página e clique numa imagem. Em Headers, procure por `Cache-Control`, `Age` (quantos segundos a cópia está na CDN) e cabeçalhos como `X-Cache`, `CF-Cache-Status` (Cloudflare) ou `Via`, que dizem `HIT` ou `MISS`. Recarregue de novo com a opção "Disable cache" desmarcada e compare: a mesma imagem passa a vir de "disk cache", sem tocar na rede. Perceba os nomes dos arquivos de JavaScript: hashes como `main.4f9a2c.js` são o cache busting em ação.

### Com código

O programa abaixo faz três coisas, todas sem serviço externo. Primeiro, gera uma URL assinada de brinquedo com HMAC (o mesmo princípio das URLs pré-assinadas reais) e testa quatro tentativas: uso normal, uso depois de expirar, troca de arquivo e troca de método. Segundo, calcula o número de partes de um upload multipart. Terceiro, simula uma CDN com cache LRU (descarta o item menos usado recentemente, como em [Cache](../01-junior/05-cache.md)) para 10 mil arquivos, em que poucos são muito pedidos, e mostra a taxa de acerto com tamanhos diferentes de cache na borda.

```python
import hmac, hashlib, math, random
from collections import OrderedDict

SEGREDO = b"segredo-so-do-servidor"

def assinar(metodo, caminho, expira_em):
    msg = f"{metodo}\n{caminho}\n{expira_em}".encode()
    return hmac.new(SEGREDO, msg, hashlib.sha256).hexdigest()[:16]   # assinatura curta

def gerar_url(metodo, caminho, validade_s, agora):
    exp = agora + validade_s
    return f"https://loja.exemplo/{caminho}?exp={exp}&sig={assinar(metodo, caminho, exp)}"

def validar(metodo, caminho, exp, sig, agora):
    if agora > exp: return "negado: expirou"
    if not hmac.compare_digest(sig, assinar(metodo, caminho, exp)):
        return "negado: assinatura inválida"
    return "permitido"

agora = 1_000_000
url = gerar_url("PUT", "fotos/gato.jpg", 900, agora)       # válida por 15 min
print(url)
exp, sig = agora + 900, url.split("sig=")[1]
print("usar agora          :", validar("PUT", "fotos/gato.jpg", exp, sig, agora))
print("usar após 16 min    :", validar("PUT", "fotos/gato.jpg", exp, sig, agora + 960))
print("trocar o arquivo    :", validar("PUT", "fotos/outro.jpg", exp, sig, agora))
print("trocar PUT por GET  :", validar("GET", "fotos/gato.jpg", exp, sig, agora))

# Upload multipart: 1 GB em partes de 8 MB
print("\npartes para 1 GB com 8 MB cada:", math.ceil(1 * 1024**3 / (8 * 1024**2)))

# CDN com cache LRU: 10 000 arquivos, poucos muito populares (distribuição de Zipf)
random.seed(1)
arquivos = list(range(10_000))
pesos = [1 / (i + 1) for i in arquivos]                     # arquivo 0 é o mais popular
pedidos = random.choices(arquivos, weights=pesos, k=100_000)
for cap in (100, 500, 2000):
    cache, acertos = OrderedDict(), 0
    for a in pedidos:
        if a in cache:
            acertos += 1; cache.move_to_end(a)               # hit: marca como usado agora
        else:
            cache[a] = 1                                     # miss: busca na origem e guarda
            if len(cache) > cap: cache.popitem(last=False)   # descarta o menos usado
    print(f"borda guarda {cap:>4} de 10000 arquivos: taxa de acerto = {acertos/len(pedidos)*100:.0f}%")
```

Saída:

```
https://loja.exemplo/fotos/gato.jpg?exp=1000900&sig=5a01cbca723878a7
usar agora          : permitido
usar após 16 min    : negado: expirou
trocar o arquivo    : negado: assinatura inválida
trocar PUT por GET  : negado: assinatura inválida

partes para 1 GB com 8 MB cada: 128
borda guarda  100 de 10000 arquivos: taxa de acerto = 39%
borda guarda  500 de 10000 arquivos: taxa de acerto = 59%
borda guarda 2000 de 10000 arquivos: taxa de acerto = 76%
```

Duas lições. A assinatura amarra método, caminho e prazo: mudar qualquer um invalida. E guardar só 20% dos arquivos na borda resolve 76% dos pedidos, porque a popularidade é desigual. Os números dependem da distribuição simulada; em tráfego real, meça a taxa de acerto no painel da CDN.

> ⚠ Precisa de conta na AWS. Código conferido com a documentação oficial, mas não executado.

Com o S3 de verdade, a biblioteca `boto3` gera a URL pré-assinada em poucas linhas (confira os parâmetros na documentação [4]):

```python
import boto3
s3 = boto3.client("s3")
url = s3.generate_presigned_url(
    "put_object",
    Params={"Bucket": "meu-bucket", "Key": "fotos/u42/gato.jpg", "ContentType": "image/jpeg"},
    ExpiresIn=900,          # 15 minutos
)
# o cliente envia: PUT <url> com o corpo do arquivo e o mesmo Content-Type
```

## Decisões e trade-offs

- **Banco ou storage?** Arquivos acima de poucas centenas de KB vão para o storage. Metadados e chaves ficam no banco.
- **Upload pelo servidor ou direto?** Direto, quase sempre, quando os arquivos são grandes ou numerosos. Pelo servidor só vale se você precisa processar cada byte na hora (e, mesmo assim, uma fila e um worker costumam ser melhores).
- **TTL longo com nome versionado ou TTL curto?** Nome com hash e TTL de um ano para ativos estáticos; TTL curto para o que muda de lugar. Evite depender de purge como rotina.
- **Custos escondidos.** Em nuvem, o gasto costuma estar no tráfego de saída (egress) e no número de requisições, não só nos GB guardados. Uma CDN reduz o egress da origem, mas cobra o seu. Confira a tabela de preços do provedor em nov/2026 antes de estimar.
- **Segurança.** Buckets privados por padrão, URLs assinadas curtas, validação de tipo e tamanho do arquivo, e varredura antes de servir arquivos de usuários a outros usuários.

## Erros comuns

- Guardar arquivos em colunas do banco e descobrir o problema só no backup de 2 TB.
- Gerar URLs pré-assinadas com prazo de dias, que viram links públicos de fato.
- Não limitar tamanho e tipo do upload, deixando qualquer um encher o storage.
- Usar a mesma URL para um arquivo que muda e depois tentar limpar o cache à mão, em vez de versionar o nome.
- Cachear na CDN respostas personalizadas (por usuário) sem `private`, e servir os dados de uma pessoa a outra.
- Não monitorar a taxa de acerto: uma CDN com 20% de hits quase não ajuda.
- Esquecer uploads multipart incompletos, que continuam ocupando espaço; uma regra de ciclo de vida pode limpá-los.

## Resumo para fixar

- Arquivos vão para o armazenamento de objetos; o banco guarda só a chave e os metadados.
- O storage só lê e grava o objeto inteiro e troca recursos de sistema de arquivos por escala e durabilidade.
- URL pré-assinada permite upload direto sem passar bytes pelo seu servidor, com prazo e permissão amarrados.
- Multipart divide arquivos grandes em partes que podem ser reenviadas e enviadas em paralelo.
- CDN guarda cópias perto do usuário, reduzindo latência e carga na origem; os cabeçalhos de cache mandam no comportamento.
- Para evitar invalidar, mude o nome do arquivo quando o conteúdo mudar.

## Para ir além

- **Content-addressed storage.** Usar o hash do conteúdo como chave deduplica arquivos idênticos e dá nomes versionados de graça.
- **Origin shield.** Camada extra de cache entre os PoPs e a origem, para que um miss em vários PoPs gere um só pedido à origem.
- **Range requests.** `Range: bytes=0-1023` pede um pedaço do objeto, base de players de vídeo e downloads retomáveis [7].
- **Streaming adaptativo.** Vídeos são cortados em pedaços de poucos segundos em várias qualidades (HLS, DASH), servidos como arquivos comuns pela CDN.

## Como estudar

1. Leia a introdução do S3 e a página de URLs pré-assinadas [1][4].
2. Leia "HTTP caching" na MDN, com atenção a `Cache-Control`, `ETag` e `stale-while-revalidate` [6].
3. Exercício: no DevTools, abra três sites diferentes e anote, para uma imagem e um arquivo JavaScript de cada, o `Cache-Control`, o `Age` e o indicador de hit/miss. Resultado esperado: ativos estáticos com `max-age` longo e nomes com hash, páginas HTML com prazos curtos ou `no-cache`.

## Vídeos para estudar

- **"What Is A CDN? How Does It Work?"**, canal ByteByteGo, cerca de 4 minutos, em inglês. Explicação visual e curta de como uma CDN entrega conteúdo. Serve como primeira introdução. https://www.youtube.com/watch?v=RI9np1LWzqw
- **"O que é uma CDN? Para que serve a CDN?"**, canal Fernanda Kipper, cerca de 9 minutos, em português. Introdução em português ao conceito de CDN. Serve a quem prefere começar na própria língua. https://www.youtube.com/watch?v=pOFToA0Upek
- **"Amazon S3 Presigned URLs Uploads and Downloads Tutorial"**, canal Milan Jovanović, cerca de 15 minutos, em inglês. Tutorial prático de URLs pré-assinadas para upload e download. Serve a quem quer ver o fluxo em código. https://www.youtube.com/watch?v=V2arOZ72d6M

## Conecta com

- [O caminho de uma requisição](../01-junior/02-caminho-de-uma-requisicao.md): como o DNS leva o usuário ao PoP mais próximo.
- [Cache](../01-junior/05-cache.md): as mesmas ideias de TTL, invalidação e eviction.
- [Filas, pub/sub e eventos](04-filas-e-eventos.md): processar uploads (miniaturas, vírus) de forma assíncrona.
- [Multi-região e recuperação de desastres](../03-senior/05-multi-regiao-e-dr.md): replicar buckets entre regiões.

## Fontes

1. "What is Amazon S3?", documentação do Amazon S3 (inclui o modelo de consistência), AWS. https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html
2. "Managing the lifecycle of objects", documentação do Amazon S3, AWS. https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-transition-general-considerations.html
3. "Amazon S3 multipart upload limits", documentação do Amazon S3, AWS. https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html
4. "Sharing objects with presigned URLs", documentação do Amazon S3, AWS. https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html
5. "Uploading and copying objects using multipart upload", documentação do Amazon S3, AWS. https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html
6. "HTTP caching", MDN Web Docs, Mozilla. https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching
7. "RFC 9111: HTTP Caching", IETF. https://www.rfc-editor.org/rfc/rfc9111
8. "RFC 5861: HTTP Cache-Control Extensions for Stale Content", IETF. https://www.rfc-editor.org/rfc/rfc5861
9. "Default cache behavior", documentação da Cloudflare. https://developers.cloudflare.com/cache/concepts/default-cache-behavior/
10. "Invalidate files to remove content", documentação do Amazon CloudFront, AWS. https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Invalidation.html
