---
titulo: Tokens
etapa: 01 · Fundamentos
ordem: 1
resumo: O modelo lê e escreve pedaços de texto chamados tokens, e é por token que a API cobra, limita e corta a resposta.
tempo_leitura: 13 min
video: videos/01-fundamentos/tokens.mp4
atualizado_em: 2026-11-29
---

## Em um parágrafo

Um token é um pedacinho de texto, parecido com uma sílaba, que o modelo de IA lê e escreve. Tudo o que importa na hora de usar a API (preço, limite de tamanho e corte da resposta) é <mark>medido em tokens, não em palavras</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 160" role="img" aria-label="Mapa de uma chamada à API: a pergunta passa pelo tokenizador e vira tokens (IDs como 25418); o modelo só vê esses números e devolve tokens de saída, que viram a resposta. Os tokens de entrada definem o preço de entrada e se o texto cabe na janela; os de saída definem o preço de saída e o corte em max_tokens."><defs><marker id="seta-t" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0" y="20" width="100" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="50.0" y="49.0" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pergunta</text><text x="50.0" y="67.0" text-anchor="middle" font-size="11" fill="var(--muted)">Como cancelo…</text><line x1="102" y1="52.0" x2="122" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-t)"/><rect x="124" y="20" width="100" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="174.0" y="49.0" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Tokenizador</text><text x="174.0" y="67.0" text-anchor="middle" font-size="11" fill="var(--muted)">corta em pedaços</text><line x1="226" y1="52.0" x2="246" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-t)"/><rect x="248" y="20" width="100" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="298.0" y="49.0" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Tokens</text><text x="298.0" y="67.0" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--gold)">[25418, …]</text><line x1="350" y1="52.0" x2="370" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-t)"/><rect x="372" y="20" width="100" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="422.0" y="49.0" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Modelo</text><text x="422.0" y="67.0" text-anchor="middle" font-size="11" fill="var(--muted)">só vê números</text><line x1="474" y1="52.0" x2="494" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-t)"/><rect x="496" y="20" width="100" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="546.0" y="49.0" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Tokens</text><text x="546.0" y="67.0" text-anchor="middle" font-size="11" fill="var(--gold)">IDs de saída</text><line x1="598" y1="52.0" x2="618" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-t)"/><rect x="620" y="20" width="100" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="670.0" y="49.0" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Resposta</text><text x="670.0" y="67.0" text-anchor="middle" font-size="11" fill="var(--muted)">Para cancelar…</text><line x1="298" y1="84" x2="298" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="298" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">preço de entrada</text><text x="298" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">cabe na janela?</text><line x1="546" y1="84" x2="546" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="546" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">preço de saída</text><text x="546" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">corte em max_tokens</text></svg></figure>

## Por que isso importa

Imagine que você paga um táxi por quilômetro, mas planeja a corrida pensando em minutos. A conta vai surpreender. Com IA acontece o mesmo: você pensa em "palavras" ou "páginas", e a API cobra e limita por token.

Um caso comum: você manda um contrato de 40 páginas com uma pergunta. A API devolve erro de tamanho, ou a resposta vem cortada no meio da frase, ou a fatura do mês assusta. <mark>Nos três casos, a causa é a mesma.</mark>

Saber contar tokens responde a três perguntas práticas:

1. Quanto essa chamada vai custar?
2. Ela cabe na "memória de trabalho" do modelo (a **janela de contexto**, o limite de texto que o modelo consegue considerar de uma vez)?
3. Sobra espaço para a resposta?

## Como funciona

### Do texto aos números, passo a passo

Computadores só entendem números. Por isso existe um programa chamado **tokenizador** (tokenizer), que faz a ponte entre o seu texto e o modelo. Ele trabalha em quatro passos:

1. **Receber o texto.** Por exemplo: `Como cancelo minha assinatura?`
2. **Cortar em pedaços.** O tokenizador consulta o seu "dicionário" de pedaços (o **vocabulário**) e corta o texto nos maiores pedaços que conhece.
3. **Trocar cada pedaço por um número.** Cada pedaço do vocabulário tem um número fixo, o **ID** do token.
4. **Entregar a lista de IDs ao modelo.** O modelo só enxerga esses números. Quando ele responde, também produz IDs, e o tokenizador faz o caminho inverso (IDs viram pedaços, pedaços viram texto).

Veja um exemplo real, rodado com a biblioteca `tiktoken` e o tokenizador do GPT-4o (a lista de IDs é a que o modelo recebe):

