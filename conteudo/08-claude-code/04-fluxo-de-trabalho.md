---
titulo: Fluxo de trabalho com o Claude Code
etapa: 08 · Claude Code
ordem: 4
resumo: O ciclo explorar, planejar, implementar, verificar e commitar; como dar ao agente um jeito de conferir o próprio trabalho; e como controlar contexto, modelo, esforço e permissões.
tempo_leitura: 15 min
atualizado_em: 2026-11-29
video: videos/08-claude-code/fluxo-de-trabalho.mp4
---

## Em um parágrafo

Trabalhe em ciclos curtos (entender, planejar, construir, conferir, guardar) e, acima de tudo, <mark>dê ao agente algo que ele possa rodar para saber se o trabalho está mesmo pronto</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do fluxo de trabalho: explorar, planejar, implementar, verificar e commitar; a verificação precisa de algo que rode e diga passou ou falhou; tarefas pequenas pulam o plano."><defs><marker id="seta-fluxo-de-trabalho" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Explorar</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">ler o código</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-fluxo-de-trabalho)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Planejar</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">pule se pequeno</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-fluxo-de-trabalho)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Implementar</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">em passos</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-fluxo-de-trabalho)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Verificar</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">teste ou build</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-fluxo-de-trabalho)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">algo que rode e</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">diga passou/falhou</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Commitar</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">com evidência</text></svg></figure>

## Por que isso importa

Um pedreiro que levanta a parede sem prumo nem nível só descobre o desvio quando a casa está torta. O prumo é barato e avisa na hora. <mark>Para o agente de código, o prumo é um teste, um build ou um linter</mark>.

A documentação oficial resume o problema em poucas linhas: o Claude para quando o trabalho "parece pronto"; se ele não tem nada para rodar que diga se está pronto de verdade, "parece pronto" é tudo o que ele tem, e <mark>na prática você vira o conjunto de testes</mark>. Quase toda reclamação do tipo "ele disse que terminou e não funcionava" vem daí. [1]

Este tópico é o "como se trabalha" depois que a estrutura está montada ([tópico 03](03-estrutura-do-projeto.md)) e antes de automatizar com skills e hooks ([tópico 05](05-skills-subagentes-e-hooks.md)).

## Como funciona

### O ciclo: explorar, planejar, implementar, verificar, commitar

O ciclo é este, com um exemplo ao lado de cada passo (a funcionalidade "marcar tarefa como concluída" da lista de tarefas):

1. **Explorar.** Antes de mexer, peça para o Claude ler e explicar: "como as tarefas são salvas hoje?". Explorar um repositório grande enche o contexto de leituras de arquivos; para isso a documentação sugere delegar a um subagente, e só o resumo volta à sua conversa. [2]
2. **Planejar.** Peça um plano antes do código. O **plan mode** (modo de planejamento) deixa o Claude ler arquivos, rodar comandos de exploração e escrever um plano, mas ele não edita seus arquivos de código até você aprovar. [3]
3. **Implementar.** Com o plano aprovado, o Claude escreve o código. Se ele sair do rumo, `Esc` interrompe e mantém tudo que foi feito até ali. [1]
4. **Verificar.** Rodar testes, typecheck, linter, ou comparar uma captura de tela com o mockup.
5. **Commitar.** Pedir um commit com mensagem descritiva e, se for o caso, um PR ("create a pr" funciona direto, segundo a documentação). [2]

![Diagrama do ciclo de trabalho para a funcionalidade "marcar tarefa como concluída", em cinco caixas em círculo. 1, explorar: "como as tarefas são salvas?". 2, planejar: plan mode, com plano em 3 etapas. 3, implementar: etapa 1 do plano. 4, verificar: pnpm test e pnpm tsc --noEmit, com saída vermelha ou verde. Se a saída for vermelha, uma seta volta para implementar para corrigir. Se for verde, segue para 5, commitar. Depois do commit, o comando /clear leva a uma próxima tarefa, em sessão limpa.](./img/ciclo-de-trabalho.png)

**Mas e se a tarefa for pequena?** Pule o plano. Corrigir um typo não precisa de plano, e a documentação lembra que, na maioria dos casos, o primeiro prompt simples já faz a coisa certa. Plano compensa em mudanças que tocam vários arquivos ou em código que você não conhece. Esta regra de bolso é prática, não vem da documentação. [1]

