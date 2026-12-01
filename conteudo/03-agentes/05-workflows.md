---
titulo: Workflows
etapa: 03 · Agentes
ordem: 5
resumo: Quando os passos já são conhecidos, um fluxo fixo com o modelo em pontos específicos é mais barato, testável e confiável que um agente, e ganha estado durável e retry por passo.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/03-agentes/workflows.mp4
---

## Em um parágrafo

<mark>Um workflow é uma sequência de passos desenhada por você em código, em que o modelo entra só em pontos escolhidos</mark>, em vez de decidir sozinho o caminho todo. Pense numa linha de montagem. Cada estação faz uma tarefa fixa, na ordem, e uma delas pode usar um especialista (o modelo). Um agente seria um artesão que decide a cada momento o que fazer. A linha de montagem é menos flexível, mas muito mais previsível.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do workflow: o código define o caminho fixo, e o modelo entra em pontos escolhidos; cada passo grava o estado; se um passo falha, só ele roda de novo, e por isso precisa ser idempotente."><defs><marker id="seta-workflows" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Entrada</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">o pedido</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-workflows)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Passo 1</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">código ou modelo</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-workflows)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Passo 2</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">modelo</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-workflows)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">o código decide</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">o caminho</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Estado</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">gravado por passo</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-workflows)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">falhou? repete</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">só o passo</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Saída</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">previsível</text></svg></figure>

## Por que isso importa

Muita gente começa direto por um agente porque parece mais "inteligente". Só que <mark>a maioria das aplicações reais tem passos que você já conhece</mark>. Veja o atendimento de suporte por e-mail: receber a mensagem, classificar o assunto, buscar o pedido do cliente, redigir a resposta, enviar. Esse caminho é sempre o mesmo. Deixar o modelo improvisar a ordem só adiciona custo, demora e chance de erro.

O texto "Building effective agents", da Anthropic, define a diferença assim: **workflows** orquestram modelos e ferramentas por caminhos de código predefinidos; **agentes** são sistemas em que o modelo dirige dinamicamente o próprio processo e o uso de ferramentas. O conselho é buscar a solução mais simples possível e só aumentar a complexidade quando necessário, porque sistemas com agentes costumam trocar latência e custo por desempenho na tarefa. Workflows servem para tarefas bem definidas que pedem previsibilidade; agentes, para problemas abertos em que o número de passos não dá para prever [1].

Há uma segunda razão, mais "de engenharia". Fluxos de IA costumam ser longos: chamam várias APIs, esperam uma pessoa, enfrentam falhas. Se o servidor cai no passo 4 de 6, você não quer recomeçar do zero (e muito menos repetir uma cobrança). É por isso que a segunda metade deste tópico trata de execução durável.

## Como funciona

### Cinco padrões de workflow

A Anthropic descreve cinco desenhos que cobrem a maior parte dos casos [1]. Para cada um, veja o exemplo do e-mail de suporte:

1. **Prompt chaining (encadeamento).** Cada chamada ao modelo processa a saída da anterior, com checagens em código no meio. Serve quando a tarefa se divide limpamente em subtarefas fixas, e troca um pouco de tempo por mais precisão. No suporte: 1) extrair os fatos do e-mail; 2) escrever a resposta usando só esses fatos.
2. **Routing (roteamento).** Uma primeira chamada classifica a entrada e a envia ao caminho certo. Exemplo da própria Anthropic: perguntas fáceis vão para um modelo menor, e as difíceis para um mais capaz. No suporte: "que horas abrem?" vai para o modelo pequeno; uma reclamação complexa vai para o grande.
3. **Parallelization (paralelização).** Subtarefas independentes rodam ao mesmo tempo e o código junta o resultado. Há duas variações: dividir em partes ou rodar a mesma tarefa várias vezes e votar. No suporte: analisar o sentimento e o tópico do e-mail ao mesmo tempo.
4. **Orchestrator-workers.** Um modelo central divide a tarefa e delega a auxiliares, mas as subtarefas **não** são definidas de antemão. Serve quando você não consegue prever quais serão. É a ponte para o [multi-agente](03-multi-agente.md).
5. **Evaluator-optimizer.** Um modelo gera, outro avalia e dá feedback, em ciclo. Serve quando há critério claro de qualidade e o feedback melhora a saída, como numa tradução literária refinada por críticas.

