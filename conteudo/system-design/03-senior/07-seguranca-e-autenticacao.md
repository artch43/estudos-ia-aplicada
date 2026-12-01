---
titulo: "Segurança e autenticação"
etapa: 03 · Sênior
ordem: 7
resumo: "Segurança de sistema é provar quem é quem (autenticação), decidir o que cada um pode fazer (autorização) e não confiar em nada por padrão: da senha ao JWT, do OAuth ao mTLS."
tempo_leitura: "13 min"
atualizado_em: 2026-11-29
video: videos/system-design/03-senior/seguranca-e-autenticacao.mp4
---

## Em um parágrafo

Pense num prédio de escritórios. Na portaria, o porteiro confere seu documento: isso é **autenticação** (provar quem você é). Depois, o crachá só abre as portas do seu andar: isso é **autorização** (o que você pode fazer). Há ainda a câmera, o registro de entradas e o cofre onde ficam as chaves. <mark>Segurança em system design é desenhar esses mecanismos de forma que um erro em uma camada não entregue tudo</mark>. Um bom desenho assume que alguma coisa vai falhar e limita o estrago.

## Por que isso importa

Uma loja online com 10 mil pedidos por dia guarda e-mails, endereços e histórico de compras. Um vazamento custa dinheiro, multas (a LGPD prevê sanções) e confiança. E <mark>a maioria dos vazamentos não vem de ataques sofisticados</mark>. A lista OWASP Top 10, que reúne os riscos mais frequentes em aplicações web, coloca em primeiro lugar o **controle de acesso quebrado**: usuários que conseguem fazer o que não deveriam [1]. Em outras palavras, o erro mais comum é de autorização, não de criptografia.

Quem desenha sistemas precisa entender os blocos básicos, porque eles se espalham pela arquitetura: o login, o token que viaja entre serviços, o segredo que fica no servidor, a conexão entre dois microsserviços.

## Como funciona

### Autenticação e autorização: duas perguntas

- **Autenticação (authn):** "quem é você?". Prova-se com algo que você sabe (senha), tem (celular, chave física) ou é (biometria). Combinar dois fatores é a **MFA** (autenticação multifator).
- **Autorização (authz):** "o que você pode fazer?". Acontece depois, a cada ação.

Misturar as duas é a fonte de muitos bugs. Estar logado não significa poder abrir o pedido de outro cliente.

### Guardando senhas

Regra número um: nunca guarde a senha em texto. Guarde um **hash**, o resultado de uma função matemática de mão única. Mas funções rápidas como SHA-256 puro não servem: um atacante testa bilhões por segundo. Use funções feitas para senhas, **deliberadamente lentas e com sal** (um valor aleatório por usuário, para que duas senhas iguais gerem hashes diferentes). A cartilha da OWASP recomenda Argon2id como primeira escolha, e scrypt ou bcrypt quando necessário [2]. No Python, o `hashlib.scrypt` da biblioteca padrão faz isso, como você verá abaixo.

### Sessões versus tokens

Depois do login, o servidor precisa lembrar quem é você nas próximas requisições. Duas abordagens:

**Sessão no servidor.** O servidor cria um registro ("sessão 8f3a...") num banco ou no Redis e entrega ao navegador só o identificador, num cookie. A cada requisição, ele consulta a sessão. Vantagem: é fácil encerrar uma sessão (basta apagar o registro) e o cliente não vê nada sensível. Custo: toda requisição consulta um armazenamento compartilhado, o que importa quando você escala servidores sem estado ([escalabilidade](../01-junior/06-escalabilidade.md)).

**Token autocontido (JWT).** O servidor entrega um token que carrega as informações e uma assinatura. Um **JWT** (JSON Web Token, RFC 7519 [3]) tem três partes separadas por pontos: cabeçalho, conteúdo (os **claims**, como `sub` para o usuário e `exp` para o prazo) e assinatura. Qualquer serviço que conheça a chave de verificação confere a assinatura e confia no conteúdo, sem consultar ninguém. Isso é prático em microsserviços.

A desvantagem é direta: um token assinado vale até expirar. Se você quiser revogá-lo antes (o usuário saiu, o celular foi roubado), precisa de uma lista de bloqueio, e aí o benefício de "não consultar ninguém" some. Por isso a prática comum é usar tokens de acesso de **vida curta** (minutos) junto com um **refresh token** de vida longa, guardado com mais cuidado e revogável.