### Plan mode: como entrar e sair

Por padrão, `Shift+Tab` percorre os modos de permissão durante a sessão. Para entrar direto no plan mode:

- Digite `/plan` antes de um prompt (vale para aquele prompt).
- Inicie com `claude --permission-mode plan`.
- Ou faça `Shift+Tab` até a barra de status mostrar "plan mode on".

Quando o plano fica pronto, o Claude o apresenta e pergunta como seguir: aprovar e executar, aprovar e revisar cada edição, ou pedir ajustes ("No, keep planning"). Os arquivos de plano ficam numa pasta interna do Claude Code; se quiser o plano no repositório, peça: "salve o plano aprovado em `docs/plans/`". Salvar o plano no projeto é um hábito útil, não uma exigência da documentação: o contexto da conversa não dura para sempre, e o arquivo sim. Os detalhes (como editar o plano no seu editor de texto, por exemplo) estão em "Para ir além".

### Permissões: o que o Claude pode fazer sem perguntar

Cada sessão tem um **modo de permissão**, que define o que roda sem perguntar. Vai do mais restrito (`default`, que pede aprovação para quase tudo) ao mais solto (`bypassPermissions`, só para containers isolados). O modo `plan` só lê e explora. Comece pelo mais restrito e libere aos poucos. Regras `deny` valem em todos os modos, inclusive `bypassPermissions`. Por isso, o que **nunca** pode acontecer (ler o `.env`, por exemplo) vai em `deny` ou em hook, não numa frase pedindo cuidado. A lista completa de modos está em "Para ir além". [1][3]

### Dar uma forma de verificação

O "prumo" do agente é qualquer coisa que ele rode e que dê "passou" ou "falhou": um arquivo de teste, o código de saída do build, um linter, um script que compara saídas, uma captura de tela ao lado do mockup. Se o repositório já tem uma dessas coisas, <mark>a linha mais útil do `CLAUDE.md` é o comando que a roda</mark>. [1]

A documentação descreve quatro níveis de rigor, do mais solto ao mais firme:

1. **No prompt:** "rode os testes de autenticação e continue até passarem". O Claude decide sozinho quando está satisfeito. Funciona hoje, sem configurar nada.
2. **`/goal`:** define uma condição (por exemplo, `/goal all tests in tests/auth pass and lint is clean`) que um modelo separado confere depois de cada turno; o Claude continua até ela valer. É mais útil em execuções longas sem supervisão.
3. **Hook `Stop`:** o Claude Code roda o seu script quando o agente tenta terminar. Se o script sai com código 2, o agente volta a trabalhar. É imposto pelo programa, não pedido por texto.
4. **Revisão por quem não escreveu:** `/code-review` revisa o diff num subagente que não viu a conversa. [1]

O exemplo do hook `Stop` que a documentação dá para exigir typecheck verde:

> ⚠ Precisa do Claude Code instalado. Código conferido com a documentação oficial, mas não executado.

```json
{
  "hooks": {
    "Stop": [
      { "hooks": [ { "type": "command", "command": "pnpm tsc --noEmit 1>&2 || exit 2" } ] }
    ]
  }
}
```

Por que `1>&2`? Porque o que vai para o stderr volta ao Claude como motivo para não terminar. O comando simulado `sh -c 'false 1>&2 || exit 2'` sai com `exit=2`.

Em todos os níveis, **peça evidência**: o comando que rodou e a saída dele, não um "tudo passou" solto.

Dois praticantes reconhecidos reforçam. Simon Willison começa sessões em projetos existentes com "First run the tests": isso obriga o agente a descobrir como rodar a suíte e o deixa propenso a rodá-la de novo depois, além de dar uma ideia do tamanho do projeto pelo número de testes. Armin Ronacher recomenda deixar comandos críticos num `Makefile` e logs que o agente consiga ler. São práticas da comunidade, não regras da Anthropic. [5][6]

### Contexto: o que o agente "tem na cabeça"

**Contexto** é tudo que o modelo vê na sessão: conversa, arquivos lidos, saídas de comandos. A cada pedido, a conversa inteira é reenviada, então uma sessão que acumulou três tarefas diferentes relê as três a cada turno. Isso custa tokens e atenção (pense na janela de contexto do [tópico 05 de Fundamentos](../01-fundamentos/05-janela-de-contexto.md)). [1]

Os controles que você tem:

- `/clear`: recomeça do zero. Use entre tarefas sem relação. A documentação diz que custa nada e evita pagar pelo histórico da tarefa anterior.
- `/compact`: resume a conversa. Dá para dizer o foco, e o Claude Code também compacta sozinho antes de a janela encher.
- `Esc`: para o Claude no meio de uma ação sem perder nada.
- `/rewind` (ou `Esc` duas vezes com o prompt vazio): volta código, conversa ou ambos a um ponto anterior. Os checkpoints cobrem arquivos editados pelas ferramentas de edição do Claude, não os alterados por comandos Bash, e não substituem o git. [1]
- `claude --continue` retoma a sessão mais recente do diretório; `claude --resume` deixa escolher.

Há uma regra de ouro da documentação para correções: <mark>se você corrigiu a mesma coisa duas vezes e continua errado, **não faça uma terceira correção**</mark>: rode `/clear` e escreva um prompt melhor que incorpore o que aprendeu. A conversa com duas tentativas fracassadas tem justamente isso para o Claude reler. [1]

### Prompts melhores: dizer o que ele não enxerga

A documentação defende escrever só o que o Claude não descobre lendo o código, e dar prompts específicos:

| Em vez de | Tente |
|---|---|
| "fix the login bug" | "users report login fails after the session times out. look at token refresh in src/auth/, write a failing test that reproduces it, then fix it" |
| "add a calendar widget" | "follow the pattern in HotDogWidget.php and build a calendar widget that lets you pick a month and page between years. no new libraries" |

Use `@arquivo` para incluir o conteúdo de um arquivo na mensagem e cole imagens (capturas de tela de erros ou de designs) direto no prompt. Quando você ainda não sabe o que quer, a documentação sugere pedir uma entrevista: "Interview me until you could write the spec, then write it to SPEC.md", e depois abrir uma sessão nova para construir a partir do arquivo. É a ponte para o [tópico 02](02-design-md.md). [1][2]

### Modelo e esforço

**Esforço** é o quanto o modelo "pensa" antes de responder. Em nov/2026 a documentação diz que os modelos atuais vêm no nível `medium`, suficiente para trabalho do dia a dia de escopo claro. Ajuste com `/effort`: [1]

- `high` ou `xhigh` para bugs em código que você não escreveu, testes instáveis, mudanças em muitos lugares.
- `low` para idas e vindas rápidas em que você revisa cada resultado.
- `max` só para problemas difíceis que você deixa rodando sem você; em tarefas comuns tende a pensar demais.
- A palavra `ultrathink` num prompt dá raciocínio profundo só para aquela mensagem.

A troca de modelo é com `/model` (por exemplo `/model fable`). Sonnet custa menos em trabalho de rotina e Haiku serve para subagentes simples. Cada modelo tem seu próprio cache, então o primeiro pedido depois de uma troca relê a conversa inteira sem desconto: troque em momentos naturais de pausa, de preferência com `/compact` antes. [1]

### Subagentes e sessões em paralelo

Subagentes valem a pena para trabalho independente em paralelo, para manter saídas longas fora da conversa e para ter um revisor que não viu seu raciocínio. O custo é mais tokens, e por padrão eles usam o mesmo modelo (ou menor) na mesma tarefa: dão paralelismo ou olhar novo, não uma resposta mais inteligente. Detalhes no [tópico 05](05-skills-subagentes-e-hooks.md). [1]

Para duas tarefas ao mesmo tempo sem colisão, use worktrees: `claude --worktree feature-auth` (ou `claude -w feature-auth`) cria uma cópia isolada do repositório numa branch própria, e o repositório precisa ter pelo menos um commit. Arquivos ignorados pelo git, como `.env`, não vêm junto (veja "Para ir além"). [1][2]

## Na prática

### Sem código

No Claude Code, abra um projeto seu e pressione `Shift+Tab` até a barra mostrar "plan mode on". Peça: "como as tarefas são salvas hoje?" e depois "proponha um plano para marcar tarefa como concluída". <mark>Observe que ele lê e escreve o plano, mas não edita nenhum arquivo de código antes de você aprovar</mark>. Rode `/clear` ao terminar e note que a conversa recomeça do zero, sem o histórico anterior.

### Com código

Uma sessão completa para a spec `docs/specs/lista-tarefas.md`, como sequência de prompts. Os prompts seguem os padrões da documentação.

