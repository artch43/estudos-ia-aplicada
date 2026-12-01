---
titulo: Multi-agente
etapa: 03 · Agentes
ordem: 3
resumo: Dividir uma tarefa grande entre um agente coordenador e subagentes trabalhando em paralelo, o que rende mais em pesquisa ampla, mas custa muito mais tokens.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/03-agentes/multi-agente.mp4
---

## Em um parágrafo

Em um sistema multi-agente, <mark>um agente líder (o orquestrador) divide uma tarefa grande em partes, entrega cada parte a um subagente com contexto próprio e junta as respostas no final</mark>. Imagine um editor de jornal que precisa de uma reportagem sobre dez empresas. Em vez de apurar tudo sozinho, ele manda dez repórteres, cada um investigando uma empresa. Cada repórter volta com um resumo de uma página, e o editor escreve a matéria. O editor nunca lê as milhares de páginas que os repórteres leram.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do multi-agente: o líder divide a tarefa e delega partes a subagentes, cada um com contexto próprio e em paralelo; os subagentes devolvem só resumos; o líder junta e responde. Custa cerca de 15 vezes mais tokens."><defs><marker id="seta-multi-agente" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Tarefa</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">ampla</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-multi-agente)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Líder</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">divide e delega</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-multi-agente)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">objetivo, formato,</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">limites</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Subagentes</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">contexto próprio</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-multi-agente)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">em paralelo;</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">~15× os tokens</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Resumos</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">só o essencial</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-multi-agente)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Resposta</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">o líder junta</text></svg></figure>

## Por que isso importa

Todo modelo tem uma janela de contexto: o limite de texto que ele consegue "ter na cabeça" de uma vez. <mark>Uma pesquisa grande estoura esse limite</mark>, e quanto mais cheio o contexto, pior o modelo trabalha. Subagentes resolvem isso de duas formas:

- **Isolamento de contexto.** O subagente lê dezenas de páginas, mas só o resumo final volta ao líder. A documentação do Agent SDK diz isso com todas as letras: as chamadas de tool e os resultados intermediários ficam dentro do subagente, e só a mensagem final volta ao agente pai [3].
- **Paralelismo.** Várias partes independentes andam ao mesmo tempo: <mark>as tarefas terminam no tempo da mais lenta, e não na soma de todas</mark>.

A Anthropic descreve isso no seu sistema de pesquisa: um agente líder analisa a pergunta, planeja e dispara subagentes que pesquisam em paralelo. Na avaliação interna, um líder Claude Opus 4 com subagentes Claude Sonnet 4 superou um único Claude Opus 4 em 90,2% [1]. É um número da própria empresa, em um teste interno de pesquisa, e não um resultado que se aplica a qualquer tarefa.

## Como funciona

### Orquestrador e trabalhadores

No desenho da Anthropic, há um líder (LeadResearcher), vários subagentes, uma memória e, no fim, um agente de citações que liga cada afirmação à sua fonte. O líder salva o plano na memória porque o contexto pode ser truncado quando fica muito grande.

### Passo a passo, com um exemplo trabalhado

Vamos seguir o exemplo do editor: "Compare o risco regulatório de 5 empresas (Alfa, Beta, Gama, Delta e Epsilon)". Cada empresa tem 40 páginas de relatórios.

1. **O líder analisa e planeja.** Percebe que as 5 empresas são independentes entre si: um bom candidato a paralelismo. Anota o plano na memória.
2. **O líder delega.** Cria 5 subagentes e entrega a cada um uma instrução com objetivo, formato de saída, ferramentas sugeridas e limites. Por exemplo: "Leia os relatórios da Alfa em `/dados/alfa/`. Devolva em até 3 linhas a variação de receita e o principal risco regulatório. Não pesquise outras empresas."
3. **Os subagentes trabalham em paralelo,** cada um no seu próprio contexto, com seu próprio loop de busca e leitura (o loop de agente do tópico anterior).
4. **Cada subagente devolve só um resumo.** Por exemplo: "Alfa: receita cresceu, risco principal = regulação."
5. **O líder junta os 5 resumos,** escreve a comparação e, no sistema da Anthropic, entrega o texto a um agente de citações antes de responder.

Para sentir a diferença, veja uma simulação (sem chamar nenhum modelo: cada "subagente" apenas espera meio segundo e devolve um resumo de uma linha). Cada empresa tem 40 páginas de 3.000 caracteres:

```
1 agente so:   2.5 s | contexto acumulado: 600,000 caracteres
multi-agente:  0.5 s | contexto do lider: 259 caracteres | maior subagente: 120,000
material lido no total: 600,000 caracteres (o mesmo trabalho, so que repartido)
```