```
'Como cancelo minha assinatura?'  ->  6 tokens
IDs:     [25418, 81021, 4299, 20427, 152389, 30]
Pedaços: ['Como', ' canc', 'elo', ' minha', ' assinatura', '?']
```

Repare em dois detalhes. O espaço antes da palavra faz parte do pedaço (`' minha'`, não `'minha'`). E "cancelo" foi partido em `' canc'` e `'elo'`: o tokenizador não "entende" português, <mark>ele só usa os pedaços que viu com frequência</mark> ao ser construído.

![Diagrama: a frase "Como cancelo minha assinatura?" é cortada pelo tokenizador em 6 pedaços (Como, canc, elo, minha, assinatura, ?), cada um com seu número: 25418, 81021, 4299, 20427, 152389 e 30. O modelo só vê essa lista de números. A mesma pergunta em inglês dá 7 tokens.](./img/tokens-texto-para-ids.png)

### Por que não usar palavras inteiras?

Pense num jogo de Lego: uma peça para cada objeto do mundo daria uma caixa gigante, e só tijolinhos de 1 ponto dariam construções enormes. O curso de LLMs da Hugging Face descreve esse dilema [3]:

- **Uma peça por palavra:** o dicionário vira imenso (só o inglês tem mais de 500 mil palavras), e palavra fora dele vira "token desconhecido". Além disso, "dog" e "dogs" parecem sem relação.
- **Uma peça por letra:** o dicionário fica minúsculo, mas os textos ficam compridos demais (uma palavra pode virar 10 ou mais tokens), e uma letra sozinha quase não carrega significado.
- **Peças intermediárias (subpalavras):** palavras comuns ficam inteiras, e palavras raras são montadas com pedaços reaproveitáveis. É o que a Hugging Face ilustra com "annoyingly", que vira "annoying" + "ly".

As subpalavras são o padrão hoje.

### Como o dicionário de pedaços nasce: BPE, passo a passo

O método mais usado para construir esse dicionário se chama **BPE** (byte pair encoding, "codificação por pares de bytes"). A ideia é de compressão de dados, e foi aplicada a tradução automática por Sennrich, Haddow e Birch em 2016, para lidar melhor com palavras raras [4].

A receita do BPE é simples. Imagine um jogo de dominó: você olha para muito texto, acha o par de peças vizinhas que mais aparece e cola as duas numa peça nova. Depois repete.

Vamos fazer isso com o exemplo de brinquedo do curso da Hugging Face [8]. O texto de treino tem só cinco palavras, com quantas vezes cada uma aparece: `hug` (10), `pug` (5), `pun` (12), `bun` (4) e `hugs` (5).

1. **Ponto de partida.** Cada palavra é cortada em letras, e o vocabulário inicial é o conjunto de letras: `b, g, h, n, p, s, u`.
2. **Contar pares vizinhos.** O par `u`+`g` aparece 20 vezes (em hug, pug e hugs, somando 10 + 5 + 5). O par `p`+`u` aparece 17, e `u`+`n` aparece 16. O campeão é `u`+`g`.
3. **Juntar o campeão.** Nasce o pedaço `ug`, e a regra "junte `u` com `g`" é guardada.
4. **Repetir.** Agora `u`+`n` (16 vezes) lidera, e nasce `un`. Na rodada seguinte, `h`+`ug` (15 vezes) vence, e nasce `hug`.

Veja o algoritmo em Python (escrito do zero); a saída confirma o exemplo do curso:

```
vocab inicial: ['b', 'g', 'h', 'n', 'p', 's', 'u']
passo 1: top pares [(('u', 'g'), 20), (('p', 'u'), 17), (('u', 'n'), 16)] -> junta u+g (20x)
   corpus: {'h ug': 10, 'p ug': 5, 'p u n': 12, 'b u n': 4, 'h ug s': 5}
passo 2: top pares [(('u', 'n'), 16), (('h', 'ug'), 15), (('p', 'u'), 12)] -> junta u+n (16x)
passo 3: top pares [(('h', 'ug'), 15), (('p', 'un'), 12), (('p', 'ug'), 5)] -> junta h+ug (15x)
vocab final: ['b', 'g', 'h', 'n', 'p', 's', 'u', 'ug', 'un', 'hug']
```

Depois do treino, o tokenizador aplica as regras, na ordem aprendida, a qualquer texto novo:

