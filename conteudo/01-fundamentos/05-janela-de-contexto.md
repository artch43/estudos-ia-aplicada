---
titulo: Janela de contexto
etapa: 01 · Fundamentos
ordem: 5
resumo: "A janela de contexto é a \"mesa de trabalho\" do modelo em cada chamada: tudo o que ele pode consultar cabe ali, o espaço é limitado e a qualidade cai antes do limite."
tempo_leitura: 13 min
atualizado_em: 2026-11-29
video: videos/01-fundamentos/janela-de-contexto.mp4
---

## Em um parágrafo

A janela de contexto é a mesa onde o modelo espalha tudo o que precisa para responder: suas instruções, a conversa até agora, os documentos que você mandou e a própria resposta. <mark>O que não está sobre a mesa, o modelo não enxerga</mark>, e a mesa tem tamanho fixo.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa da janela de contexto: instruções, histórico, documentos e a pergunta entram juntos; tudo isso mais a resposta precisa caber na janela; a cada turno o histórico cresce e o custo também."><defs><marker id="seta-janela-de-contexto" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Instruções</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">system prompt</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-janela-de-contexto)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Histórico</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">cresce por turno</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-janela-de-contexto)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">cada turno reenvia</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">tudo de novo</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Documentos</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">trechos do RAG</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-janela-de-contexto)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pergunta</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">o turno atual</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-janela-de-contexto)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Resposta</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">também conta</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="657.6" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">entrada + saída</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">precisam caber</text></svg></figure>

## Por que isso importa

Imagine um colega muito inteligente que, toda vez que você fala com ele, acorda sem lembrar de nada. Para ele ajudar, você entrega uma pasta com tudo: o que vocês combinaram antes, os documentos relevantes e a pergunta nova. A pasta tem um tamanho máximo.

É exatamente assim que um modelo de linguagem (o "cérebro" por trás de chatbots como o Claude e o ChatGPT) funciona. <mark>Ele não guarda memória entre uma chamada e outra</mark>. A sensação de conversa vem de o programa reenviar o histórico inteiro a cada mensagem nova. A documentação da Anthropic descreve a janela como a "memória de trabalho" do modelo, diferente do enorme conjunto de textos com que ele foi treinado.

Isso traz três consequências práticas:

- **Custo e demora crescem a cada turno.** Num chat com 40 mensagens, cada nova pergunta reenvia as 39 anteriores.
- **Existe um limite duro.** Se a pasta não cabe, a chamada falha ou a resposta é cortada.
- **Mais papel na mesa nem sempre ajuda.** Quanto mais texto na janela, mais a precisão e a lembrança de detalhes diminuem. A documentação chama isso de *context rot* ("apodrecimento do contexto") e conclui que <mark>escolher o que entra na janela é tão importante quanto o espaço disponível</mark> [1].

Um caso real: você cola o manual inteiro de 300 páginas em todo prompt de um assistente de suporte. Cabe, mas cada pergunta fica cara e lenta, e às vezes o modelo responde com base na seção errada. Entender a janela ajuda você a decidir o que entra em cada chamada.

## Como funciona

### O que ocupa espaço

Pense na janela como uma folha de papel de tamanho fixo. Tudo o que você escreve nela ocupa espaço, e a resposta do modelo também.

Segundo a documentação da Claude API, tudo na requisição conta [1]:

- o *system prompt* (as instruções gerais que você dá ao modelo);
- cada mensagem em `messages`, incluindo resultados de tools, imagens e documentos;
- as definições de *tools* (as funções que o modelo pode pedir para executar);
- a resposta gerada, incluindo o "raciocínio" interno do modelo (thinking), quando ativado.

A medida de espaço é o *token*, um pedaço de texto parecido com uma sílaba (veja [Tokens](./01-tokens.md)). Cada resposta da API traz um campo `usage` dizendo quanto foi consumido.

### O mecanismo, turno a turno

O ponto mais importante: **<mark>a API não guarda a conversa</mark>**. Quem guarda é o seu código. A cada turno acontece o seguinte:

1. **Você monta a entrada.** System prompt + todas as mensagens anteriores (suas e do modelo) + a mensagem nova.
2. **A API envia tudo ao modelo.** Os turnos anteriores são preservados por inteiro.
3. **O modelo gera a resposta.** Ela é a "fase de saída" do turno.
4. **Você anexa a resposta ao histórico.** No turno seguinte, ela vira parte da entrada.

Vamos ver isso com números. Veja a simulação de um assistente de suporte: um system prompt curto, e em cada turno a mesma pergunta ("Como faço para trocar o endereço de entrega do meu pedido 4821 antes que ele seja enviado?") com a mesma resposta de 45 tokens. Os tokens foram contados com o `tiktoken` (tokenizador `o200k_base`, da OpenAI), que serve aqui só como régua aproximada; a contagem exata de um modelo Claude vem do endpoint de contagem da Anthropic. O que importa é a forma da curva:

```
tokens do system: 25 | pergunta: 20 | resposta: 45

turno | tokens enviados nesta chamada | total pago em entrada até aqui
    1 |                            45 |                             45
    2 |                           110 |                            155
    3 |                           175 |                            330
    4 |                           240 |                            570
    5 |                           305 |                            875
    6 |                           370 |                           1245
    7 |                           435 |                           1680
    8 |                           500 |                           2180
    9 |                           565 |                           2745
   10 |                           630 |                           3375
```

Repare em duas colunas. A do meio cresce em linha reta: cada turno reenvia 65 tokens a mais (pergunta mais resposta anteriores). A da direita, o que você paga de entrada no total, cresce muito mais rápido: no turno 10 você já enviou 3.375 tokens, embora a conversa "nova" tenha só uns 650. <mark>Conversas longas custam mais do que o tamanho final sugere</mark>, porque o início é reenviado de novo e de novo.

![Três barras horizontais mostram a mesma janela de contexto do assistente de suporte da loja Lumo nos turnos 1, 5 e 10. No turno 1, a barra tem 45 tokens: system de 25 e a pergunta nova de 20. No turno 5, tem 305 tokens: system de 25, quatro pares de pergunta e resposta de 65 tokens cada e a pergunta nova. No turno 10, tem 630 tokens: system, nove pares de 65 e a pergunta nova. Depois de cada pergunta nova há um espaço tracejado reservado para a resposta de 45 tokens, e uma linha tracejada à direita marca o limite da janela, em escala ilustrativa.](./img/janela-acumulando-turnos.png)

### Quanto cabe

Em nov/2026, a documentação lista modelos com janela de 1 milhão de tokens, entre eles Claude Opus 5.5, Sonnet 5.5 e Haiku 5.5. Os demais modelos Claude têm 200 mil tokens. Uma única requisição a um modelo de 1 milhão pode gerar até 128 mil tokens de saída, o limite que você controla com `max_tokens` [1].

Esses números mudam, então confira a tabela de modelos da documentação antes de planejar. Outros provedores (GPT, Gemini) têm janelas grandes, cada um com limites e preços próprios.

### Janela e raciocínio (thinking)

Alguns modelos "pensam" antes de responder. Esses tokens de raciocínio fazem parte do `max_tokens`, são cobrados como saída e contam para a janela. O que muda de modelo para modelo é o que acontece com o raciocínio dos turnos anteriores: nos modelos mais recentes, a API mantém os blocos de raciocínio antigos no histórico por padrão, e eles ocupam espaço como qualquer outro texto. Em modelos mais antigos, a API os remove sozinha ao receber o histórico de volta [1]. Se o seu orçamento de janela está apertado, isso faz diferença.

### O que acontece quando passa do limite

- Se só a sua entrada já é maior que a janela, a API devolve erro 400 ("prompt is too long"), em qualquer modelo [1].
- Nos modelos mais novos, se entrada mais `max_tokens` passa do limite, a chamada é aceita, mas a geração para ao bater no teto, com `stop_reason: "model_context_window_exceeded"`. Em modelos anteriores, a API devolve um erro de validação.

O `stop_reason` é o campo que diz por que a resposta terminou. A documentação de stop reasons recomenda tratar `max_tokens` e `model_context_window_exceeded` como resposta truncada: continuar a resposta ou marcá-la como incompleta [6]. Se o seu código ignora esse campo, ele entrega texto cortado como se estivesse completo.