> ⚠ Precisa do Claude Code e de uma conta. Prompts conferidos com a documentação oficial, mas não executados.

```text
# 1. Explorar (sessão nova)
Leia @docs/specs/lista-tarefas.md e @CLAUDE.md e me diga o que falta para começar.

# 2. Planejar (Shift+Tab até "plan mode on", ou /plan antes do prompt)
Proponha um plano de implementação em etapas pequenas, com o teste de cada etapa.
Quando eu aprovar, salve o plano em docs/plans/lista-tarefas.md.

# 3. Implementar (depois de aprovar o plano)
Implemente a etapa 1. Rode "pnpm test" e "pnpm tsc --noEmit" e mostre a saída.

# 4. Verificar
Use um subagente para revisar o diff contra @docs/specs/lista-tarefas.md.
Confira se cada requisito foi implementado e se os casos de borda têm teste;
aponte só falhas de corretude e ignore estilo.

# 5. Commitar
Faça um commit com mensagem descritiva.

# Entre tarefas sem relação
/clear
```

O pedido "ignore estilo" não é detalhe: a documentação avisa que um revisor sempre acha *alguma coisa*, e se você corrige tudo acaba com camadas de abstração e testes para casos que não existem. [1]

Para a mesma sessão em modo não interativo (CI, scripts), a documentação mostra `claude -p "prompt"`, com opções para limitar o que roda e quantos turnos. Deixe uma execução longa solta só depois de responder cinco perguntas: ela sabe o que é "pronto"? Consegue conferir o próprio trabalho? O que pode tocar? O que a para (turnos, orçamento)? Quem aprova o resultado? [1]

## Decisões e trade-offs

- **Plano sempre?** Não. Plano em mudanças de vários arquivos ou território desconhecido; dispense em correções de uma linha.
- **Nível de verificação:** quanto mais firme (hook `Stop`), menos você vigia, mas mais configuração e mais manutenção. A documentação aconselha <mark>manter pequeno o conjunto de regras impostas</mark>: se você chegar a quarenta, a maioria provavelmente são preferências que o Claude poderia ponderar sozinho. [1]
- **Modo de permissão:** Manual é seguro, mas depois do décimo pedido você aprova sem ler; `bypassPermissions` só em ambiente descartável. `auto` fica no meio, com um classificador, que é um julgamento de modelo e pode errar: regras que não podem falhar vão em `deny` ou hook. [1]
- **Sessão longa ou várias curtas?** <mark>Várias curtas, uma por tarefa, com `/clear` entre elas</mark>. Com janela de 1M de tokens e compactação automática, ficar sem espaço é raro, mas contexto focado dá respostas melhores e custa menos.
- **Subagente ou conversa principal?** Subagente para saída longa ou revisor independente; para tarefa curta, é mais lento e caro.

## Erros comuns

- Aceitar "está pronto" sem ver a saída dos testes.
- Subir o esforço ao máximo por reflexo: mais esforço não dá conhecimento que o modelo não tem.
- Esperar que checkpoints/`/rewind` substituam o git (eles não rastreiam mudanças feitas por Bash).

## Resumo para fixar

- O ciclo é explorar, planejar, implementar, verificar, commitar; pule o plano em tarefas pequenas.
- O ponto mais importante: dar ao agente algo que ele rode e responda passou/falhou, e pedir evidência.
- Quatro níveis de verificação: pedir no prompt, `/goal`, hook `Stop`, revisão por quem não escreveu.
- Contexto é caro: `/clear` entre tarefas, `/compact` com foco, e depois de duas correções erradas, recomece com um prompt melhor.
- Esforço `medium` basta no dia a dia; suba para `high`/`xhigh` em casos sutis; reserve `max` para trabalho autônomo difícil.
- Regras que não admitem exceção vão em hooks ou `deny`, não em texto.

## Para ir além

