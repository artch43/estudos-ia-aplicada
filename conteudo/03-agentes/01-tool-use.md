---
titulo: Tool use
etapa: 03 · Agentes
ordem: 1
resumo: "O modelo não executa nada: ele pede para você chamar uma função com certos argumentos, e esse ciclo de pedir, executar e devolver é a base de qualquer agente."
tempo_leitura: 13 min
atualizado_em: 2026-11-29
video: videos/03-agentes/tool-use.mp4
---

## Em um parágrafo

Tool use (também chamado de function calling, "chamada de função") é um combinado: <mark>você descreve funções para o modelo, ele responde "chame esta função com estes dados"</mark>, seu código executa e devolve o resultado para a conversa continuar. Pense num cliente de restaurante e no garçom. O cliente (o modelo) não entra na cozinha: ele faz o pedido. Quem vai até a cozinha e traz o prato é o garçom (o seu código). O modelo só decide o que pedir.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do tool use: você descreve as ferramentas; o modelo devolve um pedido tool_use; o seu código executa; o resultado volta como tool_result com o mesmo id; o ciclo repete até o modelo responder sem pedir ferramenta."><defs><marker id="seta-tool-use" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Tools</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">nome, descrição</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-tool-use)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Modelo</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">decide</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-tool-use)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">tool_use</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">um pedido</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-tool-use)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">o modelo nunca</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">executa nada</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Seu código</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">executa</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-tool-use)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">valida, permite,</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">limita voltas</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">tool_result</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">mesmo id</text></svg></figure>

## Por que isso importa

<mark>Um modelo de linguagem sozinho só produz texto</mark>. Ele não sabe em que pé está o pedido 10482 de uma loja, não consulta seu banco de dados e não envia e-mail. Sem tools (ferramentas), ele só consegue descrever o que faria, ou, pior, inventar uma resposta que parece boa.

Veja um exemplo concreto. Um assistente de suporte recebe a pergunta "onde está meu pedido 10482?". O modelo percebe que precisa de um dado externo e emite o pedido `buscar_pedido(numero="10482")`. Seu código consulta o banco e devolve "em transporte, chega dia 3". Só então o modelo escreve a resposta ao cliente, agora com base num dado real.

A documentação da Anthropic lista quando faz sentido usar tools [2]:

- **Ações com efeito colateral:** enviar e-mail, gravar arquivo, atualizar um registro. <mark>O modelo descreve a ação, mas só uma tool a executa</mark>.
- **Dados novos ou externos:** preço de hoje, conteúdo do seu banco de dados, qualquer coisa fora do treinamento.
- **Saída com formato garantido:** quando você precisa de um JSON com campos certos, e não de um texto que "por acaso" contém a informação.
- **Integração com sistemas existentes:** bancos, APIs internas, sistema de arquivos.

A mesma página dá uma dica prática: se você está escrevendo uma regex (um padrão de busca em texto) para extrair uma decisão da resposta do modelo, essa decisão deveria ter sido uma chamada de tool [2].

## Como funciona

### A intuição: o modelo pede, você executa

O ponto mais importante: <mark>**o modelo nunca executa nada**</mark>. A documentação chama isso de "contrato": você especifica quais operações existem e o formato das entradas e saídas, e o modelo decide quando e como chamá-las. Ele devolve uma mensagem estruturada dizendo "quero chamar tal tool com tais argumentos", e o seu programa (ou os servidores da Anthropic, no caso de server tools) faz o trabalho [2]. Isso é bom para você: quem controla o que realmente acontece é o seu código.

<mark>O modelo também nunca vê o código da sua função</mark>. Ele só enxerga a descrição que você escreveu e, depois, o resultado que você devolveu.

### O contrato em detalhe

Junto com a pergunta do usuário, você envia uma lista chamada `tools`. Cada tool definida por você tem estes campos:

- `name`: o nome da função.
- `description`: um texto explicando o que a tool faz, quando usar e quando não usar. É o que o modelo lê para decidir.
- `input_schema`: a descrição dos argumentos, em formato JSON Schema (um jeito padrão de dizer "este campo é texto, aquele é número, este é obrigatório").
- `input_examples` (opcional): exemplos de entradas válidas, úteis para tools com argumentos complicados.

### Passo a passo, com um exemplo trabalhado

Vamos seguir uma conversa inteira, do primeiro "oi" até a resposta, com o assistente de suporte da loja. As mensagens abaixo mostram o formato real da API.

1. **Seu app envia a pergunta e a lista de tools.** A primeira mensagem é só o texto do cliente:

```
user: "Onde está o pedido 10482?"
tools: [ buscar_pedido(numero: string) ]
```

2. **O modelo decide que precisa da tool e pede.** A resposta chega com `stop_reason: "tool_use"` (o motivo pelo qual ele parou de escrever: "preciso de uma tool") e um bloco `tool_use`, com `id`, `name` e `input`:

```
assistant: [ text:     "Vou consultar o pedido."
             tool_use: id="toolu_01", name="buscar_pedido", input={"numero": "10482"} ]
```

3. **Seu código executa.** Você lê o `name` e o `input`, chama a função `buscar_pedido("10482")` e obtém `{"status": "em transporte", "previsao": "2026-12-03"}`.

4. **Você devolve o resultado.** Na próxima requisição, você reenvia o histórico (incluindo o pedido do modelo, sem alterar nada) e acrescenta uma mensagem de usuário com um bloco `tool_result`, cujo `tool_use_id` repete o `id` do pedido, para o modelo saber a qual pedido aquilo responde:

```
user: [ tool_result: tool_use_id="toolu_01", content='{"status":"em transporte","previsao":"2026-12-03"}' ]
```

5. **O modelo responde em texto.** Agora com `stop_reason: "end_turn"`: "Seu pedido está em transporte e chega em 3 de dezembro." O ciclo termina.

Repare que o histórico terminou com três mensagens: a pergunta, o pedido do modelo e o resultado. A API de mensagens não tem um "papel" especial para tools; os blocos `tool_use` e `tool_result` ficam dentro de mensagens `assistant` e `user` comuns.

### O loop

![Diagrama do ciclo do tool use em 4 passos: (1) seu app envia a pergunta e a lista de ferramentas; (2) o modelo responde com stop_reason "tool_use" pedindo buscar_clima com a cidade; (3) seu código executa a função; (4) o resultado volta como tool_result. O ciclo se repete até o modelo responder em texto com stop_reason "end_turn".](./img/tool-use-ciclo.png)

Na prática, o modelo pode precisar de mais de uma volta (por exemplo, buscar o pedido e depois consultar a transportadora). A regra é simples: enquanto o motivo de parada for `tool_use`, você executa e continua a conversa. Qualquer outro valor (como `end_turn`) encerra o ciclo. Esse `while` é o esqueleto de todo agente; o próximo tópico só dá mais autonomia a ele.

Veja esse mesmo loop com um "modelo" simulado (um trecho de código que imita o formato da resposta, sem chamar a API). O objetivo é mostrar o vaivém de mensagens sem precisar de chave:

```
volta 1: stop_reason=tool_use
  modelo pediu: buscar_pedido({'numero': '10482'})
  seu codigo devolveu: {"status": "em transporte", "previsao": "2026-12-03"}
volta 2: stop_reason=end_turn
resposta final: Seu pedido esta em transporte e chega em 2026-12-03.
mensagens no historico: 3
  user texto
  assistant ['text', 'tool_use']
  user ['tool_result']
```

### Onde a tool roda

| Tipo | Quem executa | Exemplos |
| --- | --- | --- |
| Tools suas (client tools) | Seu código | `buscar_pedido`, consulta ao banco |
| Tools com schema da Anthropic (client) | Seu código | `bash`, `text_editor`, `computer`, `memory`, `browser` |
| Server tools | Servidores da Anthropic | `web_search`, `web_fetch`, `code_execution`, `tool_search` |

