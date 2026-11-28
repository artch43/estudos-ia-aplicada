---
titulo: Agentes
etapa: 03 · Agentes
ordem: 2
resumo: Um agente é o modelo decidindo o próximo passo em loop até terminar a tarefa; ganha flexibilidade e paga em previsibilidade, custo e latência.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Agente é um sistema em que o modelo dirige o próprio trabalho: a cada volta ele escolhe qual ferramenta usar, olha o resultado e decide se continua ou se já terminou.

Compare com uma receita e um cozinheiro experiente. Uma receita diz cada passo na ordem (isso é um workflow, assunto do tópico 5). Um cozinheiro experiente prova, ajusta o tempero e decide o próximo passo sozinho. O agente é o cozinheiro: mais flexível, porém menos previsível.

## Por que isso importa

Algumas tarefas não têm roteiro fixo. "Descubra por que o teste X falha e corrija" pode exigir ler três arquivos ou trinta, rodar comandos, mudar de hipótese no meio. Não dá para escrever esse caminho antes em `if/else`. Um agente resolve isso deixando o modelo escolher os passos.

Mas liberdade custa caro. O texto "Building effective agents", da Anthropic, separa os dois conceitos: em **workflows**, modelos e tools seguem caminhos de código definidos de antemão; em **agentes**, o próprio modelo controla o processo. E dá um conselho que vale ouro: use a solução mais simples que funcione. Muitas vezes, uma única chamada bem feita, com busca de contexto e alguns exemplos, já basta.

## Como funciona

### A intuição: um loop

Você já viu o loop no tópico anterior: o modelo pede uma tool, você executa, devolve o resultado. Um agente é esse mesmo loop com mais responsabilidade nas mãos do modelo.

```
objetivo ─▶ [ modelo decide ] ─▶ chama tool ─▶ resultado ─┐
                 ▲                                         │
                 └─────────────── observa ◀────────────────┘
        termina quando o modelo responde sem pedir tool
```

Essa ideia vem do paper ReAct (Yao et al.), que propõe alternar raciocínio e ação: o modelo "pensa" no que fazer, age consultando uma fonte externa, observa e pensa de novo. Segundo o artigo, isso reduziu invenções (alucinações) e a propagação de erros em comparação com só raciocinar sem consultar nada.

### O que faz um agente funcionar bem

1. **Boas ferramentas.** A Anthropic chama isso de "interface agente-computador" (ACI) e recomenda dar a ela o mesmo cuidado que se dá a uma interface para humanos: descrições claras, exemplos de uso, limites bem marcados entre tools parecidas, e muitos testes para ver onde o modelo erra. Um caso citado: no benchmark SWE-bench, o modelo errava caminhos relativos de arquivo; passar a exigir caminhos absolutos resolveu. É o princípio de tornar o erro difícil de cometer.
2. **Sinais de que está avançando.** O agente precisa de retorno do ambiente (testes passando, erro de compilação) para saber se está no caminho. Tarefas com critério de sucesso claro, como programação e suporte ao cliente, funcionam bem.
3. **Limites.** Máximo de voltas ou de gasto, e uma pessoa supervisionando os pontos de risco.
4. **Contexto sob controle.** Cada volta aumenta o histórico (e os tokens cobrados). Em tarefas longas, é preciso resumir, descartar resultados antigos ou delegar a subagentes (próximo tópico).

### Frameworks e SDKs

Um SDK é um kit de programação pronto. Algumas opções:

| Opção | Ideia |
| --- | --- |
| Claude Agent SDK | O mesmo loop, ferramentas e gestão de contexto do Claude Code, programáveis em Python e TypeScript |
| OpenAI Agents SDK | Poucas abstrações: agentes com instruções e tools, passagem de tarefa entre agentes (handoffs), guardrails, sessões e tracing |
| Tool runner da SDK da Claude | Só automatiza o loop de tool use, sem ferramentas prontas |
| Loop próprio | Controle total, mais código para manter |

## Na prática

O código abaixo cria um agente com o Claude Agent SDK que lê um arquivo `utils.py`, procura bugs e corrige. As ferramentas de leitura e edição já vêm prontas no SDK, que roda o loop inteiro por você. Você vai ver no terminal o raciocínio do modelo, cada ferramenta que ele chama e, no fim, a palavra `success`.