Atenção a dois equívocos. <mark>JWT é **assinado, não criptografado**</mark>: qualquer pessoa pode ler o conteúdo (é só base64). Nunca ponha segredo nele. E o JWT não é obrigatório: sessões com cookie bem configurado (`HttpOnly`, `Secure`, `SameSite`) são uma escolha perfeitamente boa, muitas vezes melhor para aplicações web comuns.

Uma analogia: sessão é um ticket numerado de chapelaria, e o guarda-volumes (servidor) sabe o que é seu. JWT é um crachá com holograma: qualquer porta confere o holograma, mas, se for roubado, vale até vencer.

### OAuth 2.0 e OpenID Connect

Você já clicou em "Entrar com Google". Por trás, há dois padrões que se confundem.

**OAuth 2.0** (RFC 6749 [4]) resolve a **delegação de acesso**: um aplicativo acessa seus dados em outro serviço sem receber sua senha. Os papéis:

- **Dono do recurso:** você.
- **Cliente:** o app que quer acesso (por exemplo, um app de planilhas).
- **Servidor de autorização:** quem emite os tokens (por exemplo, Google).
- **Servidor de recursos:** a API que guarda os dados (por exemplo, o Google Agenda).

O fluxo mais usado é o **authorization code**. Passo a passo:

1. O app redireciona você ao servidor de autorização, pedindo certos **escopos** (por exemplo, "ler agenda").
2. Você faz login lá e aprova. O app nunca vê sua senha.
3. O servidor de autorização devolve um **código** de uso único ao app, pelo navegador.
4. O app troca o código por um **token de acesso** (e, às vezes, um refresh token), numa chamada direta ao servidor de autorização.
5. O app usa o token para chamar a API, que confere escopos e validade.

Para apps públicos (celular, páginas sem servidor), que não conseguem guardar um segredo, usa-se o **PKCE** (RFC 7636 [5]): o app cria um segredo temporário, manda sua impressão digital no passo 1 e o segredo no passo 4, impedindo que um atacante use um código interceptado.

**OpenID Connect (OIDC)** é uma camada sobre o OAuth que adiciona **identidade**. OAuth sozinho diz "este token dá acesso a X"; não diz quem é o usuário. O OIDC adiciona o **ID token**, um JWT que afirma quem fez login [6]. Regra de bolso: OAuth é sobre "o que o app pode fazer", OIDC é sobre "quem é o usuário".

![Diagrama de sequência com Você (navegador), App de planilhas, Google (servidor de autorização) e Google Agenda (API). Passos: 1 app redireciona ao Google com escopo ler agenda; 2 você faz login e aprova; 3 o Google devolve um código de uso único pelo navegador; 4 o app troca o código por token direto com o Google; 5 o app chama a API com o token. A senha só aparece entre você e o Google.](./img/oauth-authorization-code.png)

### Autorização: RBAC e ABAC

Depois de saber quem é o usuário, como decidir o que ele pode?

- **RBAC** (controle por papéis): permissões ligadas a papéis, e usuários recebem papéis. "leitor" só lê, "editor" lê e escreve, "admin" também apaga. Simples de entender e auditar. O limite: cresce o número de papéis ("editor-do-time-A-só-em-horário-comercial").
- **ABAC** (controle por atributos): a regra olha atributos do usuário, do recurso e do contexto. "Médicos podem ler prontuários de pacientes do seu próprio hospital." Mais flexível e mais difícil de depurar.
- **ReBAC** (por relacionamentos): "você pode editar o documento porque é membro do time dono do documento", como no Google Docs.

Dois princípios guiam todas. **Menor privilégio:** dê só o acesso necessário. **Negar por padrão:** na dúvida, a resposta é não. E <mark>verifique a autorização **no servidor, em cada requisição**</mark>, nunca só escondendo um botão na tela. Um clássico: `GET /pedidos/123` devolve o pedido sem conferir se o 123 é do usuário logado (o ataque conhecido como IDOR). Para evitar isso, toda busca de recurso inclui o dono na consulta.

### Segredos

Segredos são senhas de banco, chaves de API, chaves de assinatura. Regras:

1. **Nunca no repositório de código**, nem em histórico antigo.
2. Guarde num **gerenciador de segredos** (como AWS Secrets Manager, HashiCorp Vault ou equivalente), com acesso restrito e auditado.
3. **Rotacione** com frequência e tenha um processo para trocar rápido quando vazar.
4. Prefira **credenciais temporárias** (que expiram em minutos ou horas) às de vida longa.
5. Cada serviço tem as suas credenciais, com o mínimo de permissão.

### Criptografia em trânsito e em repouso

