---
titulo: Agentes
etapa: 03 · Agentes
ordem: 2
resumo: Um agente é o modelo decidindo o próximo passo em loop até terminar a tarefa; ganha flexibilidade e paga em previsibilidade, custo e latência.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/03-agentes/agentes.mp4
---

## Em um parágrafo

<mark>Agente é um sistema em que o modelo dirige o próprio trabalho</mark>: a cada volta ele escolhe qual ferramenta usar, olha o resultado e decide se continua ou se já terminou. Compare com uma receita e um cozinheiro experiente. Uma receita diz cada passo na ordem (isso é um workflow, assunto do tópico 5). Um cozinheiro experiente prova, ajusta o tempero e decide o próximo passo sozinho. O agente é o cozinheiro: mais flexível, porém menos previsível.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do agente: o modelo decide o próximo passo, chama uma ferramenta, observa o resultado e decide de novo, em loop, até responder; limites de voltas, orçamento e permissões seguram o loop."><defs><marker id="seta-agentes" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Objetivo</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">a tarefa</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-agentes)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Decidir</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">o modelo escolhe</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-agentes)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">no workflow, quem</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">decide é o código</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Agir</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">chama uma tool</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-agentes)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Observar</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">o resultado</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-agentes)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">repete até acabar,</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">com max_turns</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Responder</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">sem pedir tool</text></svg></figure>

## Por que isso importa

<mark>Algumas tarefas não têm roteiro fixo</mark>. "Descubra por que o teste X falha e corrija" pode exigir ler três arquivos ou trinta, rodar comandos, mudar de hipótese no meio. Não dá para escrever esse caminho antes em `if/else`. Um agente resolve isso deixando o modelo escolher os passos.

Mas liberdade custa caro. O texto "Building effective agents", da Anthropic, separa os dois conceitos: em **workflows**, modelos e tools seguem caminhos de código definidos de antemão; em **agentes**, o próprio modelo controla o processo e o uso das tools. E dá um conselho que vale ouro: use a solução mais simples que funcione. Muitas vezes, uma única chamada bem feita, com busca de contexto e alguns exemplos, já basta [1].

O artigo também avisa que os agentes, por serem autônomos, custam mais e podem acumular erros, e por isso recomenda testes extensos em ambiente isolado (sandbox) e guardrails (regras de proteção) [1].

## Como funciona

### A intuição: um loop

Você já viu o loop no tópico anterior: o modelo pede uma tool, você executa, devolve o resultado. <mark>Um agente é esse mesmo loop com mais responsabilidade nas mãos do modelo</mark>.

O documento do Agent SDK descreve o ciclo em cinco passos [4]:

1. **Receber o prompt:** o modelo recebe o objetivo, as instruções, a lista de tools e o histórico.
2. **Avaliar e responder:** ele pode responder com texto, pedir uma ou mais tools, ou os dois.
3. **Executar as tools:** o programa roda cada pedido e coleta os resultados.
4. **Repetir:** os resultados voltam ao modelo para a próxima decisão, até ele produzir uma resposta sem nenhum pedido de tool.
5. **Devolver o resultado final.**

Cada passada pelo ciclo é chamada de **turno** (turn). Uma pergunta simples pode levar dois ou três turnos; uma tarefa complexa encadeia dezenas.

Essa ideia vem do paper ReAct (Yao et al., 2022), que propõe alternar raciocínio e ação: o modelo "pensa" no que fazer, age consultando uma fonte externa, observa e pensa de novo. Segundo o resumo do artigo, isso reduziu invenções (alucinações) e a propagação de erros em comparação com só raciocinar passo a passo sem consultar nada [5].

### Passo a passo, com um exemplo trabalhado

Imagine a tarefa: "Descubra por que o teste de desconto falha e corrija". Há um arquivo `desconto.py` com uma função `desconto(p)` que deveria devolver o preço com 10% de desconto, mas devolve só o desconto. O agente tem três tools: `run_tests`, `read_file` e `edit_file`.

Veja um agente de brinquedo, com regras fixas no lugar do modelo (não chama nenhuma API), só para mostrar o desenho do loop e como o contexto cresce a cada volta:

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

<mark>Note como o caminho foi decidido no meio da execução, a partir do que cada resultado mostrou</mark>. Com um workflow, você teria de prever essa sequência no código.

