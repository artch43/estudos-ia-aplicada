---
titulo: Workflows
etapa: 03 · Agentes
ordem: 5
resumo: Quando os passos já são conhecidos, um fluxo fixo com o modelo em pontos específicos é mais barato, testável e confiável que um agente, e ganha estado durável e retry por passo.
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## Em uma frase

Um workflow é uma sequência de passos desenhada por você em código, em que o modelo entra só em pontos escolhidos, em vez de decidir sozinho o caminho todo.

Pense numa linha de montagem. Cada estação faz uma tarefa fixa, na ordem, e uma delas pode usar um especialista (o modelo). Um agente seria um artesão que decide a cada momento o que fazer. A linha de montagem é menos flexível, mas muito mais previsível.

## Por que isso importa

Muita gente começa direto por um agente porque parece mais "inteligente". Só que a maioria das aplicações reais tem passos que você já conhece: receber um e-mail, classificar, buscar dados, redigir resposta, enviar. Nesses casos, deixar o modelo improvisar o caminho adiciona custo, demora e erros sem ganho.

O texto "Building effective agents" da Anthropic resume: workflows servem para tarefas bem definidas que pedem previsibilidade; agentes, para problemas abertos em que o número de passos não dá para prever. E aconselha começar pelo mais simples, só aumentando a complexidade quando isso melhora o resultado de forma demonstrável.

## Como funciona

### Cinco padrões de workflow

A Anthropic descreve cinco desenhos que cobrem a maior parte dos casos:

1. **Prompt chaining (encadeamento).** Cada chamada ao modelo processa a saída da anterior, com checagens em código no meio. Exemplo: gerar um roteiro, verificar se atende a regras, depois escrever o texto. Troca um pouco de tempo por mais precisão.
2. **Routing (roteamento).** Uma primeira chamada classifica a entrada e a envia para o caminho certo. Exemplo: perguntas simples vão para um modelo pequeno e barato, as difíceis para um modelo maior.
3. **Parallelization (paralelização).** Chamadas independentes rodam ao mesmo tempo e o código junta o resultado. Variações: dividir em partes independentes, ou rodar a mesma tarefa várias vezes e votar.
4. **Orchestrator-workers.** Um modelo central divide a tarefa e delega a modelos auxiliares, mas as subtarefas não são definidas de antemão. É a ponte para o multi-agente.
5. **Evaluator-optimizer.** Um modelo gera, outro avalia e dá feedback, em ciclo. Serve quando há critério claro de qualidade, como numa tradução literária refinada por críticas.

### Estado durável: lições de sistemas distribuídos

Fluxos de IA costumam ser longos: chamam várias APIs, esperam uma pessoa, passam por falhas. Se o servidor cai no passo 4 de 6, você não quer recomeçar do zero (e repetir uma cobrança!). Daí vêm duas ideias:

- **Estado durável:** o progresso é gravado em disco, e o fluxo retoma de onde parou.
- **Retry por passo:** se um passo falha, só ele é repetido, com espera crescente entre tentativas.

Ferramentas que entregam isso:

| Ferramenta | Ideia |
| --- | --- |
| LangGraph | Você descreve o fluxo como um grafo de nós (funções) e arestas (ordem); guarda estado e permite pausar |
| Cloudflare Workflows | Execução durável em Workers; cada `step.do` tem retry automático e o estado persiste por minutos, horas ou semanas |
| Temporal | Plataforma de "durable execution": se o processo morre, outro reconstrói o estado a partir do histórico e continua |

No Temporal há uma regra importante: o código do workflow precisa ser determinístico (dar sempre o mesmo resultado), porque é reexecutado para reconstruir o estado. Tudo que fala com o mundo de fora, como chamar uma API de modelo, vai em uma "Activity", que tem retry e timeout configuráveis.

## Na prática

O código abaixo monta um workflow de duas etapas com LangGraph: primeiro o modelo extrai os pontos principais de um texto, depois escreve um resumo de uma frase. Você vai ver o resumo impresso. Instalação: `pip install langgraph anthropic`.

