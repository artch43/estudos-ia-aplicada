---
titulo: Human-in-the-loop
etapa: 03 · Agentes
ordem: 6
resumo: "Ações irreversíveis não devem depender só do modelo: o fluxo pausa, mostra o que vai fazer e espera uma pessoa aprovar antes de continuar."
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/03-agentes/human-in-the-loop.mp4
---

## Em um parágrafo

Human-in-the-loop ("humano no circuito") é <mark>desenhar o agente para parar antes de ações importantes, mostrar o que pretende fazer e só seguir depois que uma pessoa disser sim</mark>. É como o estagiário que prepara uma transferência bancária, mas deixa o botão "confirmar" para o gerente. O trabalho pesado é automático; a decisão final, em casos de risco, é humana.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do human-in-the-loop: o agente propõe uma ação de risco; o sistema pausa e grava o estado; a pessoa vê os detalhes e aprova, edita ou recusa; o agente retoma com a decisão e só então executa."><defs><marker id="seta-human-in-the-loop" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Agente</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">propõe a ação</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-human-in-the-loop)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pausa</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">estado gravado</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-human-in-the-loop)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">a resposta pode</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">levar dias</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pessoa</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">vê os detalhes</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-human-in-the-loop)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Decisão</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">aprova ou edita</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-human-in-the-loop)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">só para o</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">que é de risco</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Executa</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">depois do sim</text></svg></figure>

## Por que isso importa

<mark>Modelos erram, e agentes erram em cadeia</mark>. Se o erro é só um texto ruim, você corrige depois. Se o agente apagou um banco, enviou e-mail para a lista errada ou pagou uma fatura duas vezes, não há "desfazer".

Há ainda um risco de segurança: o agente lê páginas, e-mails e documentos que podem trazer instruções maliciosas (prompt injection, quando um texto escondido manda o modelo fazer algo que você não pediu). Uma aprovação humana é a última barreira entre "o modelo foi enganado" e "o estrago aconteceu".

O MCP vai no mesmo sentido. A especificação diz que, por segurança, <mark>deve haver sempre um humano no circuito, com a capacidade de negar chamadas de tools</mark>, e que as aplicações devem mostrar indicadores claros quando uma tool é invocada e apresentar confirmações ao usuário. A documentação do tool runner da Anthropic também aponta o caminho: quando você precisa de aprovação humana, use o loop manual de tool use, e não o automático [5][6].

## Como funciona

### O padrão: pausar, mostrar, decidir, retomar

Vamos acompanhar um caso: um agente financeiro vai pagar uma fatura de R$ 1.200.

1. **O agente chega a uma ação de risco.** Ele montou o pagamento e está prestes a executar `pagar_fatura(valor=1200)`.
2. **O sistema pausa e guarda o estado.** Nada é pago ainda. O progresso fica salvo.
3. **Mostra à pessoa o que será feito:** "pagar fatura, R$ 1.200,00".
4. **A pessoa decide:** aprovar, editar (por exemplo, trocar o valor para R$ 1.000) ou rejeitar.
5. **O sistema retoma de onde parou, com a decisão.** Se aprovou, paga; se editou, paga o valor novo; se rejeitou, cancela.

O ponto técnico difícil é o passo 2. A pessoa pode demorar minutos ou dias, então <mark>o processo não pode ficar esperando na memória</mark>: se o servidor reiniciar, a aprovação some. É o mesmo problema de estado durável do tópico de [workflows](05-workflows.md).

![O caso "pagar fatura de R$ 1.200". 1: o agente prepara pagar_fatura(valor=1200) e nada foi pago. 2: o fluxo pausa e grava o estado em um checkpoint. 3: a pessoa vê o cartão "pagar fatura, R$ 1.200,00" e escolhe: aprovar leva a "pago R$ 1200.00"; editar para R$ 1.000 leva a "pago R$ 1000.00"; rejeitar leva a "cancelado pelo revisor". 4: o fluxo retoma de onde parou, com a decisão.](./img/hitl-pausa-e-retomada.png)

### Quais ações pedem aprovação

Use este critério: <mark>a ação é irreversível, custa dinheiro, afeta terceiros ou lida com dados sensíveis</mark>? Pagar, apagar, enviar, publicar e alterar permissões entram. Ler e buscar normalmente não. Aprovar tudo é tão ruim quanto não aprovar nada, como veremos em "Decisões e trade-offs".

### Três formas de implementar

**1. LangGraph interrupts.** A função `interrupt()` pausa o grafo em qualquer ponto de um nó, salva o estado no checkpointer e devolve o valor ao chamador. Você retoma chamando o grafo de novo com `Command(resume=...)`, e o valor passado vira o retorno do `interrupt()`. Exige um checkpointer e um `thread_id` (identificador da conversa), o mesmo na retomada [2].