**Em trânsito:** os dados viajam por TLS (o "cadeado" do HTTPS, veja [caminho de uma requisição](../01-junior/02-caminho-de-uma-requisicao.md)). O TLS 1.3 é descrito na RFC 8446 [7]. **Em repouso:** discos e bancos criptografados, com chaves em um serviço de gerenciamento de chaves (KMS), separado dos dados.

No TLS comum, só o servidor prova quem é (o certificado). No **mTLS** (TLS mútuo), os dois lados apresentam certificado: o serviço A prova ao B que é mesmo o A. É a base de muita segurança entre microsserviços, normalmente automatizada por uma **malha de serviços** (service mesh) que emite e renova os certificados para você.

### Zero trust

A segurança antiga era como um castelo com fosso: uma vez dentro da rede interna, tudo era confiável. O problema é que, quando um atacante entra, anda livremente. O modelo **zero trust** ("confiança zero") parte do oposto: nenhuma requisição é confiável só por vir da rede interna. Cada pedido é autenticado, autorizado e, de preferência, criptografado. O NIST descreve a arquitetura de referência no documento SP 800-207 [8]. Na prática, isso significa mTLS entre serviços, tokens com escopo mínimo, segmentação de rede e monitoramento contínuo.

### OWASP básico: o que vale lembrar

A OWASP Top 10 é a lista de partida [1]. Os riscos que mais aparecem em system design:

| Risco | Em uma frase | Defesa principal |
| --- | --- | --- |
| Controle de acesso quebrado | Usuário acessa o que não devia | Autorização em cada requisição, no servidor |
| Falhas criptográficas | Dado sensível exposto | TLS, criptografia em repouso, hashes de senha |
| Injeção (SQL, comando) | Entrada vira código | Consultas parametrizadas, validação |
| Design inseguro | Falta de ameaças pensadas | Modelagem de ameaças no design |
| Configuração incorreta | Padrões abertos, buckets públicos | Revisão e automação |
| Componentes vulneráveis | Biblioteca com falha conhecida | Atualização e varredura de dependências |
| Falhas de autenticação | Senha fraca, sessão sem expiração | MFA, limites de tentativa, sessões curtas |

Adicione a isso defesas de infraestrutura que você já conhece: [rate limiting](../02-pleno/05-rate-limiting.md) contra força bruta e abuso, e logs de auditoria (quem fez o quê e quando) como parte da [observabilidade](../02-pleno/10-observabilidade-e-slos.md).

### Modelagem de ameaças

Antes de codar, faça quatro perguntas: o que estamos protegendo? Quem poderia atacar, e como? O que vamos fazer a respeito? Ficamos satisfeitos? É a ideia da modelagem de ameaças. Um método clássico é o STRIDE, que lista seis tipos de ameaça: falsificação de identidade, adulteração, repúdio, vazamento de informação, negação de serviço e elevação de privilégio. Rodar essa lista sobre o diagrama de arquitetura, caixa por caixa e seta por seta, já acha problemas cedo.

## Na prática

### Sem código

Abra o site de qualquer serviço que use "Entrar com Google" e observe a barra de endereço durante o login. Você será redirecionado para `accounts.google.com`, com parâmetros na URL como `client_id`, `scope`, `redirect_uri` e `response_type=code`. Esses são os elementos do fluxo authorization code. Na aba Network do DevTools do navegador, marque "Preserve log" para não perder os redirecionamentos, e conte quantos saltos acontecem até voltar ao app.

Outro experimento: cole um JWT de exemplo em um decodificador (como o jwt.io) e veja que o conteúdo aparece em texto claro, sem precisar da chave. É a prova de que JWT é assinado, não secreto. Use um token de teste, nunca um de produção.

### Com código

O script cria e verifica um JWT HS256 com a biblioteca padrão do Python, mostra a rejeição de um token adulterado e de um expirado, calcula um hash de senha com scrypt e aplica uma regra RBAC. Não precisa de nada externo. Em produção, use uma biblioteca de JWT consolidada e não implemente isso à mão; aqui é só para enxergar o mecanismo.