```
hugs -> ['hug', 's']
bug  -> ['b', 'ug']
pugs -> ['p', 'ug', 's']
```

Um tokenizador real faz o mesmo, com muito mais texto e muito mais rodadas, até o vocabulário atingir o tamanho desejado. O tokenizador usado pelo GPT-4o tem cerca de 200 mil entradas; o da geração anterior, cerca de 100 mil.

![Três quadros em sequência mostram o BPE juntando pares no exemplo de brinquedo com as palavras hug (10 vezes), pug (5), pun (12), bun (4) e hugs (5), todas cortadas em letras. No passo 1, o par u + g aparece 20 vezes e vira o pedaço "ug". No passo 2, o par u + n aparece 16 vezes e vira "un". No passo 3, o par h + ug aparece 15 vezes e vira "hug". Em cada quadro, o vocabulário (inicialmente b, g, h, n, p, s, u) ganha um pedaço novo: ug, depois un, depois hug.](./img/bpe-juntando-pares.png)

### Mas e se aparecer uma letra que o tokenizador nunca viu?

Boa pergunta, e o exemplo `mug` mostra o problema: com um vocabulário de letras, o `m` não existe, e viraria "desconhecido". Os tokenizadores modernos resolvem isso trabalhando com **bytes** em vez de letras. Todo texto, em qualquer idioma ou emoji, é uma sequência de bytes, e os 256 bytes possíveis sempre estão no vocabulário. Dá para ver isso no `tiktoken`, que devolve os bytes de cada token:

```
ação  -> 1 token:  [b'a\xc3\xa7\xc3\xa3o']
😀    -> 1 token:  [b'\xf0\x9f\x98\x80']
日本語 -> 2 tokens: [b'\xe6\x97\xa5\xe6\x9c\xac', b'\xe8\xaa\x9e']
```

<mark>Se um pedaço não existir no vocabulário, o texto desce para pedaços menores, até os bytes soltos.</mark>

### Quanto texto cabe em um token?

Para o inglês, a OpenAI dá regras de bolso: um token vale cerca de 4 caracteres, ou cerca de três quartos de uma palavra (100 tokens, mais ou menos 75 palavras). A própria página avisa que são estimativas, e que em outros idiomas a relação pode ser diferente [5].

Medidas com tiktoken em textos curtos (entre parênteses, caracteres por token; quanto maior, mais texto cabe em cada token):

| Texto | `o200k_base` | `cl100k_base` |
|---|---|---|
| Frase em inglês (77 caracteres) | 16 tokens (4,81) | 16 tokens (4,81) |
| Frase equivalente em português (83 caracteres) | 15 tokens (5,53) | 21 tokens (3,95) |
| Trecho de JSON (81 caracteres) | 32 tokens (2,53) | 32 tokens (2,53) |
| Trecho de código Python (51 caracteres) | 21 tokens (2,43) | 21 tokens (2,43) |
| 31 dígitos de um número | 11 tokens (2,82) | 11 tokens (2,82) |
| Cinco emojis `😀` | 5 tokens (1,00) | 10 tokens (0,50) |

Três lições (são medidas em frases curtas, não um benchmark; o seu texto vai dar números diferentes):

- **Português não é necessariamente mais caro.** No tokenizador antigo (`cl100k_base`), a frase em português gastou 21 tokens, contra 15 no mais novo. Os tokenizadores mais recentes foram treinados com mais texto multilíngue, e a diferença diminuiu. Em outros modelos e idiomas, o resultado pode ser diferente. <mark>Só medindo você descobre.</mark>
- **JSON, código e números "gastam" mais.** Aspas, chaves, dois-pontos e dígitos viram muitos tokens pequenos. Se você manda muito JSON, a conta sobe.

### Cada modelo tem o seu tokenizador

O mesmo texto pode virar quantidades diferentes de tokens em modelos diferentes. A documentação da Anthropic informa que os modelos Claude 4.7 e posteriores usam um tokenizador mais novo, que gera aproximadamente 30% mais tokens para o mesmo texto do que os modelos anteriores (o aumento exato depende do conteúdo). A recomendação oficial é <mark>recontar o seu prompt com o modelo que pretende usar</mark>. Ao migrar, um `max_tokens` calibrado para o modelo antigo pode cortar a resposta do novo [1][6].

### Onde os tokens aparecem na API