**2. Callback de permissão do Claude Agent SDK.** Na opção `canUseTool` (`can_use_tool` em Python), você recebe o nome da tool e os argumentos e devolve permitir ou negar. A execução fica parada até o callback responder, e pode ficar pendente por tempo indeterminado. Para esperas muito longas, existe um recurso para encerrar o processo e retomar depois (veja "Para ir além") [3].

**3. Loop manual de tool use.** Se você escreve o loop do tópico de [tool use](01-tool-use.md), basta perguntar ao usuário antes de executar a função e, se ele recusar, devolver o resultado da tool como erro, para o modelo tentar outro caminho.

## Na prática

### Sem código

Você pode ver o padrão "pausar, mostrar, decidir" num chat comum, como o claude.ai. Escreva: "Aja como um agente financeiro. Vou pedir para pagar uma fatura de R$ 1.200. Antes de qualquer pagamento, mostre exatamente o que vai fazer e espere eu responder aprovar, editar ou rejeitar." Depois peça o pagamento e responda de três formas, em três tentativas: "aprovar"; "editar: pague R$ 1.000"; "rejeitar". Observe se o modelo muda o valor, confirma ou cancela conforme a sua decisão.

Repare que nesse chat é só uma simulação: ninguém paga nada, e a "barreira" é a sua resposta. Em um sistema real, a barreira precisa estar no código ou no aplicativo, fora do alcance do modelo. Você também pode observar o padrão no dia a dia: o app do seu banco mostra valor e destinatário e pede confirmação antes de transferir.

### Com código

Os exemplos abaixo usam LangGraph e o Claude Agent SDK. Cada um mostra uma das formas de implementar a pausa.

### LangGraph: aprovar, editar ou rejeitar

O código abaixo, em LangGraph, monta um fluxo com um nó que pede aprovação antes de pagar. Você vê o fluxo parar com os dados da ação e, depois de você retomar com a decisão, seguir por um de três caminhos. Instalação: `pip install langgraph`. Não precisa de chave de API (não há chamada ao modelo).

```python
from typing import Literal, TypedDict
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import Command, interrupt

class Estado(TypedDict):
    valor: float
    resultado: str

def pedir_aprovacao(estado: Estado) -> Command[Literal["pagar", "cancelar"]]:
    # Pausa aqui. O dicionário passado aparece para quem chamou o grafo.
    decisao = interrupt({"acao": "pagar fatura", "valor": estado["valor"]})
    # Ao retomar, o valor de Command(resume=...) chega aqui
    if decisao["tipo"] == "aprovar":
        return Command(goto="pagar")
    if decisao["tipo"] == "editar":
        return Command(goto="pagar", update={"valor": decisao["valor"]})
    return Command(goto="cancelar")

def pagar(estado: Estado):
    return {"resultado": f"pago R$ {estado['valor']:.2f}"}

def cancelar(estado: Estado):
    return {"resultado": "cancelado pelo revisor"}

b = StateGraph(Estado)
b.add_node("pedir_aprovacao", pedir_aprovacao)
b.add_node("pagar", pagar)
b.add_node("cancelar", cancelar)
b.add_edge(START, "pedir_aprovacao")
b.add_edge("pagar", END)
b.add_edge("cancelar", END)
# O checkpointer é obrigatório: é ele que guarda o estado durante a pausa
g = b.compile(checkpointer=InMemorySaver())

decisoes = [{"tipo": "aprovar"}, {"tipo": "editar", "valor": 1000.0}, {"tipo": "rejeitar"}]
for i, decisao in enumerate(decisoes):
    cfg = {"configurable": {"thread_id": f"fatura-{i}"}}  # uma "conversa" por fatura
    r = g.invoke({"valor": 1200.0, "resultado": ""}, cfg)  # roda até o interrupt() e para
    print("pausa:", r["__interrupt__"][0].value)
    r = g.invoke(Command(resume=decisao), cfg)             # retoma com a decisão
    print(" decisão:", decisao["tipo"], "->", r["resultado"])
```

Saída:

```
pausa: {'acao': 'pagar fatura', 'valor': 1200.0}
 decisão: aprovar -> pago R$ 1200.00
pausa: {'acao': 'pagar fatura', 'valor': 1200.0}
 decisão: editar -> pago R$ 1000.00
pausa: {'acao': 'pagar fatura', 'valor': 1200.0}
 decisão: rejeitar -> cancelado pelo revisor
```

