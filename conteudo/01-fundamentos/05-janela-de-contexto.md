---
titulo: Janela de contexto
etapa: 01 · Fundamentos
ordem: 5
resumo: "A janela de contexto é a \"mesa de trabalho\" do modelo em cada chamada: tudo o que ele pode consultar cabe ali, e o espaço é limitado."
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

A janela de contexto é a mesa onde o modelo espalha tudo o que precisa para responder: suas instruções, a conversa até agora, os documentos que você mandou e a própria resposta. O que não está sobre a mesa, o modelo não enxerga.

## Por que isso importa

Imagine um colega muito inteligente que, toda vez que você fala com ele, acorda sem lembrar de nada. Para ele ajudar, você precisa entregar uma pasta com tudo: o que combinaram antes, os documentos e a pergunta nova. A pasta tem tamanho máximo.

É exatamente assim que um modelo de linguagem (o "cérebro" por trás de chatbots como o Claude e o ChatGPT) funciona. Ele não guarda memória entre uma chamada e outra. A sensação de conversa vem de o programa reenviar o histórico inteiro a cada mensagem nova.

Isso traz três consequências práticas:

- **Custo e demora crescem.** Num chat com 40 mensagens, cada nova pergunta reenvia as 39 anteriores.
- **Existe um limite duro.** Se a pasta não cabe, a chamada falha ou a resposta é cortada.
- **Mais papel na mesa nem sempre ajuda.** A documentação da Anthropic descreve o *context rot* ("apodrecimento do contexto"): quanto mais texto na janela, mais a precisão e a capacidade de lembrar detalhes diminuem [1].

Um exemplo: você cola o manual inteiro de 300 páginas em todo prompt de um assistente de suporte. Cabe, mas cada pergunta fica cara e lenta, e às vezes o modelo responde com base na seção errada. Entender a janela ajuda você a decidir o que entra em cada chamada.

## Como funciona

### Primeiro a intuição: o que ocupa espaço

Pense na janela como uma folha de papel de tamanho fixo. Tudo o que você escreve nela ocupa espaço, e a resposta do modelo também.

```
┌─────────────────── janela de contexto ───────────────────┐
│ instruções │ tools │ histórico │ documentos │ pergunta │ resposta │
└───────────────────────────────────────────────────────────┘
```

Segundo a documentação da Claude API, tudo na requisição conta [1]:

- o *system prompt* (as instruções gerais que você dá ao modelo);
- cada mensagem da conversa, incluindo imagens e documentos;
- as definições de *tools* (as funções que o modelo pode pedir para executar);
- a resposta gerada, incluindo o "raciocínio" interno do modelo (thinking), quando ativado.

A medida de espaço é o *token*, um pedaço de texto parecido com uma sílaba (veja [Tokens](./01-tokens.md)). Cada resposta da API traz um campo `usage` dizendo quanto foi consumido [1].

### Quanto cabe

Em nov/2026, segundo a documentação [1], modelos como Claude Opus 5.5, Sonnet 5.5 e Haiku 5.5 têm janela de 1 milhão de tokens. Modelos Claude mais antigos têm 200 mil. Uma única chamada em modelo de 1 milhão pode gerar até 128 mil tokens de saída (o limite que você controla com `max_tokens`) [1].

Outro detalhe: no Haiku 5.5, prompts acima de 100.000 tokens custam mais; nos demais modelos de 1 milhão, o preço é o padrão [1]. Esses números mudam, então confira a tabela de modelos da documentação antes de planejar. GPT e Gemini também têm janelas grandes, cada um com limites e preços próprios.

### O que acontece quando passa do limite

- Se só a sua entrada já é maior que a janela, a API devolve erro 400 ("prompt is too long") [1].
- Nos modelos Claude 4.5 e mais novos, se entrada mais `max_tokens` passa do limite, a chamada é aceita, mas a geração para ao bater no teto, com `stop_reason: "model_context_window_exceeded"` [1]. O `stop_reason` é um campo que diz por que a resposta terminou. Seu código deve olhar para ele.

### A qualidade cai antes do limite

Ter espaço não significa que o modelo vai usar bem tudo o que está ali. Um estudo conhecido, "Lost in the Middle", mostrou que os modelos aproveitam melhor a informação no começo e no fim do texto, e pioram quando o dado importante está no meio, mesmo em modelos feitos para textos longos [2]. O estudo é de 2023 e os modelos melhoraram, mas a lição continua válida.

A Anthropic explica que o modelo tem uma espécie de "orçamento de atenção": cada token novo gasta um pouco dele [3]. Por isso o contexto deve ser tratado como um recurso finito, com retorno decrescente. A meta é o menor conjunto de tokens úteis que produz o resultado desejado [3].

### O que fazer quando a conversa cresce

- **Resumir (compaction).** Perto do limite, o histórico é resumido e a conversa continua com o resumo numa janela nova. A Claude API tem esse recurso no servidor, em beta, para modelos Claude 4.6 e mais novos [1].
- **Limpar o que já foi usado.** Apagar resultados antigos de tools é uma forma simples de liberar espaço [1][3].
- **Buscar só na hora de precisar.** Em vez de colocar tudo na mesa, o sistema guarda referências (nomes de arquivo, consultas) e traz o conteúdo quando necessário [3]. É a ideia por trás do RAG (veja [RAG](../02-rag/00-visao-geral.md)).
- **Anotar fora da janela.** Gravar notas em um arquivo ou banco e reler depois.