A documentação do LangGraph mostra os mesmos cinco padrões como código, o que ajuda a ver que são só formas de ligar caixas [5].

![Cinco padrões de workflow aplicados ao e-mail de suporte "cobraram duas vezes meu pedido 10482". 1, encadeamento: extrair fatos e depois redigir resposta. 2, roteamento: um classificador envia "que horas abrem?" ao modelo pequeno e a reclamação complexa ao modelo grande. 3, paralelização: sentimento e tópico rodam juntos e são juntados em uma caixa. 4, orquestrador: distribui o trabalho a vários auxiliares. 5, gerador e avaliador em ciclo, até passar.](./img/workflows-cinco-padroes.png)

### Passo a passo: um workflow de suporte rodando de verdade

Vamos montar o encadeamento com **LangGraph**, uma biblioteca em que você descreve o fluxo como um **grafo**: **nós** (funções) ligados por **arestas** (a ordem). Um **estado** compartilhado carrega os dados de um nó para o seguinte.

1. **Defina o estado.** Os campos que o fluxo precisa: `texto`, `pontos`, `resumo`.
2. **Escreva os nós.** `extrair` lê `texto` e grava `pontos`; `resumir` lê `pontos` e grava `resumo`.
3. **Ligue com arestas.** `START → extrair → resumir → END`.
4. **Compile e invoque.** O LangGraph roda os nós na ordem e devolve o estado final.

Para rodar sem chave de API, o modelo é trocado por uma função de mentira que devolve texto fixo (o código está em "Na prática"). A saída:

```
resumo: MCP e um padrao aberto em que um servidor atende varios clientes via JSON-RPC.
ordem das chamadas: ['Liste 3 pontos principais:', 'Resuma em uma frase:']
```

O que importa aqui é o **controle**: <mark>a ordem das duas chamadas foi decidida por você, não pelo modelo</mark>. Se o resultado sair ruim, você sabe qual passo olhar.

Os outros padrões saem do mesmo molde. No **roteamento**, uma função devolve o nome do próximo nó. Na **paralelização**, dois nós saem do mesmo ponto e um campo do estado (aqui, uma lista) junta o que cada ramo devolveu. Veja os dois (o classificador de rota é uma regra de brinquedo, no lugar de uma chamada ao modelo):

```
[modelo pequeno] Que horas abrem?
[modelo grande] Compare três estratégias de cache para uma API com picos
['sentimento: negativo', 'tópico: cobrança']
```

### Estado durável: lições de sistemas distribuídos

Agora a parte que separa um script de um sistema de produção. Duas ideias:

- **Estado durável:** <mark>o progresso é gravado, e o fluxo retoma de onde parou, mesmo depois de uma queda</mark>.
- **Retry por passo:** se um passo falha, só ele é repetido, com espera crescente entre as tentativas (backoff).

Veja o problema com um exemplo pequeno. O fluxo de um pedido tem dois nós: `cobrar` (cobra R$ 50) e `enviar_email`. O segundo falha de propósito ("servidor de e-mail fora do ar"), com um **checkpointer** (o componente que grava o estado depois de cada nó) ligado:

```
falhou: servidor de e-mail fora do ar
próximo nó pendente: ('enviar_email',)
resultado: {'pedido': '10482', 'cobranca': 'cobrado R$ 50', 'email': 'enviado'}
execuções: ['cobrar', 'enviar_email', 'enviar_email']
```

Leia a última linha: `cobrar` rodou **uma vez**, e `enviar_email` rodou duas (uma que falhou, uma que deu certo). Ao chamar o grafo de novo com `invoke(None, config)`, ele continuou do último checkpoint, sem cobrar de novo. Sem estado gravado, a segunda tentativa recomeçaria do início, e o cliente seria cobrado duas vezes.

![Dois cenários do pedido 10482. Sem checkpoint: cobrar R$ 50, enviar_email falha, o fluxo recomeça e cobrar roda de novo, causando cobrança dupla de R$ 100; execuções: cobrar, enviar_email, cobrar, enviar_email. Com checkpoint: cobrar R$ 50 fica gravado, enviar_email falha e a retomada acontece só em enviar_email, então cobrar roda uma vez; execuções: cobrar, enviar_email, enviar_email.](./img/workflow-falha-e-retomada.png)

