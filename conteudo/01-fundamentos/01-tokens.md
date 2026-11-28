---
titulo: Tokens
etapa: 01 · Fundamentos
ordem: 1
resumo: O modelo lê e escreve pedaços de texto chamados tokens, e é por token que a API cobra, limita e corta a resposta.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

Um token é um pedacinho de texto, parecido com uma sílaba, que o modelo de IA lê e escreve. Tudo o que importa na hora de usar a API (preço, limite de tamanho e corte da resposta) é medido em tokens, não em palavras.

## Por que isso importa

Imagine que você paga um táxi por quilômetro, mas planeja a corrida pensando em minutos. A conta vai surpreender. Com IA acontece o mesmo: você pensa em "palavras" ou "páginas", e a API cobra e limita por token.

Um caso comum: você manda um contrato de 40 páginas com uma pergunta. A API devolve erro de tamanho, ou a resposta vem cortada no meio da frase, ou a fatura do mês assusta. Nos três casos, a causa é a mesma.

Saber contar tokens responde a três perguntas práticas. Quanto essa chamada vai custar? Ela cabe na "memória de trabalho" do modelo (a janela de contexto)? Sobra espaço para a resposta?

## Como funciona

### Do texto aos números

Computadores não entendem letras, só números. Então, antes de qualquer coisa, um programa chamado **tokenizador** (tokenizer) quebra o seu texto em pedaços e troca cada pedaço por um número, o "ID" do token. O modelo só enxerga esses números. Quando ele responde, também produz números, e o tokenizador os converte de volta em texto.

```
"Cancelar assinatura"  ->  ["Can", "celar", " assin", "atura"]  ->  [6854, 49210, 31877, 5129]
```

Os pedaços e números acima são só um exemplo: cada modelo tem o seu "dicionário" de pedaços e quebra o texto do seu jeito.

### Por que não usar palavras inteiras?

Pense num jogo de Lego. Você poderia ter uma peça para cada objeto do mundo, mas a caixa seria gigante. Ou poderia usar só tijolinhos de 1 ponto, e a construção ficaria enorme e trabalhosa. O curso de LLMs da Hugging Face descreve exatamente esse dilema [3]:

- **Uma peça por palavra:** o dicionário vira imenso (só o inglês tem mais de 500 mil palavras), e uma palavra que não está nele vira um "token desconhecido". Além disso, "dog" e "dogs" parecem coisas sem relação.
- **Uma peça por letra:** o dicionário fica minúsculo, mas os textos ficam compridos demais, e uma letra sozinha quase não carrega significado.
- **Peças intermediárias (subpalavras):** palavras comuns ficam inteiras, e palavras raras são montadas com pedaços reaproveitáveis.

As subpalavras são o padrão hoje. Um método clássico se chama **BPE** (byte pair encoding): ele olha muito texto, descobre quais pares de símbolos aparecem juntos com frequência e os transforma em uma peça só [4]. Os autores do artigo que popularizou a ideia mostraram que tratar palavras raras como sequências de pedaços melhorava a tradução automática, justamente por evitar o "dicionário fechado" [4].

### Quanto texto cabe em um token?

Para o inglês, a OpenAI dá duas regras de bolso: um token vale cerca de 4 caracteres, ou cerca de três quartos de uma palavra (100 tokens, mais ou menos 75 palavras). A própria página avisa que são estimativas e que, em outros idiomas, essa relação pode ser diferente [5].

O roadmap aponta que, em português, o texto costuma gastar mais tokens do que o equivalente em inglês, porque os tokenizadores foram pensados principalmente para inglês. Código, JSON, números longos e emojis também tendem a render mais tokens por caractere. O quanto varia, então a única forma segura de saber é medir.

### Cada modelo tem o seu tokenizador

O mesmo texto pode virar quantidades diferentes de tokens em modelos diferentes. A documentação da Anthropic informa que os modelos Claude 4.7 e posteriores usam um tokenizador novo, que gera aproximadamente 30% mais tokens para o mesmo texto do que os modelos anteriores (o aumento exato depende do conteúdo). A recomendação oficial: conte de novo o seu prompt com o modelo que pretende usar [1].

### Onde os tokens aparecem na API