Instalação: `pip install claude-agent-sdk` (Python 3.10 ou mais novo). Para TypeScript: `npm install @anthropic-ai/claude-agent-sdk`. Defina `ANTHROPIC_API_KEY` no ambiente.

```python
import asyncio
from claude_agent_sdk import (
    query, ClaudeAgentOptions, AssistantMessage, ResultMessage,
)

async def main():
    # query() cria o loop do agente e devolve as mensagens aos poucos (streaming)
    async for msg in query(
        prompt="Revise utils.py procurando bugs que causem crash e corrija.",
        options=ClaudeAgentOptions(
            allowed_tools=["Read", "Edit", "Glob"],  # ferramentas aprovadas sem perguntar
            permission_mode="acceptEdits",           # aceita edições de arquivo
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
            print("Fim:", msg.subtype)               # resultado final

asyncio.run(main())
```

Três avisos tirados da documentação do SDK. Primeiro, ele não carrega arquivos `.env` sozinho; carregue você. Segundo, `allowed_tools` só pré-aprova as ferramentas listadas, não proíbe as outras (para restringir de verdade existe a opção `tools`). Terceiro, `max_budget_usd` é seu cinto de segurança contra gasto descontrolado. Confira os nomes das opções na referência da versão que instalar, pois a API muda rápido.

## Decisões e trade-offs

- **Workflow ou agente?** Se você consegue desenhar os passos antes, use workflow: é mais barato, testável e previsível. Agente é para quando o número de passos não dá para prever.
- **Custo e latência.** Cada volta é uma chamada de API com o histórico crescendo. A Anthropic mediu que, no seu sistema de pesquisa, agentes usam cerca de 4 vezes os tokens de uma conversa comum.
- **Erros que se acumulam.** Um erro numa volta contamina as seguintes. Por isso: teste em ambiente isolado (sandbox) e use guardrails (regras de proteção).
- **Escolha de modelo.** Modelos maiores planejam melhor; os menores servem para etapas simples. Valide com evals.
- **Permissões.** Comece com o mínimo (só leitura) e libere escrita e execução aos poucos.

## Erros comuns

- Usar agente onde um workflow ou uma chamada única resolvia.
- Não limitar voltas nem gasto, e descobrir o custo na fatura.
- Dar acesso amplo demais (um shell com permissão total) sem sandbox.
- Ter tools que se sobrepõem e confundem o modelo.
- Não registrar o passo a passo (trace); sem isso, depurar um agente é adivinhação.
- Avaliar só "no olho", sem um conjunto fixo de tarefas de teste.
- Tratar o texto que o agente lê (páginas, e-mails, arquivos) como se fosse ordem do usuário.

## Como estudar

1. Leia "Building effective agents" inteiro. É curto e é a base do resto da etapa.
2. Siga o quickstart do Claude Agent SDK e rode o agente que corrige bugs.
3. Exercício: peça uma tarefa de duas etapas e leia as mensagens do stream para ver cada decisão. Depois reduza `allowed_tools` e observe como o comportamento muda.
4. Opcional: leia o paper ReAct e compare com o loop do SDK.

## Conecta com

- [Tool use](01-tool-use.md): o loop que sustenta o agente.
- [Workflows](05-workflows.md): a alternativa quando os passos são conhecidos.
- [Multi-agente](03-multi-agente.md): quando um contexto só não basta.
- [Human-in-the-loop](06-human-in-the-loop.md): aprovação em ações de risco.
- [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md): o limite que o histórico do agente consome.

## Fontes

1. Building effective agents (roadmap). Anthropic. https://www.anthropic.com/research/building-effective-agents
2. Claude Agent SDK, visão geral (roadmap). Anthropic. https://code.claude.com/docs/en/agent-sdk/overview
3. OpenAI Agents SDK (roadmap). OpenAI. https://openai.github.io/openai-agents-python/
4. Claude Agent SDK, quickstart. Anthropic. https://code.claude.com/docs/en/agent-sdk/quickstart.md
5. ReAct: Synergizing Reasoning and Acting in Language Models. Yao et al. https://arxiv.org/abs/2210.03629
6. Writing effective tools for agents. Anthropic Engineering. https://www.anthropic.com/engineering/writing-tools-for-agents
7. How we built our multi-agent research system. Anthropic. https://www.anthropic.com/research/multi-agent-research-system