Mais sobre isso em [Context engineering](../05-custo-e-latencia/03-context-engineering.md).

## Na prática

O código abaixo conta quantos tokens uma mensagem usa antes de enviá-la, depois faz a chamada de verdade e mostra o consumo. Você vai ver um número de tokens, o uso real e um aviso se a resposta bateu no limite. A contagem usa o endpoint de token counting, que é gratuito e só estima [4].

```python
import anthropic

# Cria o cliente; ele lê a chave ANTHROPIC_API_KEY do ambiente
client = anthropic.Anthropic()

# Lê um texto longo e monta a mensagem no formato da API
mensagens = [{"role": "user", "content": open("manual.txt").read()}]

# Pergunta à API quantos tokens essa entrada usaria (não gera resposta)
contagem = client.messages.count_tokens(
    model="claude-sonnet-5-5",
    messages=mensagens,
)
# O número total de tokens de entrada vem no campo input_tokens
print("Tokens de entrada:", contagem.input_tokens)

# Agora faz a chamada de verdade
resposta = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=1024,          # limite de tokens da resposta
    messages=mensagens,
)

# usage mostra quanto foi realmente consumido
print(resposta.usage)

# Se a resposta parou por falta de espaço, avisa
if resposta.stop_reason == "model_context_window_exceeded":
    print("A resposta bateu no limite da janela: reduza a entrada.")
```

A documentação avisa que a contagem é uma estimativa, e que modelos mais novos (a partir do Claude Opus 4.7) usam um tokenizador (o "cortador de texto em tokens") que gera cerca de 30% mais tokens para o mesmo texto do que modelos anteriores. Por isso, conte sempre com o modelo que você vai usar de fato [4].

Um exercício sem código: some o tamanho do seu system prompt, das tools, do histórico médio e dos documentos. Se o histórico domina, você precisa de resumo. Se os documentos dominam, precisa de uma busca melhor.

## Decisões e trade-offs

| Situação | Abordagem comum |
|---|---|
| Um documento que cabe com folga | Colocar inteiro no prompt, com a pergunta depois |
| Base grande ou que muda | RAG: buscar só os trechos relevantes |
| Conversa ou agente longo | Resumir, limpar resultados antigos, usar memória externa |
| Mesmo prefixo repetido em toda chamada | [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md) (reduz custo e tempo, mas o espaço continua ocupado) [1] |

- **Janela grande não substitui busca.** Ela responde "cabe?", não "o modelo vai achar?" nem "quanto custa?".
- **Organize bem.** Em documentos longos, a Anthropic recomenda pedir primeiro que o modelo extraia os trechos relevantes e só depois execute a tarefa [5].
- **Reserve espaço para a resposta.** O `max_tokens` também sai da janela.
- **Teste com os seus dados.** Testes de "agulha no palheiro" não representam seu caso.

## Erros comuns

- Achar que o modelo "lembra" de chamadas anteriores sem você reenviar o histórico.
- Encher o prompt "por garantia" e acabar com custo alto e resposta pior.
- Esquecer que tools, imagens e thinking também consomem espaço.
- Ignorar o `stop_reason` e tratar uma resposta cortada como completa.
- Achar que o limite divulgado é o limite de qualidade: a qualidade cai antes.
- Deixar a informação decisiva enterrada no meio de um texto enorme.

## Como estudar

1. Assista a *Intro to Large Language Models*, de Andrej Karpathy (roadmap), para ter uma visão geral de como um modelo funciona.
2. Leia a página Context windows da documentação da Claude [1] e depois o artigo sobre context engineering [3].
3. Exercício: pegue um texto longo seu e faça a mesma pergunta com o trecho relevante no começo, no meio e no fim. Compare as respostas e anote os tokens usados em cada caso.

## Conecta com

- [Tokens](./01-tokens.md): a unidade em que a janela é medida.
- [Alucinação](./06-alucinacao.md): sem a informação na janela, o modelo completa com algo que parece certo.
- [Embeddings](./08-embeddings.md): a base da busca que decide o que entra na janela.
- [Prompting](./03-prompting.md): como organizar o que vai na janela.
- [Context engineering](../05-custo-e-latencia/03-context-engineering.md): como gerenciar o contexto em agentes longos.
- [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md): como reaproveitar partes repetidas do contexto.

## Fontes

1. Claude Docs, Context windows. Anthropic. https://platform.claude.com/docs/en/build-with-claude/context-windows (roadmap)
2. Liu, N. F. et al. Lost in the Middle: How Language Models Use Long Contexts. arXiv:2307.03172. https://arxiv.org/abs/2307.03172
3. Effective context engineering for AI agents. Anthropic Engineering. https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
4. Claude Docs, Token counting. Anthropic. https://platform.claude.com/docs/en/build-with-claude/token-counting (roadmap, tópico Tokens)
5. Claude Docs, Reduce hallucinations. Anthropic. https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations (roadmap, tópico Alucinação)
6. Andrej Karpathy, Intro to Large Language Models (vídeo). https://www.youtube.com/watch?v=zjkBMFhNj_g (roadmap)