![Loop de um agente com o objetivo "corrigir o teste de desconto" e o modelo decidindo a cada turno. Turno 1 de 10: run_tests, falhou, devolveu 10.0 e o esperado era 90. Turno 2: read_file desconto.py. Turno 3: edit_file desconto.py. Turno 4: run_tests, OK. Turno 5: resposta final em texto, e o loop acaba. Ao lado de cada turno, uma barra mostra o contexto crescendo: 53, 101, 173, 180 e 182 caracteres.](./img/agente-loop-desconto.png)

### Mas e se o agente nunca terminar?

Este é o risco central. Veja o mesmo agente de brinquedo com um limite de apenas 3 turnos:

```
turno 1: run_tests({}) -> FALHOU: desconto(100) devolveu 10.0, esperado 90  (contexto: 53 caracteres)
turno 2: read_file({"path": "desconto.py"}) -> def desconto(p):  (contexto: 101 caracteres)
turno 3: edit_file({"path": "desconto.py", "old": "p * 0.1   # BUG: deveria dev) -> editado  (contexto: 173 caracteres)
resultado: error_max_turns
```

<mark>O agente foi cortado depois de editar, antes de verificar: ficou com o trabalho pela metade</mark>. No Agent SDK, isso é exatamente o que acontece: se o limite de turnos (`max_turns`) é atingido, a execução termina com um resultado de subtipo `error_max_turns`, sem resposta final. Existe também um limite de gasto, que corta a execução quando o custo estimado atinge o teto [4]. O número de turnos conta cada turno com tools mais um para a resposta final em texto, então escolha o limite com folga.

### O que faz um agente funcionar bem

1. **Boas ferramentas.** A Anthropic recomenda dar às ferramentas o mesmo cuidado que se dá a uma interface para humanos: descrições claras, exemplos de uso, limites bem marcados entre tools parecidas, e muitos testes para ver onde o modelo erra. A boa ferramenta torna o erro difícil de cometer [1][8].
2. **Sinais de que está avançando.** O agente precisa de retorno do ambiente (testes passando, erro de compilação) para saber se está no caminho. Tarefas com critério de sucesso claro, como programação e suporte ao cliente, funcionam bem. No exemplo acima, o `run_tests` do turno 4 é esse sinal.
3. **Limites.** Máximo de voltas ou de gasto, e uma pessoa supervisionando os pontos de risco.
4. **Contexto sob controle.** Cada volta aumenta o histórico (e os tokens cobrados). No Agent SDK, o contexto não zera entre turnos: tudo se acumula, e quando se aproxima do limite o SDK resume o histórico antigo (compactação automática) [4]. Em tarefas longas, outra saída é delegar a subagentes (próximo tópico).

### Os cinco padrões de workflow (para comparar)

Antes de escolher um agente, vale conhecer o que a Anthropic descreve como alternativa mais simples. São cinco padrões de workflow, em que o código decide o caminho:

| Padrão | Ideia em uma linha |
| --- | --- |
| Prompt chaining | Uma sequência de chamadas, cada uma usando a saída da anterior |
| Routing | Classificar a entrada e mandar para o caminho certo |
| Parallelization | Várias chamadas ao mesmo tempo, juntando os resultados |
| Orchestrator-workers | Um modelo divide a tarefa e delega a outros (parente do multi-agente) |
| Evaluator-optimizer | Um modelo gera, outro avalia, e repetem |

Eles são o assunto do [tópico de workflows](05-workflows.md). A regra de bolso do artigo: <mark>se os passos são conhecidos de antemão, use workflow</mark>; agente é para problemas abertos, em que o número de passos não dá para prever [1].

### Frameworks e SDKs

Um SDK é um kit de programação pronto. Algumas opções:

| Opção | Ideia |
| --- | --- |
| Claude Agent SDK | O mesmo loop, ferramentas e gestão de contexto do Claude Code, programáveis em Python e TypeScript |
| OpenAI Agents SDK | Poucas abstrações: agentes com instruções e tools, passagem de tarefa entre agentes (handoffs) e guardrails |
| Tool runner da SDK da Claude | Só automatiza o loop de tool use, sem ferramentas prontas |
| Loop próprio | Controle total, mais código para manter |

