---
titulo: Tool use
etapa: 03 · Agentes
ordem: 1
resumo: "O modelo não executa nada: ele pede para você chamar uma função com certos argumentos, e esse ciclo de pedir, executar e devolver é a base de qualquer agente."
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Tool use (também chamado de function calling, "chamada de função") é um combinado: você descreve funções para o modelo, ele responde "chame esta função com estes dados", seu código executa e devolve o resultado para a conversa continuar.

Pense num cliente de restaurante e no garçom. O cliente (o modelo) não entra na cozinha: ele faz o pedido. Quem vai até a cozinha e traz o prato é o garçom (o seu código). O modelo só decide o que pedir.

## Por que isso importa

Um modelo de linguagem sozinho só produz texto. Ele não sabe em que pé está o pedido 10482 de uma loja, não consulta seu banco de dados e não envia e-mail. Sem tools (ferramentas), ele só consegue descrever o que faria, ou, pior, inventar uma resposta que parece boa.

Veja um exemplo concreto. Um assistente de suporte recebe a pergunta "onde está meu pedido 10482?". O modelo percebe que precisa de um dado externo e emite o pedido `buscar_pedido(numero="10482")`. Seu código consulta o banco e devolve "em transporte, chega dia 3". Só então o modelo escreve a resposta ao cliente, agora com base num dado real.

A documentação da Anthropic dá uma dica prática: se você está escrevendo uma regex (um padrão de busca em texto) para extrair uma decisão da resposta do modelo, essa decisão deveria ter sido uma chamada de tool.

## Como funciona

### A intuição: o modelo pede, você executa

O ponto mais importante: **o modelo nunca executa nada**. Ele só devolve uma mensagem estruturada dizendo "quero chamar tal tool com tais argumentos". Executar é trabalho do seu programa. Isso é bom para você: quem controla o que realmente acontece é o seu código.

### O contrato em detalhe

Junto com a pergunta do usuário, você envia uma lista chamada `tools`. Cada tool tem três campos principais:

- `name`: o nome da função.
- `description`: um texto explicando para que serve e quando usar. É o que o modelo lê para decidir.
- `input_schema`: a descrição dos argumentos, em formato JSON Schema (um jeito padrão de dizer "este campo é texto, aquele é número, este é obrigatório").

O modelo nunca vê o código da sua função, só essa descrição.

Quando ele decide usar uma tool, a resposta chega com `stop_reason: "tool_use"` (o motivo pelo qual ele parou de escrever: "preciso de uma tool") e blocos `tool_use`, cada um com `id`, `name` e `input`. Você executa e responde com um bloco `tool_result` que repete o `id` num campo chamado `tool_use_id`, para o modelo saber a qual pedido aquilo responde.

### O loop

![Diagrama do ciclo do tool use em 4 passos: (1) seu app envia a pergunta e a lista de ferramentas; (2) o modelo responde com stop_reason "tool_use" pedindo buscar_clima com a cidade; (3) seu código executa a função; (4) o resultado volta como tool_result. O ciclo se repete até o modelo responder em texto com stop_reason "end_turn".](./img/tool-use-ciclo.png)

Enquanto o motivo de parada for `tool_use`, você executa e continua a conversa. Qualquer outro valor (`end_turn`, `max_tokens`, `stop_sequence`, `refusal`) encerra o ciclo. Esse `while` é o esqueleto de todo agente; o próximo tópico só dá mais autonomia a ele.

### Onde a tool roda

| Tipo | Quem executa | Exemplos |
| --- | --- | --- |
| Tools suas (client tools) | Seu código | `buscar_pedido`, consulta ao banco |
| Tools com schema da Anthropic (client) | Seu código | `bash`, `text_editor`, `computer`, `memory` |
| Server tools | Servidores da Anthropic | `web_search`, `web_fetch`, `code_execution` |

Nas server tools você só liga a ferramenta e lê o resultado. Nas client tools, o loop é seu.

### Regras do formato

- Os blocos `tool_result` vêm logo depois da mensagem do assistente que pediu as tools, e antes de qualquer texto na mesma mensagem.
- Responda um `tool_result` para cada `tool_use`, mesmo que a tool tenha falhado. Em caso de falha, marque `is_error: true` e explique o erro de forma útil ("limite excedido, tente de novo em 60 segundos" ajuda mais que "falhou").
- O modelo pode pedir várias tools de uma vez (chamadas paralelas). Responda todas na mesma mensagem.

## Na prática

O código abaixo implementa o loop completo à mão, com a SDK `anthropic` em Python. Ele pergunta ao modelo onde está um pedido, deixa o modelo chamar a tool `buscar_pedido` e imprime a resposta final. Você vai ver uma frase dizendo que o pedido está em transporte, com a previsão de entrega.