### A qualidade cai antes do limite

Ter espaço não significa que o modelo vai usar bem tudo o que está ali. Um estudo conhecido, "Lost in the Middle" (Liu e colegas, 2023, publicado na TACL), mediu isso em tarefas de perguntas sobre vários documentos e de recuperação de pares chave-valor. O desempenho foi melhor quando a informação relevante estava no começo ou no fim do texto e caiu quando ela estava no meio, mesmo em modelos feitos para contextos longos [2]. O estudo é de 2023 e os modelos melhoraram desde então, mas o aprendizado se mantém: <mark>posição e quantidade de texto afetam o resultado</mark>, e o jeito de saber o efeito no seu caso é medir.

![Uma curva em forma de U, em desenho ilustrativo, mostra o acerto do modelo conforme a posição da informação entre 20 documentos: alto nas posições 1 a 3 e 18 a 20, baixo no meio. Abaixo, duas fileiras numeradas de 1 a 20 mostram o mesmo fato, 'reembolso em até 7 dias'. No cenário A ele está no documento 1 e a resposta sai certa. No cenário B está no documento 10 e a resposta sai errada.](./img/perdido-no-meio.png)

Por que isso acontece? A Anthropic dá uma explicação intuitiva: nos modelos baseados em *transformers* (a arquitetura da maioria dos LLMs), cada token pode "olhar" para todos os outros, o que cria n² relações entre pares para n tokens. Quanto mais tokens, mais esse "orçamento de atenção" se espalha, e cada token novo gasta um pouco dele. A conclusão prática do artigo: <mark>trate o contexto como recurso finito, com retorno decrescente</mark>, e procure o menor conjunto de tokens úteis que produz o resultado desejado [3].

### O que fazer quando a conversa cresce

Quatro estratégias, em ordem do mais simples ao mais elaborado [1][3]:

- **Limpar o que já foi usado.** Resultados antigos de tools raramente precisam ficar para sempre. Apagá-los libera espaço (a Claude API tem o recurso de *context editing* para isso).
- **Resumir (compaction).** Perto do limite, o histórico é resumido e a conversa continua com o resumo numa janela nova. A Claude API tem compaction no servidor, em beta. A Anthropic sugere começar maximizando a lembrança do resumo e só depois cortar para ganhar precisão.
- **Anotar fora da janela.** O agente grava notas (uma lista de tarefas, um arquivo NOTES.md) e as relê depois, preservando progresso entre janelas.
- **Buscar só na hora de precisar.** Em vez de colocar tudo na mesa, o sistema guarda referências (nomes de arquivo, consultas) e traz o conteúdo quando necessário. É a ideia por trás do RAG (veja [RAG](../02-rag/00-visao-geral.md)).

Veja a compactação funcionando: a mesma simulação, com uma janela de brinquedo de 1.000 tokens, trocando o histórico por um resumo de 23 tokens ao passar de 80% da janela:

```
compactações (turno, tokens antes, tokens depois): [(13, 825, 68)]
```

No turno 13 a entrada chegou a 825 tokens, o resumo derrubou para 68, e a conversa seguiu. O custo é que detalhes do histórico se perdem no resumo; por isso a qualidade do resumo importa.

Mais sobre isso em [Context engineering](../05-custo-e-latencia/03-context-engineering.md).

## Na prática

### Sem código

Faça uma conta de papel: some o tamanho do seu system prompt, das tools, do histórico médio e dos documentos. Se o histórico domina, você precisa de resumo. Se os documentos dominam, precisa de uma busca melhor.

Depois, num chat (como o claude.ai), cole um texto longo seu e pergunte sobre um detalhe do começo e outro do meio. Em seguida, numa conversa bem comprida, peça ao assistente para listar o que você disse no início. Observe se ele ainda acerta tudo, e lembre que, por baixo, o programa reenvia o histórico a cada mensagem.

### Com código

O código abaixo conta quantos tokens uma mensagem usa antes de enviá-la, depois faz a chamada de verdade e mostra o consumo. Você vai ver um número de tokens, o uso real e um aviso se a resposta foi cortada. A contagem usa o endpoint de token counting, que é gratuito e só estima [4].

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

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