O artigo da Anthropic faz um alerta: frameworks podem esconder os prompts e as respostas atrás de camadas de abstração, dificultando a depuração; por isso recomenda começar chamando a API direto [1].

## Na prática

### Sem código

Você pode ver o loop de um agente num chat comum, fazendo o papel das ferramentas. No claude.ai, escreva: "Quero planejar um jantar para 6 pessoas com R$ 200. Você pode me pedir informações, uma por vez. Depois de cada resposta minha, diga o que aprendeu e qual será o próximo passo." Responda às perguntas do modelo e observe o ciclo: ele pede um dado, você responde, ele decide o passo seguinte.

Depois repita o experimento com um limite: "Você tem só 2 perguntas antes de dar a resposta final." Compare. Com poucos turnos, o modelo precisa decidir o que é mais importante perguntar, e a resposta fica menos completa. É o mesmo efeito de um limite de turnos em um agente de verdade.

### Com código

O código abaixo cria um agente com o Claude Agent SDK que lê um arquivo `utils.py`, procura bugs e corrige. As ferramentas de leitura e edição já vêm prontas no SDK, que roda o loop inteiro por você. Você vai ver no terminal o raciocínio do modelo, cada ferramenta que ele chama e, no fim, a palavra `success`.

Instalação: `pip install claude-agent-sdk` (Python 3.10 ou mais novo). Para TypeScript: `npm install @anthropic-ai/claude-agent-sdk`. Defina `ANTHROPIC_API_KEY` no ambiente.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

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
- **Erros que se acumulam.** <mark>Um erro numa volta contamina as seguintes</mark>. Por isso: teste em sandbox, use guardrails e, para tarefas longas, grave checkpoints para retomar do meio em vez de reiniciar.
- **Escolha de modelo.** Modelos maiores planejam melhor; os menores servem para etapas simples. No Agent SDK, também dá para ajustar quanto o modelo raciocina por turno. Valide com evals.
- **Permissões.** Comece com o mínimo (só leitura) e libere escrita e execução aos poucos. O SDK tem modos de permissão: comece pelo mais restrito, e use o mais permissivo só em ambiente isolado, como contêiner ou CI [4].
- **Observabilidade.** Acompanhe o custo e o número de turnos de cada execução; o SDK devolve esses dados no resultado.

## Erros comuns

- Não limitar voltas nem gasto, e descobrir o custo na fatura.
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

## Para ir além

- **Números do ReAct.** Em dois testes de ambientes interativos (ALFWorld e WebShop), o método superou aprendizado por imitação e por reforço em 34% e 10% de taxa de sucesso, respectivamente [5].
- **ACI e poka-yoke.** A "interface agente-computador" (ACI) é o desenho das ferramentas pensando no modelo. Um caso citado: no benchmark SWE-bench (tarefas reais de programação), o modelo errava caminhos relativos de arquivo; exigir caminhos absolutos resolveu. É o princípio japonês de poka-yoke: tornar o erro difícil de cometer [1].
- **Limite de gasto no SDK.** Além de `max_turns` (resultado `error_max_turns`), existe `max_budget_usd`, que gera o subtipo `error_max_budget_usd` quando o teto é atingido [4].
- **Modos de permissão.** O Agent SDK oferece `default`, `acceptEdits`, `plan`, `dontAsk`, `auto` e `bypassPermissions`; este último só deve ser usado em ambiente isolado [4].
- **Esforço e métricas.** A opção `effort` ajusta o raciocínio por turno ("low" para listar arquivos, "high" para depurar), e o resultado traz `total_cost_usd` e `num_turns` [4].

## Como estudar

1. Leia "Building effective agents" inteiro. É curto e é a base do resto da etapa [1].
2. Siga o quickstart do Claude Agent SDK e rode o agente que corrige bugs [6].
3. Exercício: peça uma tarefa de duas etapas e leia as mensagens do stream para ver cada decisão. O resultado esperado: uma sequência de mensagens `[tool] Read`, `[tool] Edit` e o `Fim: success` no final. Depois reduza `allowed_tools` e observe como o comportamento muda, e rode de novo com `max_turns=2` para ver o `error_max_turns`.
4. Opcional: leia o paper ReAct e compare com o loop do SDK [5].

## Vídeos para estudar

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