```python
import hmac, hashlib, base64, json, time, os
def b64(b): return base64.urlsafe_b64encode(b).rstrip(b"=").decode()
def unb64(s): return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))
SEGREDO = b"troque-isto-e-guarde-em-cofre"   # na vida real: gerenciador de segredos

def criar(payload):
    h = b64(json.dumps({"alg":"HS256","typ":"JWT"}).encode())
    p = b64(json.dumps(payload).encode())
    # a assinatura é um HMAC do "cabeçalho.conteúdo" com o segredo
    sig = b64(hmac.new(SEGREDO, f"{h}.{p}".encode(), hashlib.sha256).digest())
    return f"{h}.{p}.{sig}"

def verificar(tok):
    h, p, sig = tok.split(".")
    esperado = b64(hmac.new(SEGREDO, f"{h}.{p}".encode(), hashlib.sha256).digest())
    if not hmac.compare_digest(sig, esperado):   # comparação em tempo constante
        return "REJEITADO: assinatura inválida"
    dados = json.loads(unb64(p))
    if dados["exp"] < time.time():
        return "REJEITADO: expirado"
    return f"OK: {dados}"

tok = criar({"sub":"ana","papel":"leitor","exp":time.time()+900})
print(verificar(tok))
# O atacante muda o papel para admin, mas mantém a assinatura antiga
h, p, s = tok.split(".")
adulterado = {**json.loads(unb64(p)), "papel": "admin"}
print(verificar(f"{h}.{b64(json.dumps(adulterado).encode())}.{s}"))
print(verificar(criar({"sub":"ana","exp":time.time()-1})))

# Senha: função lenta com sal aleatório (nunca guardar em texto)
sal = os.urandom(16)
t0 = time.time()
dig = hashlib.scrypt(b"senha123", salt=sal, n=2**14, r=8, p=1)
print(f"scrypt levou {(time.time()-t0)*1000:.0f} ms")

# RBAC: papel -> conjunto de ações permitidas
PERMISSOES = {"leitor": {"ler"}, "editor": {"ler","escrever"}, "admin": {"ler","escrever","apagar"}}
for papel, acao in [("leitor","apagar"),("admin","apagar")]:
    print(papel, acao, "->", acao in PERMISSOES[papel])
```

Saída real (o campo `exp` e o tempo do scrypt variam a cada execução):

```
OK: {'sub': 'ana', 'papel': 'leitor', 'exp': 1795963867.933097}
REJEITADO: assinatura inválida
REJEITADO: expirado
scrypt levou 23 ms
leitor apagar -> False
admin apagar -> True
```

Leia assim: mudar `leitor` para `admin` no conteúdo quebra a assinatura, então a promoção falsa é rejeitada. Já o tempo do scrypt (dezenas de milissegundos) é o ponto: <mark>lento o bastante para atrapalhar quem testa bilhões de senhas, mas imperceptível para um login</mark>. Experimente trocar `n=2**14` por `2**16` e observe o custo subir.

## Decisões e trade-offs

- **Sessão ou JWT.** Aplicação web com um backend só: sessão com cookie costuma ser mais simples e revogável. Muitos serviços e APIs consumidas por terceiros: tokens. Júnior: saber a diferença. Sênior: saber que "JWT sem estado" tem o custo da revogação.
- **Vida do token.** Curta reduz o dano de um vazamento e aumenta a frequência de renovação. Minutos para o token de acesso é um ponto de partida comum.
- <mark>**Não construa autenticação do zero.**</mark> Use um provedor de identidade (Auth0, Keycloak, Cognito, Okta, Google). Armazenar senhas é responsabilidade cara; delegue quando possível.
- **RBAC versus ABAC.** <mark>Comece com RBAC. Vá para ABAC ou ReBAC quando os papéis explodirem.</mark>
- **mTLS e malha de serviços.** Ótimo para segurança entre serviços, mas adiciona complexidade operacional e latência. Vale a pena com muitos microsserviços ([monólito e microsserviços](../02-pleno/07-monolito-e-microsservicos.md)).
- **Segurança versus usabilidade.** MFA, sessões curtas e limites de tentativa incomodam usuários. A escolha deve ser proporcional ao risco do dado.

## Erros comuns

- Guardar senha com hash rápido (MD5, SHA-1, SHA-256 puro) ou sem sal.
- Colocar dados sensíveis dentro de um JWT, achando que é criptografado.
- Aceitar o algoritmo que o próprio token declara (inclusive `none`), em vez de fixar o esperado no servidor.
- Conferir autorização só no front-end.
- Esquecer de checar o dono do recurso (IDOR).
- Segredos no repositório, em logs ou em variáveis de build públicas.
- Tokens que nunca expiram e sem rotação de chaves.
- Tratar a rede interna como zona segura.

## Resumo para fixar