- **Entrada (input):** tudo o que você envia: instruções, histórico da conversa, documentos e a pergunta. Imagens e PDFs também viram tokens.
- **Saída (output):** a resposta. O parâmetro `max_tokens` é o teto de quanto o modelo pode escrever. <mark>Se a resposta chega ao teto, é cortada</mark>, e a API sinaliza isso com `stop_reason: "max_tokens"`.
- **Raciocínio:** alguns modelos "pensam" antes de responder (o recurso se chama thinking), e esses tokens contam no `max_tokens`. Com um teto pequeno demais, a resposta pode terminar logo depois do raciocínio, sem texto nenhum. Na OpenAI, os tokens de raciocínio não aparecem como texto, mas são cobrados como saída [5].
- **Preço:** costuma ser cobrado por milhão de tokens (MTok), com valores diferentes para entrada e saída. Em nov/2026, a página de preços da Anthropic lista para o `claude-haiku-5-5` (prompts de até 100.000 tokens) US$ 0,10 por MTok de entrada e US$ 0,50 por MTok de saída. Uma chamada com 2.000 tokens de entrada e 500 de saída custaria então 2.000 x 0,10 / 1.000.000 + 500 x 0,50 / 1.000.000 = US$ 0,0002 + US$ 0,00025 = US$ 0,00045. Preços mudam; consulte sempre a página do provedor [7].

<figure class="diagrama"><svg viewBox="0 0 720 196" role="img" aria-label="Orçamento de uma chamada: a janela de contexto precisa caber a entrada (2.000 tokens de instruções, histórico, documentos e pergunta) e a saída. A saída tem teto em max_tokens e inclui o raciocínio, se houver, e a resposta (500 tokens). Custo com claude-haiku-5-5: 2.000 × US$ 0,10 por milhão = US$ 0,0002, mais 500 × US$ 0,50 por milhão = US$ 0,00025, total cerca de US$ 0,00045. Se a saída bate no teto, stop_reason vem como max_tokens e a resposta é cortada."><path d="M0,30 V22 H720 V30" fill="none" stroke="var(--muted)"/><text x="360" y="14" text-anchor="middle" font-size="12" fill="var(--muted)">janela de contexto: entrada + saída têm de caber</text><path d="M450,58 V50 H720 V58" fill="none" stroke="var(--gold)"/><text x="585" y="44" text-anchor="middle" font-size="12" fill="var(--gold)" font-family="var(--font-mono)">max_tokens = teto da saída</text><rect x="0" y="66" width="440" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="220" y="94" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Entrada · 2.000 tokens</text><text x="220" y="113" text-anchor="middle" font-size="11" fill="var(--muted)">instruções, histórico, documentos, pergunta</text><rect x="450" y="66" width="270" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><line x1="545" y1="74" x2="545" y2="122" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="497" y="94" text-anchor="middle" font-size="12" fill="var(--ink-soft)">raciocínio</text><text x="497" y="111" text-anchor="middle" font-size="11" fill="var(--muted)">(se houver)</text><text x="632" y="94" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Saída · 500</text><text x="632" y="113" text-anchor="middle" font-size="11" fill="var(--muted)">a resposta</text><text x="220" y="156" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--muted)">2.000 × US$ 0,10/MTok = US$ 0,0002</text><text x="585" y="156" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--muted)">500 × US$ 0,50/MTok = US$ 0,00025</text><text x="720" y="186" text-anchor="end" font-size="13" font-weight="600" font-family="var(--font-mono)" fill="var(--gold)">total ≈ US$ 0,00045</text><text x="0" y="186" font-size="12" fill="var(--muted)">Saída bateu no teto → stop_reason: "max_tokens", resposta cortada</text></svg></figure>

## Na prática

### Sem código

Faça o exercício do BPE no papel. Escreva cinco palavras parecidas (por exemplo `casa`, `casal`, `casas`, `asa`, `sala`), corte cada uma em letras, conte qual par de letras vizinhas mais aparece e "cole" esse par num pedaço novo. Repita duas vezes e veja como os pedaços mais comuns viram peças únicas.

Depois estime o custo de um texto seu sem ferramenta nenhuma. Conte as palavras e use a regra de bolso (100 tokens para cada 75 palavras, em inglês; em português costuma ser parecido ou um pouco mais). Multiplique pelo preço por milhão de tokens e compare com a ideia que você tinha de "quanto custa mandar este texto".

Se quiser ver um chat tropeçar nos pedaços, peça a um assistente (como o Claude, em claude.ai) para contar as letras de uma palavra longa e inventada. Ele enxerga tokens, não letras, então pode errar. Observe se erra e como justifica.