- **Modos de permissão.** `default` (leituras nas pastas de trabalho), `acceptEdits` (também edições e comandos simples de arquivos como `mkdir`, `mv`, `cp`), `plan` (leitura e exploração), `auto` (tudo, com um modelo classificador checando cada ação), `dontAsk` (só leituras e ferramentas pré-aprovadas) e `bypassPermissions` (tudo). Em nov/2026, terminal e extensão do VS Code começam em `auto` no Claude Code 2.1.283 ou mais novo; em modo não interativo (`claude -p`) o padrão é `default` [3].
- **Plan mode.** Com `Ctrl+G` você abre o plano no editor de texto antes de aprovar; os arquivos ficam em `~/.claude/plans/` (ou na pasta definida em `plansDirectory`) [3].
- **Limite do hook `Stop`.** Se o hook bloquear oito vezes seguidas sem nenhuma chamada de ferramenta no meio, o Claude Code encerra o turno mesmo assim; o limite muda com `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP` [1].
- **Sessões nomeadas.** `/clear nome` identifica a sessão que você está deixando; `/rename nome` e depois `claude --resume nome` retomam uma sessão nomeada; `/compact keep the API changes and the test commands` dá um foco ao resumo [1][2].
- **Cache e worktrees.** O cache de prompt dura cerca de uma hora em assinatura e cinco minutos com chave de API [1]. Para levar arquivos ignorados pelo git (como `.env`) a um worktree, liste-os num arquivo `.worktreeinclude` na raiz [1].
- **Modo não interativo.** `claude -p` aceita `--allowedTools`, `--permission-mode dontAsk` e `--max-turns` para limitar o que roda e quantos turnos [1].

## Como estudar

1. Leia a seção "Give Claude a check to run" das boas práticas e o texto curto do Simon Willison.
2. Escolha uma tarefa pequena de um projeto seu e faça o ciclo completo: explorar, plan mode, implementar, verificar com a evidência colada, commitar. Resultado esperado: você consegue apontar no histórico a saída real dos testes.
3. Repita a mesma tarefa com um hook `Stop` rodando seu typecheck (veja o [tópico 05](05-skills-subagentes-e-hooks.md)). Resultado esperado: se você pedir uma mudança que quebra um tipo, o Claude recebe os erros do compilador e continua até o `tsc` passar.
4. Compare tempo e número de correções com e sem plano, e anote em que tipo de tarefa o plano valeu a pena.

## Vídeos para estudar

- **"The Explore → Plan → Code → Commit workflow in Claude Code"**, canal Claude (oficial), em inglês. Do canal da Anthropic, sobre o ciclo que esta página descreve. Para ver o ciclo aplicado por quem faz o produto. https://www.youtube.com/watch?v=xJQuF02NAK8
- **"Rethinking Claude Code Best Practices — Lydia Hallie, Anthropic"**, canal AI Engineer, em inglês. Palestra sobre boas práticas, apresentada por uma pessoa da Anthropic. Para quem já usa e quer revisar hábitos. https://www.youtube.com/watch?v=vlfCjWuv4es
- **"A Própria Anthropic Explica Como Usar o Claude Code"**, canal Augusto Galego, em português. Pelo título, apresenta recomendações de uso da própria Anthropic. Opção em português para o tema. https://www.youtube.com/watch?v=iMso7WbhUr0

## Conecta com

- [Visão geral](00-visao-geral.md)
- [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md)
- [DESIGN.md e specs](02-design-md.md): a spec que alimenta o passo de explorar e a revisão.
- [Estrutura do projeto](03-estrutura-do-projeto.md)
- [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md)
- [Janela de contexto](../01-fundamentos/05-janela-de-contexto.md): por que contexto enxuto importa.
- [Escolha de modelo](../05-custo-e-latencia/01-escolha-de-modelo.md): critérios para trocar de modelo.
- [Permissões de tools](../06-seguranca/02-permissoes-de-tools.md)

## Fontes

O roadmap original não traz links para este tópico. As fontes abaixo foram lidas em 28/11/2026.

1. Anthropic. "Best practices for Claude Code" (sucessora do post "Claude Code: Best practices for agentic coding"). https://code.claude.com/docs/en/best-practices
2. Anthropic. "Common workflows". https://code.claude.com/docs/en/common-workflows
3. Anthropic. "Permission modes" (plan mode, modos de permissão, modo inicial). https://code.claude.com/docs/en/permission-modes
4. Anthropic. "Automate actions with hooks". https://code.claude.com/docs/en/hooks-guide
5. Simon Willison. "First run the tests" (Agentic Engineering Patterns). https://simonwillison.net/guides/agentic-engineering-patterns/first-run-the-tests/ (prática da comunidade)
6. Armin Ronacher. "Agentic Coding Recommendations". https://lucumr.pocoo.org/2025/6/12/agentic-coding/ (prática da comunidade)