- Autenticação é "quem é você"; autorização é "o que pode fazer", conferida no servidor a cada requisição.
- Senhas: hash lento com sal (Argon2id, scrypt, bcrypt), nunca texto nem hash rápido.
- Sessão guarda estado no servidor e é fácil de revogar; JWT é autocontido e vale até expirar.
- OAuth 2.0 delega acesso; OpenID Connect acrescenta identidade; PKCE protege apps públicos.
- Menor privilégio, negar por padrão e zero trust: ninguém é confiável só por estar dentro da rede.

## Para ir além

- **Rotação de chaves de assinatura.** Provedores publicam suas chaves públicas num endpoint (JWKS) e um identificador de chave (`kid`) no token permite trocar chaves sem derrubar ninguém.
- **Assinatura simétrica versus assimétrica.** HS256 usa um segredo compartilhado; RS256 e ES256 usam par de chaves, e só o emissor guarda a privada. Em arquiteturas com muitos verificadores, a segunda é mais segura.
- **Fluxos de OAuth além do code.** Client credentials (serviço a serviço) e device code (TVs e dispositivos sem teclado) atendem a outros cenários [4].
- **Passkeys e WebAuthn.** Autenticação sem senha, baseada em criptografia de chave pública, resistente a phishing.
- **CSRF e SameSite.** Ataques que fazem o navegador do usuário enviar requisições sem que ele perceba, e como o atributo de cookie `SameSite` reduz o problema.

## Como estudar

1. Leia a OWASP Top 10 e escolha dois itens para explicar com suas palavras [1].
2. Leia a introdução da RFC 6749 para entender os quatro papéis do OAuth [4].
3. Exercício: no script, adicione um claim `aud` (audiência) e faça a verificação rejeitar tokens emitidos para outro serviço. Resultado esperado: um token com `aud` diferente é rejeitado mesmo com assinatura válida.
4. Leia a cartilha de armazenamento de senhas da OWASP e compare os parâmetros recomendados com os do script [2].

## Vídeos para estudar

- **"OAuth 2 Explained In Simple Terms"**, canal ByteByteGo, cerca de 5 minutos, em inglês. Explica o fluxo do OAuth com desenhos; boa primeira passada. https://www.youtube.com/watch?v=ZV5yTm4pT8g
- **"Entenda de vez OAuth 2.0 e OpenID Connect"**, canal Gbrottas, cerca de 12 minutos, em português. Explicação em português dos dois padrões e de como se relacionam. https://www.youtube.com/watch?v=XAMsFZmJWng
- **"Session Vs JWT: The Differences You May Not Know!"**, canal ByteByteGo, cerca de 7 minutos, em inglês. Compara sessões e tokens e seus custos. https://www.youtube.com/watch?v=fyTxwIa-1U0
- **"What is mTLS? Secure Your Microservices from MITM Attacks"**, canal ByteMonk, em inglês. Introdução ao TLS mútuo entre serviços. https://www.youtube.com/watch?v=uWmZZyaHFEY

## Conecta com

- [Caminho de uma requisição](../01-junior/02-caminho-de-uma-requisicao.md): onde o TLS entra.
- [APIs](../01-junior/03-apis.md): onde tokens e escopos viajam.
- [Rate limiting](../02-pleno/05-rate-limiting.md): defesa contra força bruta.
- [Monólito e microsserviços](../02-pleno/07-monolito-e-microsservicos.md): por que a autenticação entre serviços importa mais.
- [Observabilidade e SLOs](../02-pleno/10-observabilidade-e-slos.md): logs de auditoria e detecção.
- [Permissões de tools em IA](../../06-seguranca/02-permissoes-de-tools.md): menor privilégio aplicado a agentes.

## Fontes

1. "OWASP Top 10", OWASP Foundation. https://owasp.org/Top10/
2. "Password Storage Cheat Sheet", OWASP Cheat Sheet Series. https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
3. RFC 7519, "JSON Web Token (JWT)", IETF. https://www.rfc-editor.org/rfc/rfc7519
4. RFC 6749, "The OAuth 2.0 Authorization Framework", IETF. https://www.rfc-editor.org/rfc/rfc6749
5. RFC 7636, "Proof Key for Code Exchange by OAuth Public Clients", IETF. https://www.rfc-editor.org/rfc/rfc7636
6. "OpenID Connect Core 1.0", OpenID Foundation. https://openid.net/specs/openid-connect-core-1_0.html
7. RFC 8446, "The Transport Layer Security (TLS) Protocol Version 1.3", IETF. https://www.rfc-editor.org/rfc/rfc8446
8. NIST SP 800-207, "Zero Trust Architecture". https://csrc.nist.gov/pubs/sp/800/207/final