# Se a resposta foi cortada, avisa (não trate texto cortado como completo)
if resposta.stop_reason in ("max_tokens", "model_context_window_exceeded"):
    print("Resposta truncada: reduza a entrada ou aumente max_tokens.")
```

A documentação avisa que a contagem é uma estimativa, e que modelos Claude mais novos (a partir do 4.7) usam um tokenizador que gera cerca de 30% mais tokens para o mesmo texto do que os anteriores. Por isso, conte sempre com o modelo que você vai usar de fato [4].

Para acompanhar a conversa em código, o padrão é este: guardar a lista `mensagens` e, a cada turno, anexar a pergunta, chamar a API e anexar a resposta antes de repetir. Quando `usage` mostrar que a entrada passou de uma fração segura da janela (por exemplo, 70%), é hora de resumir ou limpar.

## Decisões e trade-offs

| Situação | Abordagem comum |
|---|---|
| Um documento que cabe com folga | Colocar inteiro no prompt, com a pergunta depois |
| Base grande ou que muda | RAG: buscar só os trechos relevantes |
| Conversa ou agente longo | Resumir, limpar resultados antigos, usar memória externa |
| Mesmo prefixo repetido em toda chamada | [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md): reduz custo e tempo, mas o espaço continua ocupado |

- **<mark>Janela grande não substitui busca</mark>.** Ela responde "cabe?", não "o modelo vai achar?" nem "quanto custa?".
- **Se cabe, ainda pergunte se vale.** Colocar tudo "por garantia" gasta atenção do modelo e dinheiro. Um prompt enxuto costuma ser melhor e mais barato.
- **Organize bem.** Em documentos longos, a Anthropic recomenda pedir primeiro que o modelo extraia os trechos relevantes e só depois execute a tarefa [5].
- **Reserve espaço para a resposta.** O `max_tokens` também sai da janela, e com thinking ativo a conta é maior.
- **Teste com os seus dados.** Testes públicos de "agulha no palheiro" (achar uma frase plantada num texto enorme) não representam o seu caso, em que a informação é espalhada e ambígua.
- **Ao trocar de modelo, recalcule.** Tokenizadores diferentes mudam quanto cabe na mesma janela.

## Erros comuns

- Achar que o modelo "lembra" de chamadas anteriores sem você reenviar o histórico.
- Esquecer que tools, imagens, resultados de tools e thinking também consomem espaço.
- Ignorar o `stop_reason` e tratar uma resposta cortada como completa.
- Achar que o limite divulgado é o limite de qualidade: a qualidade cai antes.
- Deixar a informação decisiva enterrada no meio de um texto enorme.
- Resumir o histórico sem testar se o resumo preserva o que a tarefa precisa (nomes, números, decisões já tomadas).

## Resumo para fixar

- A janela de contexto é tudo o que o modelo consulta numa chamada: instruções, tools, histórico, documentos e a própria resposta.
- O modelo não tem memória entre chamadas; seu código reenvia o histórico a cada turno, e por isso o custo acumulado cresce mais rápido que a conversa.
- Em nov/2026, Opus 5.5, Sonnet 5.5 e Haiku 5.5 têm 1 milhão de tokens, com até 128 mil de saída.
- A qualidade cai antes do limite (context rot) e piora quando o dado importante está no meio de muito texto.
- Passou do limite: erro 400 se só a entrada já não cabe; `stop_reason: "model_context_window_exceeded"` se a geração enche a janela.
- Para conversas longas: limpar, resumir, anotar fora da janela e buscar só quando precisar.

## Para ir além

- **Contagem com cache.** Com prompt caching, a entrada é dividida em `input_tokens`, `cache_read_input_tokens` e `cache_creation_input_tokens`, e os três contam para a janela; "prefixos em cache ainda ocupam a janela" [1].
- **Detalhes dos modelos de 1 milhão.** Esse é o padrão neles, sem cabeçalho beta, e o preço é o padrão, exceto no Haiku 5.5, em que prompts acima de 100.000 tokens custam mais. A lista inclui também o Fable 5.2 [1].
- **Limite de imagens e PDFs.** Uma requisição pode ter até 600 imagens ou páginas de PDF (100 nos modelos de 200 mil), e você pode bater no limite de tamanho da requisição antes do de tokens [1].
- **Raciocínio nos turnos antigos.** A API mantém os blocos de raciocínio antigos por padrão no Opus 4.5 e posteriores, no Sonnet 4.6 e posteriores e no Haiku 5.5 [1].
- **Erros por versão.** O erro 400 de entrada grande demais é do tipo `invalid_request_error`; a parada com `model_context_window_exceeded` vale a partir dos modelos Claude 4.5 [1].
- **Compaction no servidor.** Está em beta e é voltada aos modelos Claude 4.6 e mais novos [1].

## Como estudar

1. Assista a um dos vídeos da seção abaixo e leia a página Context windows da documentação da Claude [1].
2. Leia o artigo da Anthropic sobre context engineering [3] para entender por que "mais contexto" não é "melhor contexto".
3. Exercício: pegue um texto longo seu (um relatório de 10 páginas, por exemplo) e faça a mesma pergunta com o trecho relevante no começo, no meio e no fim do prompt. Compare as respostas e anote os tokens usados em cada caso. Resultado esperado: o custo é praticamente igual nas três, mas a qualidade pode variar; se não variar, ótimo, o seu modelo e o seu texto não sofrem desse efeito.

## Vídeos para estudar

- **"ENTENDENDO A JANELA DE CONTEXTO - Conceito fundamental de IA!"**, canal Lex Máquina, cerca de 12 minutos, em português. Apresenta o conceito de janela de contexto em português; bom para o primeiro contato. https://www.youtube.com/watch?v=A--kJwf71bo
- **"What is a Context Window? Unlocking LLM Secrets"**, canal IBM Technology, cerca de 11 minutos, em inglês. Explicação curta do que é uma janela de contexto, para quem quer um panorama rápido. https://www.youtube.com/watch?v=-QVoIxEpFkM
- **"Most devs don’t understand how context windows work"**, canal Matt Pocock, cerca de 10 minutos, em inglês. Voltado a desenvolvedores que usam LLMs no dia a dia. https://www.youtube.com/watch?v=-uW5-TaVXu4
- **"[1hr Talk] Intro to Large Language Models"**, canal Andrej Karpathy, cerca de 1 hora, em inglês (roadmap). Visão geral de como um modelo de linguagem funciona, para ter o quadro completo. https://www.youtube.com/watch?v=zjkBMFhNj_g

## Conecta com

- [Tokens](./01-tokens.md): a unidade em que a janela é medida.
- [Alucinação](./06-alucinacao.md): sem a informação na janela, o modelo completa com algo que parece certo.
- [Embeddings](./08-embeddings.md): a base da busca que decide o que entra na janela.
- [Prompting](./03-prompting.md): como organizar o que vai na janela.
- [Structured output](./07-structured-output.md): `max_tokens` baixo demais corta o JSON no meio.
- [Context engineering](../05-custo-e-latencia/03-context-engineering.md): como gerenciar o contexto em agentes longos.
- [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md): como reaproveitar partes repetidas do contexto.

## Fontes

1. Claude Docs, "Context windows". Anthropic. https://platform.claude.com/docs/en/build-with-claude/context-windows (roadmap)
2. Liu, N. F. et al., "Lost in the Middle: How Language Models Use Long Contexts", arXiv:2307.03172 (TACL). https://arxiv.org/abs/2307.03172
3. "Effective context engineering for AI agents", Anthropic Engineering. https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
4. Claude Docs, "Token counting". Anthropic. https://platform.claude.com/docs/en/build-with-claude/token-counting (roadmap, tópico Tokens)
5. Claude Docs, "Reduce hallucinations". Anthropic. https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations (roadmap, tópico Alucinação)
6. Claude Docs, "Handling stop reasons". Anthropic. https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons
7. tiktoken, OpenAI (usado na simulação). https://github.com/openai/tiktoken
8. Andrej Karpathy, "[1hr Talk] Intro to Large Language Models" (vídeo). https://www.youtube.com/watch?v=zjkBMFhNj_g (roadmap)