Dois efeitos aparecem. <mark>O tempo cai de 2,5 s para 0,5 s, porque os 5 subagentes rodam juntos</mark>. E o contexto do líder fica em 259 caracteres, em vez de acumular 600.000: cada subagente carrega no máximo 120.000. A simulação não mostra o preço dessa divisão: na vida real, cada subagente também recebe instruções e gera texto, e o total de tokens gastos sobe, como você vai ver em "O custo".

![O líder recebe a tarefa "Compare o risco regulatório de 5 empresas". Cinco subagentes (Alfa, Beta, Gama, Delta e Epsilon) leem 40 páginas cada, 120.000 caracteres no próprio contexto, e devolvem ao líder uma linha: "receita cresceu, risco = regulação". O líder junta as 5 linhas, 259 caracteres, na resposta final. Um relógio compara o tempo: 2,5 segundos com um agente só, em sequência, e 0,5 segundo com 5 subagentes em paralelo.](./img/multi-agente-5-empresas.png)

### O que a Anthropic aprendeu

Os números abaixo vêm do artigo da Anthropic sobre o sistema de pesquisa [1].

- **Gaste esforço de acordo com a dificuldade.** Para fatos simples, um agente basta. Para comparações diretas, poucos subagentes. Para pesquisa complexa, muitos subagentes com responsabilidades divididas.
- **Delegue com detalhe.** <mark>Instruções vagas geraram trabalho duplicado e lacunas</mark>. Cada subagente precisa de objetivo, formato de saída, dicas de ferramentas e limites da tarefa.
- **Tools bem descritas importam.** Um agente testador de ferramentas reescreveu descrições ruins e encurtou o tempo das tarefas.
- **Paralelize.** O líder usa vários subagentes ao mesmo tempo, e cada subagente usa várias tools em paralelo, o que reduziu bastante o tempo de pesquisa.
- **Comece amplo, depois afunile.** Buscas curtas e genéricas primeiro, detalhes depois.

### O custo

Segundo o mesmo artigo, <mark>agentes usam cerca de 4 vezes mais tokens que uma conversa comum, e sistemas multi-agente cerca de 15 vezes</mark>. Ou seja: parte do ganho vem simplesmente de gastar mais. Por isso o texto conclui que multi-agente só compensa em tarefas de alto valor [1].

### A crítica: quando divide e perde

A Cognition (empresa do agente de código Devin) publicou o texto "Don't Build Multi-Agents" com dois princípios: **compartilhe o contexto** (passe o histórico completo do agente, não só mensagens soltas) e **ações carregam decisões implícitas** (partes paralelas assumem coisas diferentes e entram em conflito).

O exemplo do texto: a tarefa é fazer um clone do jogo Flappy Bird, e ela é dividida em dois subagentes, um para o fundo e outro para o pássaro. O primeiro faz um fundo no estilo Super Mario; o segundo faz um pássaro que não se parece nem se move como o do Flappy Bird. O agente final precisa juntar duas coisas que não combinam. A recomendação deles é um agente único e linear por padrão, com um modelo extra que comprime o histórico, se a tarefa for muito longa [4].

As duas visões se conciliam. A própria Anthropic diz que <mark>multi-agente é ruim para tarefas que exigem contexto compartilhado ou têm muitas dependências entre as partes</mark>, e que a maior parte das tarefas de programação cai nesse grupo. Funciona melhor em trabalho **paralelizável**, com informação além de uma janela de contexto e muitas ferramentas [1].

### Mas e se...?

**...eu só quiser que um subagente "especialista" revise o código?** Funciona bem: é delegação focada, com contexto limpo e permissões restritas, e não um time de agentes tomando decisões entrelaçadas. O exemplo da documentação do SDK é um revisor só de leitura.

**...os subagentes precisarem conversar entre si?** No modelo orquestrador-trabalhadores, eles não conversam: tudo passa pelo líder. A Anthropic observa que os agentes de hoje ainda não são bons em coordenação e delegação em tempo real [1].

**...um subagente falhar?** Os sistemas de agentes mantêm estado, então erros se acumulam; o sistema da Anthropic retoma de checkpoints em vez de recomeçar do zero.

## Na prática

### Sem código

Você pode imitar a divisão de contexto com três conversas separadas no claude.ai. Abra duas abas e, em cada uma, cole um texto diferente (dois artigos curtos, por exemplo) pedindo: "Resuma em 3 linhas os pontos principais e o principal risco." Cada conversa é um "subagente": uma não sabe nada da outra.

Numa terceira conversa (o "líder"), cole só os dois resumos e peça uma comparação. Observe que o líder trabalha com pouco texto e não precisa ler os artigos inteiros. Depois tente o contrário: cole os dois textos longos numa conversa só e peça a mesma comparação. Compare o tamanho do que você colou e a clareza das respostas. Repare também em quanto trabalho a mais você teve: é o custo da divisão.

