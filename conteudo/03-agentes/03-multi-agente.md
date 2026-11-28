---
titulo: Multi-agente
etapa: 03 · Agentes
ordem: 3
resumo: Dividir uma tarefa grande entre um agente coordenador e subagentes trabalhando em paralelo, o que rende mais em pesquisa ampla, mas custa muito mais tokens.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Em um sistema multi-agente, um agente líder (o orquestrador) divide uma tarefa grande em partes, entrega cada parte a um subagente com contexto próprio e junta as respostas no final.

Imagine um editor de jornal que precisa de uma reportagem sobre dez empresas. Em vez de apurar tudo sozinho, ele manda dez repórteres, cada um investigando uma empresa. Cada repórter volta com um resumo de uma página, e o editor escreve a matéria. O editor nunca lê as milhares de páginas que os repórteres leram.

## Por que isso importa

Todo modelo tem uma janela de contexto: o limite de texto que ele consegue "ter na cabeça" de uma vez. Uma pesquisa grande estoura esse limite, e quanto mais cheio o contexto, pior o modelo trabalha. Subagentes resolvem isso de duas formas:

- **Isolamento de contexto.** O subagente lê dezenas de páginas, mas só o resumo final volta ao líder. O histórico do líder fica limpo.
- **Paralelismo.** Várias partes independentes andam ao mesmo tempo, em vez de uma depois da outra.

A Anthropic descreve isso no seu sistema de pesquisa: um agente líder analisa a pergunta, planeja e dispara subagentes que pesquisam em paralelo. Na avaliação interna, um líder Claude Opus 4 com subagentes Claude Sonnet 4 superou um único Opus 4 em 90,2%.

## Como funciona

### Orquestrador e trabalhadores

```
            ┌─▶ subagente A (busca tema 1) ─┐
usuário ─▶ líder ─▶ subagente B (busca tema 2) ─┼─▶ líder junta ─▶ resposta
            └─▶ subagente C (busca tema 3) ─┘
```

Cada subagente roda seu próprio loop de busca e devolve só os achados condensados. No sistema da Anthropic, o líder também salva o plano em memória, porque o contexto acima de 200.000 tokens é truncado, e um agente final adiciona as citações antes da resposta chegar ao usuário.

### O que a Anthropic aprendeu

- **Gaste esforço de acordo com a dificuldade.** Para fatos simples, 1 agente com 3 a 10 chamadas de tool. Para comparações, 2 a 4 subagentes com 10 a 15 chamadas cada. Para pesquisa complexa, mais de 10 subagentes.
- **Delegue com detalhe.** Instruções vagas geraram trabalho duplicado e lacunas. Cada subagente precisa de objetivo, formato de saída, dicas de ferramentas e limites da tarefa.
- **Tools bem descritas importam.** Pedir ao próprio Claude para reescrever descrições ruins de tools cortou em 40% o tempo para concluir tarefas.
- **Paralelize.** O líder usa de 3 a 5 subagentes ao mesmo tempo, e cada subagente usa 3 ou mais tools em paralelo, o que reduziu o tempo de pesquisa em até 90% em consultas complexas.
- **Comece amplo, depois afunile.** Buscas curtas e genéricas primeiro, detalhes depois.

### O custo

Segundo o mesmo artigo, agentes usam cerca de 4 vezes mais tokens que uma conversa comum, e sistemas multi-agente cerca de 15 vezes. Na avaliação de navegação na web (BrowseComp), três fatores explicaram 95% da variação de desempenho, e só o uso de tokens explicou 80%. Ou seja: parte do ganho vem simplesmente de gastar mais.

### A crítica: quando divide e perde

A Cognition (empresa do agente de código Devin) publicou o texto "Don't Build Multi-Agents" (junho de 2025) com dois princípios: **compartilhe o contexto** (passe o histórico completo, não só mensagens soltas) e **ações carregam decisões implícitas** (partes paralelas assumem coisas diferentes e entram em conflito). O exemplo: um subagente faz um fundo no estilo Super Mario, outro faz um pássaro que não combina com o jogo, e o último tem de reconciliar. A recomendação deles é um agente único e linear por padrão.