Nas server tools você só liga a ferramenta e lê o resultado; não monta `tool_result`. Nas client tools, o loop é seu. Por que usar um schema da Anthropic (como `bash`) em vez de criar o seu? A documentação explica que esses schemas foram "treinados": o modelo viu milhares de trajetórias bem-sucedidas com exatamente essa assinatura, então os chama com mais confiabilidade [2].

### Regras do formato

- Os blocos `tool_result` vêm numa mensagem `user` logo depois da mensagem do assistente que pediu as tools. Nada pode ficar no meio, e os `tool_result` vêm primeiro no conteúdo: qualquer texto vem depois deles.
- Responda um `tool_result` para cada `tool_use`, mesmo que a tool tenha falhado. Em caso de falha, marque `is_error: true` e explique o erro de forma útil ("limite excedido, tente de novo em 60 segundos" ajuda mais que "falhou") [3].
- O modelo pode pedir várias tools de uma vez (chamadas paralelas). Responda todas na mesma mensagem.

### Mas e se...?

**...o modelo pedir uma tool que não existe, ou com argumento errado?** É raro, mas acontece, principalmente com descrições vagas. Responda com `is_error: true` e a mensagem do problema; o modelo costuma tentar de novo com o dado corrigido. Para eliminar o caso de vez, existe a opção `strict: true` na definição da tool, que garante que os argumentos sigam o schema.

**...faltar um argumento obrigatório na pergunta do usuário?** Depende do modelo. A documentação diz que o Claude Opus tende a perceber que falta o dado e pedir ao usuário, enquanto o Sonnet pode perguntar ou inferir um valor plausível (por exemplo, chutar uma cidade para "qual o clima?"). Isso não é garantido [1].

## Na prática

### Sem código

Você pode ver o conceito no claude.ai ou em outro chat, fazendo o papel do "garçom". Primeiro, pergunte: "Onde está meu pedido 10482 da loja?". O modelo não tem acesso a nenhuma loja, então o certo é ele dizer que não sabe. Observe se ele admite isso ou se inventa um status.

Agora faça a tool você mesmo. Na mensagem seguinte, cole: "Resultado da consulta ao sistema: status em transporte, previsão 3 de dezembro. Com isso, responda ao cliente." Observe que a resposta passa a usar o dado que você entregou. É exatamente o que o seu código faz num loop de tool use: o modelo precisa de um dado, quem busca é outro, e o resultado volta para a conversa.

### Com código

O código abaixo implementa o loop completo à mão, com a SDK `anthropic` em Python. Ele pergunta ao modelo onde está um pedido, deixa o modelo chamar a tool `buscar_pedido` e imprime a resposta final. Você vai ver uma frase dizendo que o pedido está em transporte, com a previsão de entrega.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
import json
import anthropic

client = anthropic.Anthropic()  # lê a chave ANTHROPIC_API_KEY do ambiente