### Com código

O código abaixo define dois subagentes no Claude Agent SDK, um revisor de segurança só de leitura e um executor de testes, e deixa o agente principal delegar a eles. Você vai ver o resultado final da revisão no terminal.

> ⚠ Precisa de chave de API e de um projeto para revisar. Código conferido com a documentação oficial, mas não executado.

```python
import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions, AgentDefinition

async def main():
    async for msg in query(
        prompt="Revise o módulo de autenticação em busca de falhas de segurança",
        options=ClaudeAgentOptions(
            # "Agent" é a ferramenta que permite ao agente principal chamar subagentes
            allowed_tools=["Read", "Grep", "Glob", "Agent"],
            agents={
                "revisor": AgentDefinition(
                    # a descrição diz ao agente principal QUANDO usar este subagente
                    description="Especialista em revisão de código e segurança.",
                    # o prompt define o papel do subagente
                    prompt="Você revisa código. Aponte falhas de segurança e sugira correções.",
                    tools=["Read", "Grep", "Glob"],  # só leitura: não pode alterar nada
                    model="sonnet",                   # modelo mais barato para o subagente
                ),
                "testador": AgentDefinition(
                    description="Roda a suíte de testes e analisa falhas.",
                    prompt="Rode os testes e explique de forma clara o que falhou.",
                    tools=["Bash", "Read", "Grep"],
                ),
            },
            # teto de gasto: o gasto dos subagentes também conta
            max_budget_usd=5.0,
        ),
    ):
        if hasattr(msg, "result"):
            print(msg.result)

asyncio.run(main())
```

Pontos tirados da documentação [3]:

- **Contexto novo.** O subagente começa com contexto novo: o pai não passa o histórico nem os resultados das tools, só o texto do prompt de delegação (e o `CLAUDE.md` do projeto, quando carregado). Então inclua nesse texto caminhos de arquivo, mensagens de erro e decisões necessárias.
- **Só o resumo volta.** O pai recebe a mensagem final do subagente, que ele pode resumir de novo na sua resposta. Se quiser o texto literal, peça isso no prompt.
- **Descrição clara.** O Claude escolhe o subagente pela `description`. Se ele não delega, mencione o subagente pelo nome no prompt ("use o agente revisor").
- **Limites.** O SDK limita a profundidade de subagentes aninhados e quantos rodam ao mesmo tempo. O orçamento de gasto inclui os subagentes e, ao atingi-lo, o SDK recusa criar novos.

Para acompanhar o custo do teste do exercício, o resultado final traz `total_cost_usd` [7].

## Decisões e trade-offs

- **Use quando** o trabalho divide em partes independentes (pesquisa, análise de vários documentos), o volume de informação passa de um contexto, e o valor da tarefa paga o custo em tokens [1].
- **Evite quando** as partes dependem muito umas das outras ou precisam do mesmo contexto, como mudar um sistema de código com muitos arquivos acoplados [1][4].
- **Mistura de modelos.** Líder mais forte e subagentes mais baratos é um padrão comum (foi o usado no sistema de pesquisa da Anthropic) [1]. No SDK, cada subagente pode ter o seu próprio modelo.
- **Restrinja ferramentas.** O campo `tools` limita o que cada subagente pode fazer. Um revisor só precisa de leitura.
- **Frameworks.** LangGraph e CrewAI (do roadmap) organizam times de agentes. O LangGraph é um framework de orquestração de baixo nível para agentes de longa duração e com estado, em que você desenha o fluxo como um grafo, com execução durável e pausa para aprovação humana. O CrewAI descreve agentes que trabalham em "crews" (equipes) e "flows" com estado [6][2]. Para começar, os subagentes do próprio SDK bastam.
- **Gargalo.** O líder espera cada lote de subagentes terminar; a própria Anthropic cita execução assíncrona como melhoria futura.
- **Workflow como alternativa.** Se o roteiro de paralelismo é conhecido de antemão (sempre "uma chamada por documento"), o padrão de workflow "parallelization" ou "orchestrator-workers" é mais previsível que um líder que decide sozinho [5].

## Erros comuns

- Avaliar o caminho exato em vez do resultado final. Agentes válidos chegam ao mesmo lugar por rotas diferentes.
- Ignorar o debug: sem tracing completo, sistemas não determinísticos são quase impossíveis de depurar [1].
- Deixar o líder repassar resumos longos: o ganho de contexto some. Peça respostas curtas e em formato fixo.

## Resumo para fixar