As duas visões se conciliam: a Anthropic diz que multi-agente é ruim para tarefas com muito contexto compartilhado e dependências entre partes, como a maior parte de programação. Funciona melhor em trabalho **paralelizável**, com informação além de uma janela e muitas ferramentas.

## Na prática

O código abaixo define dois subagentes no Claude Agent SDK, um revisor de segurança só de leitura e um executor de testes, e deixa o agente principal delegar a eles. Você vai ver o resultado final da revisão no terminal.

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
            # teto de gasto: subagentes também contam
            max_budget_usd=5.0,
        ),
    ):
        if hasattr(msg, "result"):
            print(msg.result)

asyncio.run(main())
```

Pontos tirados da documentação: o subagente começa com contexto novo (não vê o histórico do pai, só o texto do prompt de delegação), então inclua nele caminhos de arquivo e decisões necessárias. O padrão do SDK permite até 3 níveis de subagentes aninhados e 20 rodando ao mesmo tempo; dá para ajustar com as variáveis `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` e `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`.

## Decisões e trade-offs

- **Use quando** o trabalho divide em partes independentes (pesquisa, análise de vários documentos), o volume de informação passa de um contexto, e o valor da tarefa paga o custo em tokens.
- **Evite quando** as partes dependem muito umas das outras ou precisam do mesmo contexto, como mudar um sistema de código com muitos arquivos acoplados.
- **Mistura de modelos.** Líder mais forte e subagentes mais baratos é um padrão comum (foi o usado no sistema de pesquisa da Anthropic).
- **Frameworks.** LangGraph e CrewAI (do roadmap) organizam times de agentes. O CrewAI descreve processos sequenciais, hierárquicos ou híbridos, e fluxos (flows) com estado. Para começar, as subagentes do próprio SDK bastam.
- **Gargalo.** O líder espera cada lote de subagentes terminar; a própria Anthropic cita execução assíncrona como melhoria futura.

## Erros comuns

- Criar vários agentes "por organização" (um para cada papel) em uma tarefa que um único agente faria melhor.
- Delegar com uma frase vaga e receber trabalho duplicado.
- Não limitar profundidade, número de subagentes e gasto: um prompt pode virar uma árvore de agentes.
- Esperar que o subagente enxergue a conversa do pai.
- Avaliar o caminho exato em vez do resultado final. Agentes válidos chegam ao mesmo lugar por rotas diferentes.
- Ignorar o debug: sem tracing completo, sistemas não determinísticos são quase impossíveis de depurar.

## Como estudar

1. Leia o artigo de pesquisa multi-agente da Anthropic e anote os números de custo.
2. Leia "Don't Build Multi-Agents" e liste onde as duas visões concordam.
3. Exercício: rode o código acima com uma tarefa de duas partes independentes. Depois rode a mesma tarefa com um agente só e compare custo (`total_cost_usd`) e tempo.

## Conecta com

- [Agentes](02-agentes.md): o bloco de construção de cada subagente.
- [Workflows](05-workflows.md): orquestração com passos fixos, no lugar de um líder que decide.
- [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md): o limite que motiva a divisão.
- [Citações](../02-rag/07-citacoes.md): o agente de citação do sistema de pesquisa.

## Fontes

1. How we built our multi-agent research system (roadmap). Anthropic. https://www.anthropic.com/research/multi-agent-research-system
2. CrewAI Docs (roadmap). CrewAI. https://docs.crewai.com/
3. Subagents in the SDK. Anthropic. https://code.claude.com/docs/en/agent-sdk/subagents.md
4. Don't Build Multi-Agents. Walden Yan, Cognition. https://cognition.com/blog/dont-build-multi-agents
5. Building effective agents. Anthropic. https://www.anthropic.com/research/building-effective-agents
