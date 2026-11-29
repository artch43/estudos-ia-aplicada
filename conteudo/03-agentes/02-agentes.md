---
titulo: Agentes
etapa: 03 · Agentes
ordem: 2
resumo: Um agente é o modelo decidindo o próximo passo em loop até terminar a tarefa; ganha flexibilidade e paga em previsibilidade, custo e latência.
tempo_leitura: 15 min
atualizado_em: 2026-11-28
---

## Em uma frase

Agente é um sistema em que o modelo dirige o próprio trabalho: a cada volta ele escolhe qual ferramenta usar, olha o resultado e decide se continua ou se já terminou.

Compare com uma receita e um cozinheiro experiente. Uma receita diz cada passo na ordem (isso é um workflow, assunto do tópico 5). Um cozinheiro experiente prova, ajusta o tempero e decide o próximo passo sozinho. O agente é o cozinheiro: mais flexível, porém menos previsível.

## Por que isso importa

Algumas tarefas não têm roteiro fixo. "Descubra por que o teste X falha e corrija" pode exigir ler três arquivos ou trinta, rodar comandos, mudar de hipótese no meio. Não dá para escrever esse caminho antes em `if/else`. Um agente resolve isso deixando o modelo escolher os passos.

Mas liberdade custa caro. O texto "Building effective agents", da Anthropic, separa os dois conceitos: em **workflows**, modelos e tools seguem caminhos de código definidos de antemão; em **agentes**, o próprio modelo controla o processo e o uso das tools [1]. E dá um conselho que vale ouro: use a solução mais simples que funcione. Muitas vezes, uma única chamada bem feita, com busca de contexto e alguns exemplos, já basta [1].

O artigo também avisa que os agentes, por serem autônomos, custam mais e podem acumular erros, e por isso recomenda testes extensos em ambiente isolado (sandbox) e guardrails (regras de proteção) [1].

## Como funciona

### A intuição: um loop

Você já viu o loop no tópico anterior: o modelo pede uma tool, você executa, devolve o resultado. Um agente é esse mesmo loop com mais responsabilidade nas mãos do modelo.

O documento do Agent SDK descreve o ciclo em cinco passos [4]:

1. **Receber o prompt:** o modelo recebe o objetivo, as instruções, a lista de tools e o histórico.
2. **Avaliar e responder:** ele pode responder com texto, pedir uma ou mais tools, ou os dois.
3. **Executar as tools:** o programa roda cada pedido e coleta os resultados.
4. **Repetir:** os resultados voltam ao modelo para a próxima decisão, até ele produzir uma resposta sem nenhum pedido de tool.
5. **Devolver o resultado final.**

Cada passada pelo ciclo é chamada de **turno** (turn). Uma pergunta simples pode levar dois ou três turnos; uma tarefa complexa encadeia dezenas [4].

Essa ideia vem do paper ReAct (Yao et al., 2022), que propõe alternar raciocínio e ação: o modelo "pensa" no que fazer, age consultando uma fonte externa, observa e pensa de novo. Segundo o resumo do artigo, isso reduziu invenções (alucinações) e a propagação de erros em comparação com só raciocinar passo a passo sem consultar nada, e em dois testes de ambientes interativos (ALFWorld e WebShop) superou métodos de aprendizado por imitação e reforço em 34% e 10% de taxa de sucesso, respectivamente [5].

### Passo a passo, com um exemplo trabalhado

Imagine a tarefa: "Descubra por que o teste de desconto falha e corrija". Há um arquivo `desconto.py` com uma função `desconto(p)` que deveria devolver o preço com 10% de desconto, mas devolve só o desconto. O agente tem três tools: `run_tests`, `read_file` e `edit_file`.

Rodei um agente de brinquedo, com regras fixas no lugar do modelo (não chama nenhuma API), só para mostrar o desenho do loop e como o contexto cresce a cada volta:

```
turno 1: run_tests({}) -> FALHOU: desconto(100) devolveu 10.0, esperado 90  (contexto: 53 caracteres)
turno 2: read_file({"path": "desconto.py"}) -> def desconto(p):  (contexto: 101 caracteres)
turno 3: edit_file({"path": "desconto.py", "old": "p * 0.1   # BUG: deveria dev) -> editado  (contexto: 173 caracteres)
turno 4: run_tests({}) -> OK  (contexto: 180 caracteres)
turno 5: FIM -> Corrigi desconto.py: agora devolve p - p*0.1. Testes passam.  (contexto: 182 caracteres)
resultado: success
```

Leia a sequência como um detetive trabalhando:

