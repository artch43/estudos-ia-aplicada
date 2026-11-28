---
titulo: Human-in-the-loop
etapa: 03 · Agentes
ordem: 6
resumo: "Ações irreversíveis não devem depender só do modelo: o fluxo pausa, mostra o que vai fazer e espera uma pessoa aprovar antes de continuar."
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Human-in-the-loop ("humano no circuito") é desenhar o agente para parar antes de ações importantes, mostrar o que pretende fazer e só seguir depois que uma pessoa disser sim.

É como o estagiário que prepara uma transferência bancária, mas deixa o botão "confirmar" para o gerente. O trabalho pesado é automático; a decisão final, em casos de risco, é humana.

## Por que isso importa

Modelos erram, e agentes erram em cadeia. Se o erro é só um texto ruim, você corrige depois. Se o agente apagou um banco, enviou e-mail para a lista errada ou pagou uma fatura duas vezes, não há "desfazer".

Há ainda um risco de segurança: o agente lê páginas, e-mails e documentos que podem trazer instruções maliciosas (prompt injection). Uma aprovação humana é a última barreira entre "o modelo foi enganado" e "o estrago aconteceu". A especificação do MCP vai no mesmo sentido: hosts devem obter consentimento explícito do usuário antes de invocar qualquer tool.

## Como funciona

### O padrão: pausar, mostrar, decidir, retomar

1. O agente chega a uma ação de risco.
2. O sistema **pausa** e guarda o estado.
3. Mostra à pessoa o que será feito (ex.: "enviar este e-mail para 3.000 pessoas").
4. A pessoa **aprova**, **rejeita** ou **edita**.
5. O sistema **retoma** de onde parou, com a decisão.

O ponto técnico difícil é o passo 2: a pessoa pode demorar minutos ou dias, então o processo não pode ficar esperando na memória. É o mesmo problema de estado durável do tópico de workflows.

### Quais ações pedem aprovação

Use o critério: é irreversível, custa dinheiro, afeta terceiros ou lida com dados sensíveis? Pagar, apagar, enviar, publicar e alterar permissões entram. Ler e buscar normalmente não.

### Três formas de implementar

**1. LangGraph interrupts.** A função `interrupt()` pausa o grafo em qualquer ponto de um nó e salva o estado num checkpointer (o componente que grava o progresso). Você retoma chamando o grafo de novo com `Command(resume=...)`, e o valor passado vira o retorno do `interrupt()`. Exige um checkpointer e um `thread_id` (identificador da conversa), o mesmo na retomada.

**2. Callback de permissão do Claude Agent SDK.** Na opção `canUseTool` (`can_use_tool` em Python), você recebe o nome da tool e os argumentos e devolve permitir ou negar. A execução fica parada até o callback responder. Para esperas longas, a documentação sugere um hook `PreToolUse` com decisão `defer`, deixando o processo encerrar e retomar depois pela sessão salva.

**3. Loop manual de tool use.** Se você escreve o loop do tópico 1, basta perguntar ao usuário antes de executar a função e devolver um `tool_result` com `is_error: true` se ele recusar. A documentação recomenda justamente o loop manual quando se precisa de aprovação humana.

## Na prática

O código abaixo, em LangGraph, monta um fluxo com um nó que pede aprovação antes de "enviar" algo. Você vai ver o fluxo parar com a pergunta e, depois de você retomar com `True`, prosseguir.

```python
from typing import TypedDict
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import Command, interrupt

class Estado(TypedDict):
    resultado: str | None

def aprovar_envio(estado: Estado):
    # Pausa aqui. O texto passado aparece para quem chamou o grafo.
    aprovado = interrupt("Enviar o e-mail para 3.000 clientes?")
    # Ao retomar, o valor de Command(resume=...) chega aqui
    return {"resultado": "enviado" if aprovado else "cancelado"}

b = StateGraph(Estado)
b.add_node("aprovar", aprovar_envio)
b.add_edge(START, "aprovar")
b.add_edge("aprovar", END)

# O checkpointer é obrigatório: é ele que guarda o estado durante a pausa
grafo = b.compile(checkpointer=InMemorySaver())
config = {"configurable": {"thread_id": "1"}}  # mesma "conversa" na retomada

# 1ª chamada: roda até o interrupt() e para
r = grafo.invoke({"resultado": None}, config)
print(r["__interrupt__"][0].value)  # Enviar o e-mail para 3.000 clientes?

# 2ª chamada: a pessoa aprovou. Retoma com o mesmo thread_id
r = grafo.invoke(Command(resume=True), config)
print(r["resultado"])  # enviado
```