Repare que isso só funciona porque o estado do passo anterior foi gravado. <mark>Mesmo assim, o passo que falhou **roda de novo**</mark>. Por isso existe a regra de ouro: passos com efeito no mundo (cobrar, enviar, publicar) precisam ser **idempotentes**, ou seja, rodar duas vezes deve ter o mesmo efeito de rodar uma (por exemplo, usando uma chave de idempotência na API de pagamento).

O retry automático também existe no LangGraph. No teste abaixo, um nó levanta `ConnectionError` nas duas primeiras tentativas, e a política `RetryPolicy(max_attempts=4, ...)` o repete:

```
funcionou na tentativa 3
```

### Ferramentas que entregam durabilidade

| Ferramenta | Ideia |
| --- | --- |
| **LangGraph** | Grafo de nós e arestas com estado; checkpointers gravam o progresso e permitem pausar. Em memória para estudo, em banco de dados para produção |
| **Cloudflare Workflows** | Execução durável em Workers; cada `step.do` tem retry automático, e o estado persiste por minutos, horas ou semanas [3] |
| **Temporal** | Plataforma de "durable execution": se o processo morre, outro reconstrói o estado e continua. Um Workflow roda até o fim, "seja em um segundo ou em um ano" [6] |

## Na prática

### Sem código

Você pode fazer um encadeamento (prompt chaining) à mão, num chat como o claude.ai. Cole um texto de uns três parágrafos e envie o primeiro passo: "Liste 3 pontos principais do texto." Leia a lista e, em uma nova mensagem, envie o segundo passo: "Resuma estes pontos em uma frase." Você é o "código" que decide a ordem.

Agora faça o mesmo numa só mensagem: "Resuma o texto em uma frase." Compare. No encadeamento, dá para conferir o resultado do passo 1 antes de seguir e corrigir se ele errou. É isso que um workflow dá: pontos de controle entre as etapas, em troca de mais passos. Repare também que a ordem foi sua, e não do modelo.

### Com código

O código abaixo monta o workflow de duas etapas do exemplo. A função `perguntar` é a única que fala com o modelo, e aqui está uma versão de brinquedo para você rodar sem chave. Você vai ver o resumo impresso. Instalação: `pip install langgraph`.

```python
from typing_extensions import TypedDict
from langgraph.graph import StateGraph, START, END

def perguntar(prompt: str) -> str:
    # Stub: no lugar do modelo, devolve texto fixo (funciona sem chave de API)
    if prompt.startswith("Liste"):
        return "1) MCP e um padrao aberto. 2) Um servidor serve varios clientes. 3) Usa JSON-RPC."
    return "MCP e um padrao aberto em que um servidor atende varios clientes via JSON-RPC."

# O "estado" é o que passa de um nó para o outro
class Estado(TypedDict):
    texto: str
    pontos: str
    resumo: str

def extrair(estado: Estado):
    # Nó 1: extrai pontos principais
    return {"pontos": perguntar(f"Liste 3 pontos principais:\n{estado['texto']}")}

def resumir(estado: Estado):
    # Nó 2: usa a saída do nó 1
    return {"resumo": perguntar(f"Resuma em uma frase:\n{estado['pontos']}")}

g = StateGraph(Estado)
g.add_node("extrair", extrair)
g.add_node("resumir", resumir)
g.add_edge(START, "extrair")      # começo -> extrair
g.add_edge("extrair", "resumir")  # extrair -> resumir
g.add_edge("resumir", END)        # resumir -> fim
fluxo = g.compile()

print(fluxo.invoke({"texto": "MCP é um padrão aberto..."})["resumo"])
```

Para usar o Claude de verdade, troque só o corpo de `perguntar` (instalação: `pip install anthropic`). O formato segue o do tópico de [tool use](01-tool-use.md):

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
import anthropic
client = anthropic.Anthropic()  # lê ANTHROPIC_API_KEY do ambiente