- Multi-agente = um líder que delega partes a subagentes com contexto próprio e junta só os resumos.
- Os ganhos vêm do isolamento de contexto e do paralelismo; o preço é cerca de 15 vezes mais tokens que um chat, segundo a Anthropic.
- Funciona bem em pesquisa ampla e partes independentes; funciona mal quando as partes compartilham contexto e dependem umas das outras (a maior parte da programação).
- Delegar bem é o centro: objetivo, formato de saída, ferramentas e limites em cada instrução.
- O subagente não herda a conversa do pai: só o prompt de delegação.
- Comece com um agente só; divida quando o contexto ou o tempo exigirem e o valor da tarefa pagar a conta.

## Para ir além

- **Truncamento do contexto.** No sistema da Anthropic, quando o contexto passa de 200.000 tokens ele é truncado, e por isso o líder salva o plano na memória [1].
- **Quanto esforço por tarefa.** Fatos simples: 1 agente com 3 a 10 chamadas de tool. Comparações diretas: 2 a 4 subagentes com 10 a 15 chamadas cada. Pesquisa complexa: mais de 10 subagentes [1].
- **Ganhos medidos.** Reescrever descrições de ferramentas cortou 40% do tempo das tarefas, e paralelizar (3 a 5 subagentes, cada um com 3 ou mais tools) reduziu em até 90% o tempo de pesquisa em consultas complexas [1].
- **BrowseComp.** É um teste de navegação na web. Três fatores explicaram 95% da variação de desempenho, e só o uso de tokens explicou 80% [1].
- **Limites do SDK.** Por padrão, até 3 níveis de subagentes aninhados e 20 rodando ao mesmo tempo, ajustáveis pelas variáveis de ambiente `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` e `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`. Subagentes criados pelo agente principal rodam em segundo plano por padrão [3].
- **Modelo por subagente e gasto total.** O campo `model` aceita aliases como `sonnet`, `opus`, `haiku` ou `inherit`. Em Python, `model_usage` mostra o gasto de toda a árvore de agentes. A documentação avisa que o Claude Opus 5 delega a subagentes com mais facilidade que modelos anteriores [3][7].

## Como estudar

1. Leia o artigo de pesquisa multi-agente da Anthropic e anote os números de custo [1].
2. Leia "Don't Build Multi-Agents" e liste onde as duas visões concordam [4].
3. Exercício: rode o código acima com uma tarefa de duas partes independentes (por exemplo, "revise `auth.py` e `pagamento.py`"). Depois rode a mesma tarefa com um agente só e compare custo (`total_cost_usd`) e tempo. O resultado esperado: o multi-agente termina mais rápido, mas custa mais.
4. Experimento extra: peça uma tarefa de partes acopladas (renomear uma função usada em vários arquivos) e veja se dividir ajudou ou atrapalhou.

## Vídeos para estudar

- **"How Anthropic Builds Multi-Agent Systems: Patterns and Pitfalls"**, canal Databricks Events, cerca de 18 minutos, em inglês. Padrões e armadilhas de sistemas multi-agente, segundo o título. Serve para quem já leu o artigo e quer ouvir a discussão. https://www.youtube.com/watch?v=IPu3HwtQb18
- **"Multi Agent Systems Explained: How AI Agents & LLMs Work Together"**, canal IBM Technology, cerca de 8 minutos, em inglês. Introdução curta a como agentes e modelos trabalham juntos. Serve como primeiro contato com o conceito. https://www.youtube.com/watch?v=sWH0T4Zez6I

## Conecta com

- [Agentes](02-agentes.md): o bloco de construção de cada subagente.
- [Workflows](05-workflows.md): orquestração com passos fixos, no lugar de um líder que decide.
- [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md): o limite que motiva a divisão.
- [Citações](../02-rag/07-citacoes.md): o agente de citação do sistema de pesquisa.
- [Escolha de modelo](../05-custo-e-latencia/01-escolha-de-modelo.md): líder forte, subagentes baratos.
- [Observabilidade](../07-producao/01-observabilidade.md): tracing para depurar sistemas não determinísticos.

## Fontes

1. "How we built our multi-agent research system", Anthropic (roadmap). https://www.anthropic.com/research/multi-agent-research-system
2. CrewAI Docs, CrewAI (roadmap). https://docs.crewai.com/
3. "Subagents in the SDK", Claude Agent SDK, Anthropic. https://code.claude.com/docs/en/agent-sdk/subagents
4. "Don't Build Multi-Agents", Cognition. https://cognition.com/blog/dont-build-multi-agents
5. "Building effective agents", Anthropic. https://www.anthropic.com/research/building-effective-agents
6. LangGraph overview, LangChain Docs. https://docs.langchain.com/oss/python/langgraph/overview
7. "How the agent loop works", Claude Agent SDK, Anthropic. https://code.claude.com/docs/en/agent-sdk/agent-loop