- **Turno 1, observar.** O agente roda os testes. A observação ("devolveu 10.0, esperado 90") diz que o problema é o cálculo.
- **Turno 2, investigar.** Ele lê o arquivo para ver o código.
- **Turno 3, agir.** Edita a linha com o bug.
- **Turno 4, verificar.** Roda os testes de novo. "OK" é o sinal de que avançou de verdade.
- **Turno 5, terminar.** Responde em texto, sem pedir tool: é o fim do loop.

Note como o caminho foi decidido no meio da execução, a partir do que cada resultado mostrou. Com um workflow, você teria de prever essa sequência no código.

![Loop de um agente com o objetivo "corrigir o teste de desconto" e o modelo decidindo a cada turno. Turno 1 de 10: run_tests, falhou, devolveu 10.0 e o esperado era 90. Turno 2: read_file desconto.py. Turno 3: edit_file desconto.py. Turno 4: run_tests, OK. Turno 5: resposta final em texto, e o loop acaba. Ao lado de cada turno, uma barra mostra o contexto crescendo: 53, 101, 173, 180 e 182 caracteres.](./img/agente-loop-desconto.png)

### Mas e se o agente nunca terminar?

Este é o risco central. Rodei o mesmo agente de brinquedo com um limite de apenas 3 turnos:

```
turno 1: run_tests({}) -> FALHOU: desconto(100) devolveu 10.0, esperado 90  (contexto: 53 caracteres)
turno 2: read_file({"path": "desconto.py"}) -> def desconto(p):  (contexto: 101 caracteres)
turno 3: edit_file({"path": "desconto.py", "old": "p * 0.1   # BUG: deveria dev) -> editado  (contexto: 173 caracteres)
resultado: error_max_turns
```

O agente foi cortado depois de editar, antes de verificar: ficou com o trabalho pela metade. No Agent SDK, isso é exatamente o que acontece: se o limite de turnos (`max_turns`) é atingido, a execução termina com um resultado de subtipo `error_max_turns`, sem resposta final. Existe também `max_budget_usd`, que corta quando o gasto estimado atinge o teto (subtipo `error_max_budget_usd`) [4]. O número de turnos conta cada turno com tools mais um para a resposta final em texto, então escolha o limite com folga.

### O que faz um agente funcionar bem

1. **Boas ferramentas.** A Anthropic chama isso de "interface agente-computador" (ACI) e recomenda dar a ela o mesmo cuidado que se dá a uma interface para humanos: descrições claras, exemplos de uso, limites bem marcados entre tools parecidas, e muitos testes para ver onde o modelo erra [1][8]. Um caso citado: no benchmark SWE-bench, o modelo errava caminhos relativos de arquivo depois de sair do diretório raiz; passar a exigir caminhos absolutos resolveu. É o princípio japonês de poka-yoke: tornar o erro difícil de cometer [1].
2. **Sinais de que está avançando.** O agente precisa de retorno do ambiente (testes passando, erro de compilação) para saber se está no caminho. Tarefas com critério de sucesso claro, como programação e suporte ao cliente, funcionam bem. No exemplo acima, o `run_tests` do turno 4 é esse sinal.
3. **Limites.** Máximo de voltas ou de gasto, e uma pessoa supervisionando os pontos de risco [1][4].
4. **Contexto sob controle.** Cada volta aumenta o histórico (e os tokens cobrados). No Agent SDK, o contexto não zera entre turnos: tudo se acumula, e quando se aproxima do limite o SDK resume o histórico antigo (compactação automática) [4]. Em tarefas longas, outra saída é delegar a subagentes (próximo tópico).

### Os cinco padrões de workflow (para comparar)

Antes de escolher um agente, vale conhecer o que a Anthropic descreve como alternativa mais simples. São cinco padrões de workflow, em que o código decide o caminho [1]:

| Padrão | Ideia em uma linha |
| --- | --- |
| Prompt chaining | Uma sequência de chamadas, cada uma usando a saída da anterior |
| Routing | Classificar a entrada e mandar para o caminho certo |
| Parallelization | Várias chamadas ao mesmo tempo, juntando os resultados |
| Orchestrator-workers | Um modelo divide a tarefa e delega a outros (parente do multi-agente) |
| Evaluator-optimizer | Um modelo gera, outro avalia, e repetem |

Eles são o assunto do [tópico de workflows](05-workflows.md). A regra de bolso do artigo: se os passos são conhecidos de antemão, use workflow; agente é para problemas abertos, em que o número de passos não dá para prever [1].

### Frameworks e SDKs

Um SDK é um kit de programação pronto. Algumas opções:

| Opção | Ideia |
| --- | --- |
| Claude Agent SDK | O mesmo loop, ferramentas e gestão de contexto do Claude Code, programáveis em Python e TypeScript [2] |
| OpenAI Agents SDK | Poucas abstrações: agentes com instruções e tools, passagem de tarefa entre agentes (handoffs), guardrails, sessões e tracing [3] |
| Tool runner da SDK da Claude | Só automatiza o loop de tool use, sem ferramentas prontas |
| Loop próprio | Controle total, mais código para manter |