def perguntar(prompt: str) -> str:
    r = client.messages.create(
        model="claude-haiku-5-5",  # modelo pequeno: etapas simples
        max_tokens=500,
        messages=[{"role": "user", "content": prompt}],
    )
    return r.content[0].text
```

Para durabilidade em outro ecossistema, veja o exemplo da documentação do Cloudflare Workflows (TypeScript). Cada `step.do` é um passo com retry, e o fluxo pode esperar um evento por até 24 horas sem manter um servidor ligado [3]:

> ⚠ Precisa de uma conta Cloudflare. Código conferido com a documentação oficial, mas não executado.

```ts
export class ImageProcessingWorkflow extends WorkflowEntrypoint {
  async run(event: WorkflowEvent, step: WorkflowStep) {
    const imageData = await step.do('fetch image', async () => { /* busca a imagem */ });
    const description = await step.do('generate description', async () => { /* chama o modelo */ });
    await step.waitForEvent('await approval', { event: 'approved', timeout: '24 hours' });
    await step.do('publish', async () => { /* publica */ });
  }
}
```

E a configuração de retry de um passo, na sintaxe da documentação:

```ts
await step.do("call an API",
  { retries: { limit: 10, delay: "10 seconds", backoff: "exponential" }, timeout: "30 minutes" },
  async () => { /* código do passo */ });