### Com código

O código abaixo pergunta à Anthropic quantos tokens a sua mensagem tem, antes de enviá-la de verdade. Você vai ver um número como resultado. A contagem é gratuita, com um limite de requisições por minuto que depende do seu nível de uso [1].

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
import anthropic

client = anthropic.Anthropic()  # lê a chave ANTHROPIC_API_KEY do ambiente

resposta = client.messages.count_tokens(
    model="claude-haiku-5-5",  # conte com o modelo que você vai usar de verdade
    system="Você é um assistente de suporte.",  # instrução geral para o modelo
    messages=[{"role": "user", "content": "Como cancelo minha assinatura?"}],  # a pergunta
)
print(resposta.input_tokens)  # mostra só os tokens de entrada
```

A documentação mostra o mesmo padrão, com saída no formato `{ "input_tokens": 14 }` para um exemplo dela. O seu número depende do texto e do modelo.

Segundo a documentação, essa contagem é uma **estimativa** e pode diferir um pouco do valor realmente cobrado; tokens que a Anthropic adiciona por otimizações internas não são cobrados [1]. Depois da chamada real, o campo `usage` da resposta traz os números oficiais.

Para modelos da OpenAI, a biblioteca `tiktoken` conta tokens no seu computador, sem chave de API. O código abaixo mostra quantos tokens a frase tem e quais são os pedaços. A saída (com `tiktoken` 0.14.0) está logo depois:

```python
import tiktoken