`InMemorySaver` guarda em memória e serve para estudo; em produção use um checkpointer durável, como o Postgres [7]. A API pode variar entre versões, então confira a sua.

### A armadilha do nó que reinicia

Um detalhe que pega muita gente: <mark>ao retomar, o nó **recomeça do início**</mark>. Tudo o que estava antes do `interrupt()` roda de novo [2]. Veja o que acontece com um nó que "envia um rascunho ao gerente" antes de pausar:

```python
def ruim(estado):
    emails_enviados.append("rascunho enviado ao gerente")   # efeito ANTES da pausa
    aprovado = interrupt({"acao": "pagar fatura", "valor": 1200})
    return {"ok": aprovado}
```

Depois de pausar e retomar uma vez, a lista de efeitos ficou assim:

```
efeitos executados: ['rascunho enviado ao gerente', 'rascunho enviado ao gerente']
```

O e-mail saiu duas vezes. A regra: ponha efeitos colaterais **depois** do `interrupt()`, ou use operações idempotentes (que podem rodar duas vezes sem dano).

### Claude Agent SDK: o callback `canUseTool`

Agora o equivalente no Claude Agent SDK, em TypeScript. O agente pergunta no terminal antes de cada ferramenta que não foi pré-aprovada. Este trecho segue a documentação oficial:

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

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

Em Python, o callback se chama `can_use_tool`, e a lógica é a mesma.

Além de aprovar ou negar, você pode **aprovar com mudanças** (devolver outro `updatedInput`, por exemplo restringindo o comando a uma pasta de testes) ou **negar com alternativa**: a mensagem do `deny` é lida pelo modelo, que pode seguir outro caminho (por exemplo, "o usuário prefere compactar os arquivos em vez de apagar") [3].

### Por que o callback às vezes não é chamado

Atenção: o `canUseTool` é o **último** degrau de uma escada. Antes dele, a chamada passa por hooks, regras de negação e de permissão e pelo modo de permissão. Se a ferramenta foi aprovada antes (por estar em `allowedTools`, por `acceptEdits` ou por `bypassPermissions`), **nunca chega ao callback**. Para vigiar essas chamadas, use um hook `PreToolUse`, que roda para elas também [3][4].

## Decisões e trade-offs

- **Aprovar tudo cansa.** <mark>Se a pessoa clica "sim" 50 vezes, deixa de ler, e a aprovação vira ritual</mark>. Peça aprovação só no que é de risco e deixe leituras livres.
- **Mostre o suficiente.** "Executar ação?" não ajuda. Mostre o comando, o destinatário, o valor. A especificação do MCP recomenda justamente que o cliente mostre os argumentos ao usuário antes de chamar o servidor [5].
- **Aprovar, editar ou rejeitar.** Permitir editar os argumentos antes de executar (no SDK e no LangGraph) costuma ser mais útil que só sim ou não.
- **Rejeição com motivo.** Devolver uma mensagem ao modelo o ajuda a propor alternativa em vez de insistir.
- **Pausa curta ou longa.** Para respostas em segundos, um callback basta. Para horas ou dias, use estado durável (checkpointer, `waitForEvent` do Cloudflare, Temporal).
- **Modo sem humano.** Para execuções automáticas (CI), use um modo que nega em vez de perguntar (`dontAsk`) com uma lista curta de ferramentas permitidas [4].

## Erros comuns

- Capturar o `interrupt()` com um `try/except` genérico: ele pausa levantando uma exceção, e um `except` amplo engole o sinal [2].
- Esquecer o checkpointer ou trocar o `thread_id` na retomada: um novo `thread_id` começa uma conversa vazia [2].
- Tratar um "passo de confirmação" criado pela própria tool como barreira. Se o modelo puder chamar as duas etapas em sequência, nenhum humano participou. A barreira real precisa ficar no host ou no seu código, fora do alcance do modelo.

## Resumo para fixar

- Human-in-the-loop é pausar antes da ação de risco, mostrar o que será feito e retomar com a decisão da pessoa.
- O difícil é pausar de verdade: o estado precisa ser gravado (checkpointer), porque a resposta pode demorar dias.
- Três formas: `interrupt()` do LangGraph, `canUseTool` do Claude Agent SDK e o loop manual de tool use.
- O nó reinicia ao retomar: efeitos colaterais vão depois do `interrupt()` ou precisam ser idempotentes.
- O callback é o último degrau da escada de permissões: ferramentas aprovadas antes dele não passam por ele.
- Aprove só o que é de risco, mostre detalhes e permita editar, senão a aprovação vira um clique automático.

## Para ir além