```python
import json
import anthropic

client = anthropic.Anthropic()  # lê a chave ANTHROPIC_API_KEY do ambiente

# 1. Descrevemos a tool para o modelo (nome, para que serve, argumentos)
tools = [{
    "name": "buscar_pedido",
    "description": (
        "Busca um pedido pelo número e retorna status e previsão de entrega. "
        "Use quando o cliente perguntar sobre um pedido específico."
    ),
    "input_schema": {
        "type": "object",
        "properties": {
            "numero": {"type": "string", "description": "Número do pedido, ex.: 10482"}
        },
        "required": ["numero"],
    },
}]

# 2. A função de verdade, que só o seu código executa
def buscar_pedido(numero: str) -> str:
    # Aqui entraria a consulta real ao banco ou à API interna.
    return json.dumps({"status": "em transporte", "previsao": "2026-12-03"})

FUNCOES = {"buscar_pedido": buscar_pedido}  # nome da tool -> função

messages = [{"role": "user", "content": "Onde está o pedido 10482?"}]

for _ in range(10):  # no máximo 10 voltas: nunca deixe o loop sem limite
    resp = client.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=1024,
        tools=tools,
        messages=messages,
    )
    if resp.stop_reason != "tool_use":
        break  # o modelo terminou: é a resposta final

    # 3. Guardamos o pedido do modelo no histórico, exatamente como veio
    messages.append({"role": "assistant", "content": resp.content})

    # 4. Executamos cada tool pedida e juntamos os resultados
    resultados = []
    for bloco in resp.content:
        if bloco.type != "tool_use":
            continue
        try:
            saida = FUNCOES[bloco.name](**bloco.input)
            resultados.append({"type": "tool_result", "tool_use_id": bloco.id, "content": saida})
        except Exception as e:
            # Se falhar, avisamos o modelo em vez de quebrar o programa
            resultados.append({
                "type": "tool_result", "tool_use_id": bloco.id,
                "content": f"Erro ao executar {bloco.name}: {e}", "is_error": True,
            })
    # 5. Devolvemos os resultados e o loop recomeça
    messages.append({"role": "user", "content": resultados})

print(next(b.text for b in resp.content if b.type == "text"))
```

Se você não precisa desse controle, a SDK tem um "tool runner" (em beta, em nov/2026) que faz o loop por você. Em Python, o decorador `@beta_tool` deriva o schema dos tipos e da docstring da função, e `client.beta.messages.tool_runner(...)` roda o ciclo. A própria documentação recomenda o loop manual quando você precisa de aprovação humana, log customizado ou execução condicional.

## Decisões e trade-offs

- **`tool_choice`.** O padrão `auto` deixa o modelo decidir se usa tool. Existem `any` e `tool` para forçar o uso. Com `disable_parallel_tool_use: true` ele pede uma tool por vez.
- **`strict: true`.** Em tools suas, garante que os argumentos sigam o schema, evitando parâmetro faltando ou com tipo errado.
- **Custo.** O schema das tools, os pedidos e os resultados contam como tokens (pedaços de texto cobrados pela API). Além disso, a API acrescenta um texto interno de instruções: segundo a documentação, 286 tokens para Claude Sonnet 5.5, Opus 5.5 e Haiku 5.5 com `tool_choice` em `auto` (valores de nov/2026). Muitas tools com descrições longas encarecem toda chamada.
- **Poucas tools boas.** O guia da Anthropic sobre tools para agentes recomenda poucas ferramentas de alto impacto, em vez de embrulhar cada endpoint da sua API, e juntar passos (um `agendar_reuniao` em vez de `listar_horarios` mais `criar_evento`).
- **Quando não usar.** Resumo, tradução e perguntas de conhecimento geral não precisam de tool: cada chamada é pelo menos uma volta a mais.

## Erros comuns

- Descrição vaga. O modelo escolhe a tool pela `description`. Diga quando usar, o formato dos argumentos e a diferença para tools parecidas.
- Nomes de parâmetro ambíguos (`user` em vez de `user_id`).
- Esquecer o `tool_result` de alguma chamada, o que gera erro 400.
- Devolver identificadores crus (UUIDs) em vez de nomes legíveis; segundo a Anthropic, resolver ids para texto reduz alucinação.
- Devolver uma consulta gigante inteira. Pagine, filtre e corte com um aviso que oriente a próxima busca.
- Loop sem limite de voltas, que pode gastar tokens sem parar.
- Confiar no conteúdo de um `tool_result`. Uma página ou e-mail pode trazer instruções maliciosas (prompt injection indireta); mantenha esse conteúdo dentro de `tool_result`, nunca no system prompt.

## Como estudar

1. Leia "How tool use works" e "Handle tool calls" na documentação da Claude.
2. Rode o loop acima trocando `buscar_pedido` por algo seu, como consultar um arquivo CSV.
3. Exercício: adicione uma segunda tool, force uma falha com `is_error` e observe como o modelo reage. Depois troque o loop manual pelo tool runner e compare o tamanho do código.

## Conecta com

- [Structured output](../01-fundamentos/07-structured-output.md): o `input_schema` é o mesmo JSON Schema.
- [Agentes](02-agentes.md): o loop de tool use com autonomia vira um agente.
- [MCP](04-mcp.md): padroniza como tools são oferecidas a qualquer aplicação.
- [Human-in-the-loop](06-human-in-the-loop.md): aprovar a tool call antes de executar.

## Fontes

1. Claude Docs — Tool use (roadmap). Anthropic. https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
2. Claude Docs — How tool use works. Anthropic. https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works
3. Claude Docs — Handle tool calls. Anthropic. https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls
4. Claude Docs — Tool runner (SDK). Anthropic. https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-runner
5. Writing effective tools for agents. Anthropic Engineering. https://www.anthropic.com/engineering/writing-tools-for-agents