enc = tiktoken.encoding_for_model("gpt-4o")   # carrega o tokenizador desse modelo
frase = "Como cancelo minha assinatura?"
ids = enc.encode(frase)                        # texto vira lista de números
print(len(ids), ids)                           # quantos tokens e quais IDs
print([enc.decode([i]) for i in ids])          # o texto de cada pedaço
assert enc.decode(ids) == frase                # converter de volta devolve o texto original
```

```
6 [25418, 81021, 4299, 20427, 152389, 30]
['Como', ' canc', 'elo', ' minha', ' assinatura', '?']
```

Pequenas mudanças alteram o resultado: o mesmo tokenizador dá IDs diferentes para `red`, `Red` e ` red` (com espaço na frente). Para o modelo, são três "palavras" diferentes.

Um cuidado: o `tiktoken` só conta texto puro. Numa chamada real, a estrutura da mensagem, ferramentas, imagens e arquivos também somam tokens [5].

## Decisões e trade-offs

- **Contar no seu computador ou pela API?** O `tiktoken` é instantâneo e funciona offline, mas só vale para tokenizadores da OpenAI. Para Claude, use o endpoint de contagem.
- **Planeje a saída.** Reserve espaço para a resposta, e mais ainda se o modelo usa thinking.
- **Para gastar menos tokens:** tire texto irrelevante, resuma conversas antigas, prefira formatos enxutos (a tabela acima mostra que JSON rende só cerca de 2,5 caracteres por token). Mas corte com cuidado: cortar demais piora a resposta, então teste.
- **Ao trocar de modelo,** recalcule custo e limites. Imagens grandes também podem custar mais tokens em modelos mais novos.
- **Cache e batch** são outras formas de reduzir custo, tratadas na etapa de custo e latência.

## Erros comuns

- Estimar o custo pelo número de palavras e esquecer a saída.
- Definir `max_tokens` baixo demais e achar que o modelo "travou". Com thinking ativo, a resposta pode parar antes de qualquer texto.
- Medir só com texto limpo em inglês e esquecer JSON, código e números do dado real.
- Esperar que o modelo "veja letras": ele vê pedaços, e por isso tarefas como contar letras de uma palavra são difíceis para ele.

## Resumo para fixar

- Token é o pedaço de texto que o modelo realmente lê. É por token que se cobra, se limita e se corta a resposta.
- O tokenizador corta o texto em pedaços do seu vocabulário e troca cada um por um ID. O modelo só vê os IDs.
- O vocabulário nasce do BPE: junta-se repetidamente o par de pedaços mais frequente. Palavras comuns viram um token só, palavras raras viram vários.
- Cada modelo tem o seu tokenizador. Conte sempre com o modelo que você vai usar; no Claude, use `client.messages.count_tokens`.
- A regra "4 caracteres por token" vale para prosa em inglês. JSON, código, números e emojis gastam mais tokens por caractere.
- Entrada, saída e raciocínio dividem o orçamento. Reserve `max_tokens` com folga.

## Para ir além

- **Ganho do BPE na tradução.** No artigo de 2016, tratar palavras raras como subpalavras melhorou a tradução em 1,1 ponto de BLEU (uma nota de qualidade de tradução) de inglês para alemão e 1,3 de inglês para russo [4].
- **Tamanho dos vocabulários.** O `o200k_base`, do GPT-4o, tem 200.019 entradas segundo o `tiktoken`; o `cl100k_base`, da geração anterior, tem 100.277 [2].
- **BPE em nível de bytes.** É a variante usada no GPT-2, e é o que garante que nenhum texto fique "desconhecido" [3].
- **Detalhes de maiúsculas e espaços.** O tokenizador do GPT-4o dá os IDs 1291, 7805 e 3592 para `red`, `Red` e ` red` [5].
- **Contagem estimada.** A contagem do endpoint da Anthropic é uma estimativa; tokens que a empresa adiciona por otimizações internas não são cobrados [1].
- **Migração de modelo.** Ao migrar para um modelo novo, as contagens de `usage` sobem e o mesmo número de tokens comporta menos texto [6].

## Como estudar

1. Assista a um dos vídeos em português da seção abaixo e leia o capítulo de tokenizadores da Hugging Face e a página de contagem de tokens da Claude Docs [1][3].
2. Exercício: pegue 5 textos seus (um e-mail, um trecho de código, um JSON, um parágrafo em inglês e a tradução em português). Rode `tiktoken.get_encoding("o200k_base")` em cada um, calcule caracteres por token e ordene do mais "caro" para o mais "barato". O resultado esperado: prosa fica perto de 4 a 5 caracteres por token, enquanto JSON e código ficam perto de 2,5.

## Vídeos para estudar

- **"Let's build the GPT Tokenizer"**, canal Andrej Karpathy, cerca de 2h13, em inglês. Constrói um tokenizador BPE do zero em código. Serve para quem programa e quer o mecanismo a fundo. https://www.youtube.com/watch?v=zduSFxRajkE
- **"O que são tokens?"**, canal Fernanda Kipper, cerca de 24 minutos, em português. Introdução em português ao conceito de token, para o primeiro contato. https://www.youtube.com/watch?v=tAhmBB_LSsc
- **"Tokens: A Base da Linguagem para a IA - @CursoemVideo Inteligência Artificial"**, canal Curso em Vídeo, cerca de 19 minutos, em português. Aula sobre tokens como base da linguagem da IA, sem pré-requisitos. https://www.youtube.com/watch?v=JfJJIrOhWwQ

## Conecta com

- [Janela de contexto](05-janela-de-contexto.md): o limite em tokens que entrada e saída dividem.
- [Temperatura e top-p](02-temperatura-e-top-p.md): como o próximo token é escolhido.
- [Embeddings](08-embeddings.md): também partem de texto dividido em tokens.
- [Chunking](../02-rag/01-chunking.md): o tamanho de cada trecho em RAG costuma ser medido em tokens.
- [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md): outra forma de reduzir o custo dos tokens de entrada repetidos.

## Fontes

1. Claude Docs, "Token counting", Anthropic. https://platform.claude.com/docs/en/build-with-claude/token-counting (roadmap)
2. tiktoken, OpenAI (README). https://github.com/openai/tiktoken (roadmap)
3. "Tokenization" (capítulo do LLM Course), Hugging Face. https://huggingface.co/learn/llm-course/chapter2/4
4. Sennrich, Haddow, Birch, "Neural Machine Translation of Rare Words with Subword Units" (2016). https://arxiv.org/abs/1508.07909
5. "What are tokens and how to count them?", OpenAI Help Center. https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them
6. Claude Haiku 5.5 migration guide, Anthropic (seções "Recount tokens" e "Configure thinking"). https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide
7. Claude Docs, "Pricing", Anthropic (preços por milhão de tokens; consulte a página, que muda). https://platform.claude.com/docs/en/about-claude/pricing
8. "Byte-Pair Encoding tokenization" (capítulo 6 do LLM Course), Hugging Face. https://huggingface.co/learn/llm-course/chapter6/5
9. Andrej Karpathy, "Deep Dive into LLMs like ChatGPT" (vídeo). https://www.youtube.com/watch?v=7xTGNNLPyMI (roadmap)
10. Andrej Karpathy, "Let's build the GPT Tokenizer" (vídeo). https://www.youtube.com/watch?v=zduSFxRajkE