- **Valor do interrupt.** O valor passado a `interrupt()` precisa ser serializável em JSON (nada de funções ou instâncias de classe) [2].
- **Esperas muito longas.** No Claude Agent SDK, um hook `PreToolUse` pode devolver a decisão `defer`, para o processo encerrar e retomar depois pela sessão salva [3].
- **Detalhes do Python.** O callback devolve `PermissionResultAllow(updated_input=...)` ou `PermissionResultDeny(message=...)`. No modo de entrada em streaming, é preciso um hook `PreToolUse` "de enchimento" (`dummy_hook`) para manter o fluxo aberto [3].
- **A escada de permissões.** Ordem de avaliação: 1) hooks, 2) regras de negação, 3) regras `ask`, 4) modo de permissão, 5) regras de permissão (`allowedTools`) e só então 6) `canUseTool`. Ferramentas MCP cujo servidor marca `_meta["anthropic/requiresUserInteraction"]` caem no callback mesmo com uma regra que as aprovaria, e no modo `dontAsk` essas chamadas são negadas [4].
- **Interrupts em paralelo.** No LangGraph, interrupts são casados com os valores de retomada por ordem: não pule um interrupt condicionalmente. Ao retomar vários de uma vez, associe cada `id` ao seu valor [2].
- **Formato de retorno.** O `__interrupt__` é o formato do `invoke()` padrão; a documentação cita também um modo `version="v2"` com outro formato. Os exemplos foram feitos com `langgraph` 1.2.24 [2].

## Como estudar

1. Rode o exemplo do LangGraph acima e leia a página de interrupts [2].
2. Leia "Handle approvals and user input" [3] e a seção "How permissions are evaluated" da página de permissões [4].
3. Exercício: no loop manual do tópico de tool use, adicione uma tool `apagar_arquivo` que só executa depois de um `input()` do usuário. Se ele recusar, devolva o resultado da tool como erro com uma mensagem. Resultado esperado: com "não", o arquivo continua lá e o modelo propõe outra coisa ou desiste, em vez de repetir o pedido.
4. Reproduza a armadilha: ponha um `print` antes do `interrupt()` e veja quantas vezes ele aparece depois de retomar.

## Vídeos para estudar

- **"LangGraph interrupt: Making it easier to build human-in-the-loop agents"**, canal LangChain, cerca de 8 minutos, em inglês. Apresenta o `interrupt` do LangGraph, a ferramenta usada neste tópico. https://www.youtube.com/watch?v=6t7YJcEFUIY
- **"Como Usar Human in The Loop no NOVO LangGraph v1 (Parte 3 - Prática 2)"**, canal Gustavo Sacchi, cerca de 27 minutos, em português. Prática de human-in-the-loop com LangGraph v1, para quem prefere acompanhar em português. https://www.youtube.com/watch?v=M4sYSCmw_3U
- **"Why AI Agents Need A Human in the Loop Now"**, canal IBM Technology, cerca de 7 minutos, em inglês. Visão conceitual de por que agentes precisam de supervisão humana. https://www.youtube.com/watch?v=cmEJ-5zYKHA

## Conecta com

- [Tool use](01-tool-use.md): o loop em que a aprovação se encaixa.
- [Agentes](02-agentes.md): limites e supervisão fazem parte do desenho.
- [Workflows](05-workflows.md): estado durável para esperas longas.
- [MCP](04-mcp.md): consentimento do usuário antes de invocar tools.
- [Prompt injection](../06-seguranca/01-prompt-injection.md): por que a última barreira precisa ser humana.
- [Permissões de tools](../06-seguranca/02-permissoes-de-tools.md): menor privilégio para cada tool.

## Fontes

1. LangGraph, Human-in-the-loop. LangChain. https://langchain-ai.github.io/langgraph/concepts/human_in_the_loop/ (roadmap; redireciona para a documentação atual)
2. LangGraph, Interrupts. LangChain. https://docs.langchain.com/oss/python/langgraph/interrupts
3. Handle approvals and user input. Anthropic, Claude Agent SDK. https://code.claude.com/docs/en/agent-sdk/user-input.md
4. Configure permissions. Anthropic, Claude Agent SDK. https://code.claude.com/docs/en/agent-sdk/permissions.md
5. MCP Specification, Tools. Model Context Protocol. https://modelcontextprotocol.io/specification/2026-07-28/server/tools.md
6. Tool runner (SDK). Anthropic, Claude Docs. https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-runner
7. LangGraph, Persistence. LangChain. https://docs.langchain.com/oss/python/langgraph/persistence
8. MCP, Specification (roadmap). https://modelcontextprotocol.io/specification/latest