- **Entrada (input):** tudo o que você envia: instruções, histórico da conversa, documentos e a pergunta.
- **Saída (output):** a resposta. O parâmetro `max_tokens` é o teto de quanto o modelo pode escrever. Se a resposta chega ao teto, é cortada.
- **Raciocínio:** alguns modelos "pensam" antes de responder (o recurso se chama thinking), e esses tokens contam no `max_tokens` [6]. Com um teto pequeno demais, a resposta pode terminar logo depois do raciocínio, sem texto nenhum.
- **Preço:** costuma ser cobrado por milhão de tokens, com valores diferentes para entrada e saída. Preços mudam; consulte a página do provedor.

## Na prática

O código abaixo pergunta à Anthropic quantos tokens a sua mensagem tem, antes de enviá-la de verdade. Você vai ver um número como resultado. A contagem é gratuita (tem apenas um limite de requisições por minuto) [1].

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

Segundo a documentação, essa contagem é uma estimativa e pode diferir um pouco do valor realmente cobrado [1]. Depois da chamada real, o campo `usage` da resposta traz os números oficiais.

Para modelos da OpenAI, a biblioteca `tiktoken` conta tokens no seu computador, sem internet [2]. Este código mostra quantos tokens a frase tem e quais são os pedaços:

```python
import tiktoken

enc = tiktoken.encoding_for_model("gpt-4o")      # carrega o tokenizador desse modelo
ids = enc.encode("Cancelar assinatura")           # texto vira lista de números
print(len(ids), [enc.decode([i]) for i in ids])   # quantos tokens e quais pedaços
assert enc.decode(ids) == "Cancelar assinatura"   # converter de volta devolve o texto original
```

## Decisões e trade-offs

- **Contar no seu computador ou pela API?** O `tiktoken` é instantâneo e funciona offline, mas só vale para tokenizadores da OpenAI. Para Claude, use o endpoint de contagem [1].
- **Planeje a saída.** O que cabe na entrada não é o que cabe no total: reserve espaço para a resposta.
- **Para gastar menos tokens:** tire texto irrelevante, resuma conversas antigas, use formatos enxutos. Mas corte com cuidado: cortar demais piora a resposta, então teste.
- **Ao trocar de modelo,** recalcule custo e limites.
- **Cache e batch** são outras formas de reduzir custo, tratadas na etapa de custo e latência.

## Erros comuns

- Estimar o custo pelo número de palavras e esquecer a saída.
- Reaproveitar a contagem de um modelo em outro.
- Usar `tiktoken` para estimar tokens de Claude: são tokenizadores diferentes.
- Definir `max_tokens` baixo demais e achar que o modelo "travou".
- Medir só com texto limpo em inglês e esquecer tabelas, código e acentos do dado real.
- Esquecer que imagens e PDFs também viram tokens [1].

## Como estudar

1. Assista à parte de tokenização do vídeo de Karpathy [7] e leia o capítulo de tokenizadores da Hugging Face [3].
2. Leia a página de contagem de tokens da Claude Docs [1].
3. Exercício: pegue 5 textos seus (um e-mail, um trecho de código, um JSON, um parágrafo em inglês e a tradução em português). Conte os tokens e calcule tokens por caractere de cada um. Qual gasta mais?

## Conecta com

- [Janela de contexto](05-janela-de-contexto.md): o limite em tokens que entrada e saída dividem.
- [Temperatura e top-p](02-temperatura-e-top-p.md): como o próximo token é escolhido.
- [Embeddings](08-embeddings.md): também partem de texto dividido em tokens.

## Fontes

1. Claude Docs, "Token counting", Anthropic. https://platform.claude.com/docs/en/build-with-claude/token-counting (roadmap)
2. tiktoken, OpenAI. https://github.com/openai/tiktoken (roadmap)
3. "Tokenization" (capítulo do LLM Course), Hugging Face. https://huggingface.co/learn/llm-course/chapter2/4
4. Sennrich, Haddow, Birch, "Neural Machine Translation of Rare Words with Subword Units". https://arxiv.org/abs/1508.07909
5. "What are tokens and how to count them?", OpenAI Help Center. https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them
6. Claude Haiku 5.5 migration guide, Anthropic (seções "Configure thinking" e "Recount tokens"). https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide
7. Andrej Karpathy, "Deep Dive into LLMs like ChatGPT" (vídeo). https://www.youtube.com/watch?v=7xTGNNLPyMI (roadmap)