```python
from typing_extensions import TypedDict
from langgraph.graph import StateGraph, START, END
import anthropic

client = anthropic.Anthropic()

def perguntar(prompt: str) -> str:
    r = client.messages.create(
        model="claude-haiku-5-5",  # modelo pequeno: etapas simples
        max_tokens=500,
        messages=[{"role": "user", "content": prompt}],
    )
    return r.content[0].text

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
g.add_edge(START, "extrair")     # começo -> extrair
g.add_edge("extrair", "resumir") # extrair -> resumir
g.add_edge("resumir", END)       # resumir -> fim
fluxo = g.compile()

print(fluxo.invoke({"texto": "MCP é um padrão aberto..."})["resumo"])
```

Para durabilidade, veja como fica no Cloudflare Workflows (TypeScript, exemplo da documentação). Cada `step.do` é um passo com retry; o fluxo pode esperar um evento por até 24 horas sem consumir recursos de um servidor ligado:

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

## Decisões e trade-offs

- **Passos conhecidos: workflow.** Passos desconhecidos: agente. Muitos sistemas bons são híbridos, com um agente dentro de um passo do fluxo.
- **Modelo por etapa.** Num workflow é fácil usar modelo pequeno onde basta e grande só onde precisa, e medir cada etapa separadamente.
- **LangGraph, Cloudflare ou Temporal?** LangGraph quando o foco é orquestrar chamadas de modelo e agentes. Cloudflare Workflows se você já está no ecossistema Workers. Temporal quando o processo é crítico e longo, com necessidade forte de confiabilidade.
- **Testes.** Cada passo tem entrada e saída conhecidas, então dá para testar e avaliar separadamente, o que é bem mais difícil num agente.
- **Valores e limites mudam.** Consulte as páginas de preços e limites de cada plataforma, que a documentação consultada não detalha.

## Erros comuns

- Usar agente para algo que um fluxo de três passos resolveria.
- Passos que não são idempotentes (rodar duas vezes causa efeito duplo, como cobrar duas vezes) combinados com retry automático.
- Colocar chamadas de rede dentro de código determinístico de workflow no Temporal, em vez de em Activities.
- Não guardar o estado: um erro no último passo obriga a refazer (e pagar) tudo.
- Passar texto livre entre passos quando um formato estruturado evitaria erros.
- Esquecer um limite de tentativas no retry.

## Como estudar

1. Releia a seção de workflows em "Building effective agents" e identifique qual dos cinco padrões cada app que você usa segue.
2. Faça o exemplo de encadeamento do LangGraph acima e adicione um nó de roteamento.
3. Exercício: leia a página de Cloudflare Workflows e o conceito de durable execution do Temporal e escreva em três frases o que cada um resolve.

## Conecta com

- [Agentes](02-agentes.md): a alternativa quando o caminho não é previsível.
- [Multi-agente](03-multi-agente.md): o padrão orchestrator-workers em escala.
- [Human-in-the-loop](06-human-in-the-loop.md): pausar o fluxo e esperar aprovação.
- [Escolha de modelo](../05-custo-e-latencia/01-escolha-de-modelo.md): modelo certo por etapa.
- [Filas e picos](../07-producao/04-filas-e-picos.md): rodar trabalho pesado fora da requisição.

## Fontes

1. Building effective agents (roadmap). Anthropic. https://www.anthropic.com/research/building-effective-agents
2. LangGraph (roadmap). LangChain. https://langchain-ai.github.io/langgraph/
3. Cloudflare Workflows (roadmap). Cloudflare. https://developers.cloudflare.com/workflows/
4. Temporal Docs (roadmap). Temporal. https://docs.temporal.io/
5. LangGraph, Workflows and agents. LangChain. https://docs.langchain.com/oss/python/langgraph/workflows-agents
6. Understanding Temporal. Temporal. https://docs.temporal.io/evaluate/understanding-temporal