```

## Decisões e trade-offs

- **Passos conhecidos: workflow. Passos desconhecidos: agente.** Muitos sistemas bons são híbridos, com um agente dentro de um passo do fluxo.
- **Comece direto pela API.** <mark>A Anthropic alerta que frameworks escondem prompts e respostas e dificultam a depuração</mark>. O conselho é começar chamando a API diretamente e, se usar um framework, entender o código por baixo [1].
- **Um modelo por etapa.** Num workflow é fácil usar modelo pequeno onde basta e grande só onde precisa, e medir cada etapa separadamente (veja [escolha de modelo](../05-custo-e-latencia/01-escolha-de-modelo.md)).
- **Testes.** <mark>Cada passo tem entrada e saída conhecidas, então dá para testar e avaliar separadamente</mark>, o que é bem mais difícil num agente.
- **Qual ferramenta?** LangGraph quando o foco é orquestrar chamadas de modelo e agentes. Cloudflare Workflows se você já está no ecossistema Workers. Temporal quando o processo é crítico e longo e exige confiabilidade forte.
- **Checkpoints crescem.** Em conversas longas, os checkpoints se acumulam e podem aumentar latência e armazenamento, então planeje poda ou retenção [8].
- **Preços e limites mudam.** Confira as páginas de limites e preços de cada plataforma antes de dimensionar; a documentação consultada não detalha valores de custo.

## Erros comuns

- Colocar chamadas de rede dentro do código determinístico de um Workflow do Temporal, em vez de numa Activity [6].
- Usar `InMemorySaver` em produção: o estado some quando o processo reinicia [8].
- Passar texto livre entre passos quando um formato estruturado evitaria erros (veja [structured output](../01-fundamentos/07-structured-output.md)).
- Esquecer um limite de tentativas no retry.

## Resumo para fixar

- Workflow é um caminho de código fixo, com o modelo em pontos escolhidos. Agente é o modelo decidindo o caminho.
- Cinco padrões: encadeamento, roteamento, paralelização, orquestrador-auxiliares e avaliador-otimizador.
- Em workflows você ganha previsibilidade, testes por passo e escolha de modelo por etapa.
- Estado durável + retry por passo evitam recomeçar do zero depois de uma falha.
- O passo que falhou roda de novo: passos com efeito colateral precisam ser idempotentes.
- Comece simples: chamada única, depois workflow, e só então agente.

## Para ir além

- **Variações da paralelização.** Podem ser o "sectioning" (dividir a tarefa em partes independentes) ou a votação (rodar a mesma tarefa várias vezes e comparar) [1].
- **Checkpointers do LangGraph.** `InMemorySaver` serve para estudo, SQLite para desenvolvimento e Postgres para produção. Os exemplos deste tópico foram feitos com a versão `langgraph` 1.2.24; o roteamento usa `add_conditional_edges` [8][5].
- **Retries do Cloudflare Workflows.** Em nov/2026, sem configuração, um `step.do` tenta até 5 vezes, espera 10 segundos entre tentativas com backoff exponencial e dá timeout de 10 minutos por tentativa; o limite chega a 10.000 retries por passo. Há também `step.sleep` (esperar horas ou dias sem ocupar servidor) e `step.waitForEvent` (esperar um sinal externo, como uma aprovação) [7][3].
- **Temporal e determinismo.** O código do Workflow é reexecutado para reconstruir o estado, então precisa ser determinístico (dar sempre o mesmo resultado). Tudo que fala com o mundo de fora, como chamar uma API de modelo, vai numa Activity, que ganha retries e timeouts por configuração [6].

## Como estudar

1. Releia a seção de workflows em "Building effective agents" [1] e identifique qual dos cinco padrões cada app que você usa segue.
2. Rode o exemplo de encadeamento acima, depois adicione um nó de roteamento com `add_conditional_edges` [5].
3. Exercício: reproduza o experimento de durabilidade. Crie dois nós, faça o segundo falhar na primeira vez, ligue um `InMemorySaver` e retome com `invoke(None, config)`. Resultado esperado: o primeiro nó roda uma vez só.
4. Leia a página de Cloudflare Workflows [3] e o conceito de durable execution do Temporal [6] e escreva em três frases o que cada um resolve.

## Vídeos para estudar

- **"How We Build Effective Agents: Barry Zhang, Anthropic"**, canal AI Engineer, cerca de 15 minutos, em inglês. Palestra de um autor do texto da Anthropic sobre construir agentes de forma eficaz. Serve de complemento ao artigo [1]. https://www.youtube.com/watch?v=D7_ipDqhtwk
- **"Agentes de IA vs Workflows: Qual Gera RESULTADO HOJE? (4 Exemplos práticos)"**, canal Ronnald Hawk | Engenharia de IA, cerca de 25 minutos, em português. Compara agentes e workflows com exemplos, para decidir qual usar. https://www.youtube.com/watch?v=1B1KHOeEpAQ
- **"What Is a Workflow in Temporal? A Clear Explanation"**, canal Temporal, cerca de 3 minutos, em inglês. Explicação curta do conceito de Workflow no Temporal. https://www.youtube.com/watch?v=zLjhNrOKphE
- **"Cloudflare Workflows: The Newest Developer Platform Primitive at Cloudflare"**, canal Cloudflare Developers, cerca de 8 minutos, em inglês. Apresentação do Cloudflare Workflows pelo próprio canal da empresa. https://www.youtube.com/watch?v=slS4RBV0SBk

## Conecta com

- [Agentes](02-agentes.md): a alternativa quando o caminho não é previsível.
- [Multi-agente](03-multi-agente.md): o padrão orchestrator-workers em escala.
- [Human-in-the-loop](06-human-in-the-loop.md): pausar o fluxo e esperar aprovação.
- [Escolha de modelo](../05-custo-e-latencia/01-escolha-de-modelo.md): modelo certo por etapa.
- [Filas e picos](../07-producao/04-filas-e-picos.md): rodar trabalho pesado fora da requisição.
- [Retries e fallbacks](../07-producao/02-retries-e-fallbacks.md): a mesma ideia de tentar de novo, no nível da chamada de API.

## Fontes

1. Building effective agents. Anthropic. https://www.anthropic.com/research/building-effective-agents (roadmap)
2. LangGraph. LangChain. https://langchain-ai.github.io/langgraph/ (roadmap)
3. Cloudflare Workflows. Cloudflare. https://developers.cloudflare.com/workflows/ (roadmap)
4. Temporal Docs. Temporal. https://docs.temporal.io/ (roadmap)
5. LangGraph, Workflows and agents. LangChain. https://docs.langchain.com/oss/python/langgraph/workflows-agents
6. Understanding Temporal. Temporal. https://docs.temporal.io/evaluate/understanding-temporal
7. Sleeping and retrying (Workflows). Cloudflare. https://developers.cloudflare.com/workflows/build/sleeping-and-retrying/
8. LangGraph, Persistence. LangChain. https://docs.langchain.com/oss/python/langgraph/persistence