O artigo da Anthropic faz um alerta: frameworks podem esconder os prompts e as respostas atrás de camadas de abstração, dificultando a depuração; por isso recomenda começar chamando a API direto [1].

## Na prática

O código abaixo cria um agente com o Claude Agent SDK que lê um arquivo `utils.py`, procura bugs e corrige. As ferramentas de leitura e edição já vêm prontas no SDK, que roda o loop inteiro por você. Você vai ver no terminal o raciocínio do modelo, cada ferramenta que ele chama e, no fim, a palavra `success`.

Instalação: `pip install claude-agent-sdk` (Python 3.10 ou mais novo). Para TypeScript: `npm install @anthropic-ai/claude-agent-sdk`. Defina `ANTHROPIC_API_KEY` no ambiente [6].

Não executei este código, porque exige chave de API. Conferi os nomes das opções (`allowed_tools`, `permission_mode`, `max_turns`, `max_budget_usd`, `ResultMessage` e seus subtipos) na documentação oficial do SDK [4][6].

```python
import asyncio
from claude_agent_sdk import (
    query, ClaudeAgentOptions, AssistantMessage, ResultMessage,
)

async def main():
    try:
        # query() cria o loop do agente e devolve as mensagens aos poucos (streaming)
        async for msg in query(
            prompt="Revise utils.py procurando bugs que causem crash e corrija.",
            options=ClaudeAgentOptions(
                allowed_tools=["Read", "Edit", "Glob"],  # ferramentas aprovadas sem perguntar
                permission_mode="acceptEdits",           # aceita edições de arquivo
                max_turns=20,                            # teto de voltas
                max_budget_usd=2.0,                      # teto de gasto desta execução
            ),
        ):
            if isinstance(msg, AssistantMessage):
                for bloco in msg.content:
                    if hasattr(bloco, "text"):
                        print(bloco.text)                # o que o modelo pensou
                    elif hasattr(bloco, "name"):
                        print(f"[tool] {bloco.name}")    # a ferramenta que ele chamou
            elif isinstance(msg, ResultMessage):
                print("Fim:", msg.subtype)               # success, error_max_turns, ...
    except Exception as erro:
        # um query() de uma só chamada levanta erro depois de entregar um resultado de erro
        print("Sessão terminou com erro:", erro)

asyncio.run(main())
```

Quatro avisos tirados da documentação do SDK [4][6]. Primeiro, ele não carrega arquivos `.env` sozinho; carregue você. Segundo, `allowed_tools` só pré-aprova as ferramentas listadas, não proíbe as outras (para bloquear de verdade existe `disallowed_tools`). Terceiro, `max_turns` e `max_budget_usd` são o seu cinto de segurança contra execução e gasto descontrolados, e o orçamento pode ser ultrapassado em até o custo de uma resposta, então deixe folga. Quarto, quando o limite é atingido, o `query()` entrega um resultado de erro e depois levanta uma exceção; por isso o `try`. Confira os nomes na referência da versão que instalar, pois a API muda rápido.

## Decisões e trade-offs

- **Workflow ou agente?** Se você consegue desenhar os passos antes, use workflow: é mais barato, testável e previsível. Agente é para quando o número de passos não dá para prever [1].
- **Custo e latência.** Cada volta é uma chamada de API com o histórico crescendo. A Anthropic mediu que, no seu sistema de pesquisa, agentes usam cerca de 4 vezes os tokens de uma conversa comum [7].
- **Erros que se acumulam.** Um erro numa volta contamina as seguintes. Por isso: teste em sandbox, use guardrails e, para tarefas longas, grave checkpoints para retomar do meio em vez de reiniciar [1][7].
- **Escolha de modelo.** Modelos maiores planejam melhor; os menores servem para etapas simples. No Agent SDK, a opção `effort` ajusta quanto o modelo raciocina por turno ("low" para listar arquivos, "high" para depurar) [4]. Valide com evals.
- **Permissões.** Comece com o mínimo (só leitura) e libere escrita e execução aos poucos. O SDK tem modos de permissão (`default`, `acceptEdits`, `plan`, `dontAsk`, `auto`, `bypassPermissions`); `bypassPermissions` só em ambiente isolado, como contêiner ou CI [4].
- **Observabilidade.** Os resultados trazem `total_cost_usd` e `num_turns`, úteis para acompanhar custo e tamanho das execuções [4].

## Erros comuns