`InMemorySaver` guarda em memória e serve para estudo; em produção use um checkpointer durável. Esse formato de retorno (`__interrupt__`) é o da documentação consultada; a API pode ter variações entre versões, então confira a sua.

Agora o equivalente no Claude Agent SDK, em TypeScript: o agente pergunta no terminal antes de cada ferramenta que não foi pré-aprovada.

```ts
import { query } from "@anthropic-ai/claude-agent-sdk";

for await (const message of query({
  prompt: "Crie um arquivo de teste em /tmp e depois apague",
  options: {
    canUseTool: async (toolName, input) => {
      console.log(`Tool: ${toolName}`, input);
      const resposta = await perguntarNoTerminal("Permitir? (y/n) "); // sua função
      if (resposta === "y") return { behavior: "allow", updatedInput: input };
      // a mensagem volta ao modelo, que pode tentar outro caminho
      return { behavior: "deny", message: "O usuário recusou esta ação" };
    },
  },
})) {
  if ("result" in message) console.log(message.result);
}
```

Atenção: ferramentas listadas em `allowedTools`, ou cobertas pelo modo `acceptEdits`/`bypassPermissions`, são aprovadas antes e nunca chegam ao `canUseTool`. Para vigiar essas, a documentação indica um hook `PreToolUse`.

## Decisões e trade-offs

- **Aprovar tudo cansa.** Se a pessoa clica "sim" 50 vezes, deixa de ler. Peça aprovação só no que é de risco e deixe leituras livres.
- **Mostre o suficiente.** "Executar ação?" não ajuda. Mostre o comando, o destinatário, o valor.
- **Aprovar, editar ou rejeitar.** Permitir editar os argumentos antes de executar (o SDK aceita `updatedInput`) costuma ser mais útil que só sim ou não.
- **Rejeição com motivo.** Devolver uma mensagem ao modelo o ajuda a propor alternativa.
- **Pausa curta ou longa.** Para respostas em segundos, um callback basta. Para horas ou dias, use estado durável (checkpointer, Cloudflare `waitForEvent`, Temporal).
- **Modo sem humano.** Para execuções automáticas (CI), use modos que negam em vez de perguntar (`dontAsk`), com lista de ferramentas permitidas bem curta.

## Erros comuns

- Colocar efeitos colaterais antes do `interrupt()`. No LangGraph, ao retomar, o nó reinicia do começo e o código anterior roda de novo. Use operações idempotentes ou ponha o efeito depois.
- Capturar o `interrupt()` com um `try/except` genérico, o que engole o sinal de pausa.
- Esquecer o checkpointer ou trocar o `thread_id` na retomada.
- Passar objetos não serializáveis (funções, instâncias de classe) no valor do interrupt.
- Configurar `bypassPermissions` achando que o callback de aprovação continuará funcionando.
- Aprovação de fachada: texto genérico que a pessoa não entende.
- Deixar o processo esperando na memória uma resposta que pode levar dias.

## Como estudar

1. Leia a página de interrupts do LangGraph e rode o exemplo acima.
2. Leia "Handle approvals and user input" do Claude Agent SDK.
3. Exercício: no loop manual do tópico 1, adicione uma tool `apagar_arquivo` que só executa depois de um `input()` do usuário. Teste recusar e veja como o modelo reage.

## Conecta com

- [Tool use](01-tool-use.md): o loop em que a aprovação se encaixa.
- [Agentes](02-agentes.md): limites e supervisão fazem parte do desenho.
- [Workflows](05-workflows.md): estado durável para esperas longas.
- [MCP](04-mcp.md): consentimento do usuário antes de invocar tools.
- [Prompt injection](../06-seguranca/01-prompt-injection.md): por que a última barreira precisa ser humana.

## Fontes

1. LangGraph — Human-in-the-loop (roadmap). LangChain. https://langchain-ai.github.io/langgraph/concepts/human_in_the_loop/ (redireciona para a documentação atual)
2. LangGraph — Interrupts. LangChain. https://docs.langchain.com/oss/python/langgraph/interrupts
3. Handle approvals and user input. Anthropic, Claude Agent SDK. https://code.claude.com/docs/en/agent-sdk/user-input.md
4. Configure permissions. Anthropic, Claude Agent SDK. https://code.claude.com/docs/en/agent-sdk/permissions.md
5. Claude Docs — Tool runner (SDK). Anthropic. https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-runner
6. MCP — Specification. https://modelcontextprotocol.io/specification/latest