# 1. Descrevemos a tool para o modelo (nome, para que serve, argumentos)
tools = [{
    "name": "buscar_pedido",
    "description": (
        "Busca um pedido pelo número e retorna status e previsão de entrega. "
        "Use quando o cliente perguntar sobre um pedido específico. "
        "Não retorna dados de pagamento nem endereço."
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
        break  # o modelo terminou (ou parou por outro motivo): é a resposta final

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

Se você não precisa desse controle, a SDK tem um "tool runner" que roda o ciclo por você (detalhes em "Para ir além"). A própria documentação recomenda o loop manual quando você precisa de aprovação humana, log customizado ou execução condicional [5].

![Três colunas mostram a conversa do pedido 10482 crescendo a cada volta. Volta 1: mensagem do usuário "Onde está o pedido 10482?". Volta 2: a mesma mensagem mais uma do assistente com tool_use, id toolu_01, buscar_pedido. Volta 3: as duas anteriores mais uma mensagem do usuário com tool_result e tool_use_id toolu_01, "em transporte, 2026-12-03"; uma seta liga o id ao tool_use_id. Legenda: a cada volta o histórico inteiro é reenviado ao modelo.](./img/tool-use-historico.png)

## Decisões e trade-offs

- **`tool_choice`.** O padrão deixa o modelo decidir se usa tool. Também é possível proibir o uso ou, em alguns modelos, forçá-lo. Os modos disponíveis mudam por modelo, então confira a documentação da versão que usar.
- **`strict: true`.** Em tools suas, garante que os argumentos sigam o schema, evitando parâmetro faltando ou com tipo errado [3].
- **Custo.** O schema das tools, os pedidos e os resultados contam como tokens de entrada, e a API ainda acrescenta um texto interno de instruções. Muitas tools com descrições longas encarecem toda chamada.
- **Poucas tools boas.** O guia da Anthropic sobre tools para agentes recomenda não embrulhar cada endpoint da sua API, e sim juntar passos: um `agendar_reuniao` em vez de `listar_usuarios`, `listar_eventos` e `criar_evento` separados. Prefixos por serviço (`asana_search`, `jira_search`) ajudam o modelo a escolher [6].
- **Respostas enxutas.** O mesmo guia sugere deixar o modelo pedir respostas "detalhadas" ou "concisas": a versão concisa gasta bem menos tokens e tem menos ruído.
- **Quando não usar.** Resumo, tradução e perguntas de conhecimento geral não precisam de tool: cada chamada é pelo menos uma volta a mais de ida e volta [2].

### Como escrever uma boa descrição

A documentação diz que <mark>a descrição é "de longe" o fator mais importante para o desempenho de uma tool</mark>, e sugere pelo menos 3 a 4 frases [4]. Compare:

| Ruim | Bom |
| --- | --- |
| "Busca pedido." | "Busca um pedido pelo número e retorna status e previsão de entrega. Use quando o cliente perguntar sobre um pedido específico. Não retorna dados de pagamento." |

A versão boa diz o que a tool faz, quando usar, e o que ela não devolve. O guia da Anthropic recomenda tratar a descrição "como se explicasse a um novo colega de trabalho" e usar nomes de parâmetro sem ambiguidade (`user_id` em vez de `user`).

## Erros comuns

- Esquecer o `tool_result` de alguma chamada, o que gera erro 400 ("tool_use ids were found without tool_result blocks immediately after") [3].
- Colocar texto antes dos `tool_result` na mesma mensagem: os resultados vêm primeiro.
- Devolver identificadores crus (UUIDs) em vez de nomes legíveis; segundo a Anthropic, resolver ids para texto reduz alucinação [6].
- Devolver uma consulta gigante inteira. Pagine, filtre e corte com um aviso que oriente a próxima busca.
- <mark>Loop sem limite de voltas, que pode gastar tokens sem parar</mark>. Em caso de `is_error`, o modelo pode tentar a mesma tool de novo, então limite as tentativas.
- Confiar no conteúdo de um `tool_result`. Uma página ou e-mail pode trazer instruções maliciosas (prompt injection indireta); mantenha esse conteúdo dentro de `tool_result`, nunca no system prompt [3].

## Resumo para fixar

- O modelo nunca executa nada: ele devolve um pedido estruturado (`tool_use`) e o seu código executa.
- O modelo só enxerga o `name`, a `description` e o `input_schema`. A descrição é o que mais pesa na escolha.
- O loop é um `while stop_reason == "tool_use"`: executar, devolver `tool_result` com o mesmo id, repetir.
- Responda um `tool_result` para cada `tool_use`, com `is_error: true` e mensagem útil em caso de falha.
- Poucas tools bem descritas, com respostas enxutas, valem mais que muitas tools parecidas.
- Sempre limite o número de voltas e trate o conteúdo devolvido pelas tools como não confiável.

## Para ir além

- **Modos de `tool_choice`.** Além do padrão `auto` e de `none` (proíbe), existem `any` e `tool`, que forçam o uso. Segundo a documentação em nov/2026, `any` e `tool` retornam erro 400 nos modelos Claude Opus 5.5, Sonnet 5.5 e Fable 5.2; a alternativa é `auto` com `strict: true` ou saída estruturada [4]. Com `disable_parallel_tool_use: true`, o modelo pede uma tool por vez [2].
- **Custo em tokens de cada tool.** A API acrescenta um texto interno de instruções: 286 tokens para Sonnet 5.5, Opus 5.5 e Haiku 5.5 com `tool_choice` em `auto` ou `none` (nov/2026) [1]. Cada exemplo em `input_examples` soma cerca de 100 tokens (simples) a 200 (objetos aninhados) [4].
- **Limites do `name`.** O nome da tool aceita letras, números, `_` e `-`, de 1 a 128 caracteres [4].
- **ACI (interface agente-computador).** É o cuidado de desenhar as tools pensando no modelo, como exigir caminhos de arquivo absolutos para evitar erros. O artigo "Building effective agents" dá esse exemplo [7].
- **Tamanho das respostas.** No exemplo do guia de tools, a resposta concisa usou cerca de um terço dos tokens (72 contra 206). O Claude Code limita por padrão as respostas de tools a 25.000 tokens [6].
- **Tool runner (SDK).** Está em beta em nov/2026. Em Python, o decorador `@beta_tool` deriva o schema dos tipos e da docstring, e `client.beta.messages.tool_runner(...)` roda o ciclo [5].

## Como estudar

1. Leia "How tool use works" e "Handle tool calls" na documentação da Claude [2][3].
2. Rode o loop acima trocando `buscar_pedido` por algo seu, como consultar um arquivo CSV.
3. Exercício: adicione uma segunda tool (por exemplo, `buscar_transportadora`), force uma falha com `is_error` e observe como o modelo reage. O resultado esperado: o modelo lê a mensagem de erro e tenta de novo ou explica o problema ao usuário. Depois troque o loop manual pelo tool runner e compare o tamanho do código.

## Vídeos para estudar

- **"Como LLMs Usam APIs e Tools | Tool Calling na Prática – Aula 5 - Parte 1"**, canal daves tecnologia, cerca de 8 minutos, em português. Aula sobre como modelos usam APIs e tools, na prática. Serve para ver o conceito em português antes de programar. https://www.youtube.com/watch?v=x7o82JfWots
- **"What is Tool Calling? Connecting LLMs to Your Data"**, canal IBM Technology, cerca de 5 minutos, em inglês. Introdução curta ao tool calling como forma de conectar o modelo a dados externos. Serve para uma visão rápida e sem código. https://www.youtube.com/watch?v=h8gMhXYAv1k

## Conecta com

- [Structured output](../01-fundamentos/07-structured-output.md): o `input_schema` é o mesmo JSON Schema.
- [Agentes](02-agentes.md): o loop de tool use com autonomia vira um agente.
- [MCP](04-mcp.md): padroniza como tools são oferecidas a qualquer aplicação.
- [Human-in-the-loop](06-human-in-the-loop.md): aprovar a tool call antes de executar.
- [Permissões de tools](../06-seguranca/02-permissoes-de-tools.md): o que cada tool pode fazer e quem aprova.
- [Prompt injection](../06-seguranca/01-prompt-injection.md): por que o conteúdo de um `tool_result` não é confiável.

## Fontes

1. Claude Docs, "Tool use with Claude" (visão geral e preços de tool use), Anthropic. https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview (roadmap)
2. Claude Docs, "How tool use works", Anthropic. https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works
3. Claude Docs, "Handle tool calls", Anthropic. https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls
4. Claude Docs, "Define tools", Anthropic. https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools
5. Claude Docs, "Tool runner (SDK)", Anthropic. https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-runner
6. "Writing effective tools for agents", Anthropic Engineering. https://www.anthropic.com/engineering/writing-tools-for-agents
7. "Building effective agents", Anthropic (seção sobre o desenho da interface agente-computador). https://www.anthropic.com/engineering/building-effective-agents