- Usar agente onde um workflow ou uma chamada única resolvia.
- Não limitar voltas nem gasto, e descobrir o custo na fatura.
- Escolher `max_turns` baixo demais: o agente é cortado antes da resposta final e o resultado vem como `error_max_turns`, sem texto [4].
- Dar acesso amplo demais (um shell com permissão total) sem sandbox.
- Ter tools que se sobrepõem e confundem o modelo [1].
- Não registrar o passo a passo (trace); sem isso, depurar um agente é adivinhação.
- Avaliar só "no olho", sem um conjunto fixo de tarefas de teste.
- Tratar o texto que o agente lê (páginas, e-mails, arquivos) como se fosse ordem do usuário.
- Colocar regras permanentes só no prompt inicial: com a compactação do histórico, instruções do começo podem se perder. A documentação do SDK recomenda deixá-las no `CLAUDE.md`, que é reinjetado a cada chamada [4].

## Resumo para fixar

- Agente = modelo decidindo o próximo passo em loop, observando o resultado de cada ação, até responder sem pedir tool.
- A diferença para workflow: no workflow o código decide o caminho; no agente, o modelo decide.
- O agente funciona melhor onde há sinal claro de progresso (testes, erros de compilação) e as tools são bem descritas.
- Sempre ponha limites: `max_turns`, orçamento e permissões mínimas.
- Cada volta aumenta o contexto e o custo; erros se acumulam.
- Comece pela solução mais simples: uma chamada, um workflow, e só então um agente.

## Como estudar

1. Leia "Building effective agents" inteiro. É curto e é a base do resto da etapa [1].
2. Siga o quickstart do Claude Agent SDK e rode o agente que corrige bugs [6].
3. Exercício: peça uma tarefa de duas etapas e leia as mensagens do stream para ver cada decisão. O resultado esperado: uma sequência de mensagens `[tool] Read`, `[tool] Edit` e o `Fim: success` no final. Depois reduza `allowed_tools` e observe como o comportamento muda, e rode de novo com `max_turns=2` para ver o `error_max_turns`.
4. Opcional: leia o paper ReAct e compare com o loop do SDK [5].

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026; as durações vêm da busca do YouTube e as descrições se baseiam apenas em título, canal e duração.

- **"Como Funciona o Loop de um Agente de IA"**, canal Erro de Overflow, cerca de 7 minutos, em português. Explica o loop do agente, ideal como primeira introdução em português. https://www.youtube.com/watch?v=6kb8jF0Vz_g
- **"How We Build Effective Agents: Barry Zhang, Anthropic"**, canal AI Engineer, cerca de 15 minutos, em inglês. Palestra de um autor do artigo "Building effective agents" sobre como a Anthropic constrói agentes. Serve para quem já leu o artigo e quer ouvir o raciocínio por trás dele. https://www.youtube.com/watch?v=D7_ipDqhtwk
- **"Building more effective AI agents"**, canal Anthropic, cerca de 19 minutos, em inglês. Vídeo do canal oficial da Anthropic sobre construção de agentes. Serve como complemento ao artigo. https://www.youtube.com/watch?v=uhJJgc-0iTQ

## Conecta com

- [Tool use](01-tool-use.md): o loop que sustenta o agente.
- [Workflows](05-workflows.md): a alternativa quando os passos são conhecidos.
- [Multi-agente](03-multi-agente.md): quando um contexto só não basta.
- [Human-in-the-loop](06-human-in-the-loop.md): aprovação em ações de risco.
- [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md): o limite que o histórico do agente consome.
- [Context engineering](../05-custo-e-latencia/03-context-engineering.md): como manter o contexto de agentes longos sob controle.
- [Permissões de tools](../06-seguranca/02-permissoes-de-tools.md): o mínimo que cada ferramenta precisa poder fazer.

## Fontes

1. "Building effective agents", Anthropic (roadmap). https://www.anthropic.com/research/building-effective-agents
2. Claude Agent SDK, visão geral, Anthropic (roadmap). https://code.claude.com/docs/en/agent-sdk/overview
3. OpenAI Agents SDK, OpenAI (roadmap). https://openai.github.io/openai-agents-python/
4. "How the agent loop works", Claude Agent SDK, Anthropic. https://code.claude.com/docs/en/agent-sdk/agent-loop
5. Yao et al., "ReAct: Synergizing Reasoning and Acting in Language Models" (2022). https://arxiv.org/abs/2210.03629
6. Claude Agent SDK, quickstart, Anthropic. https://code.claude.com/docs/en/agent-sdk/quickstart.md
7. "How we built our multi-agent research system", Anthropic. https://www.anthropic.com/research/multi-agent-research-system
8. "Writing effective tools for agents", Anthropic Engineering. https://www.anthropic.com/engineering/writing-tools-for-agents
