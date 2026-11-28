---
titulo: Fluxo de trabalho com o Claude Code
etapa: 08 · Claude Code
ordem: 4
resumo: O ciclo explorar, planejar, implementar, verificar e commitar, mais como manter o contexto enxuto e escolher modelo e esforço.
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## Em uma frase

Trabalhe em ciclos curtos: entenda, planeje, construa, **confira** e só então guarde (commit). O mais importante é dar ao agente um jeito de conferir o próprio trabalho.

## Por que isso importa

Um pedreiro que levanta a parede sem prumo nem nível só descobre o desvio quando a casa já está torta. O prumo é barato e avisa na hora.

O agente é igual. A documentação oficial resume: o Claude para quando o trabalho "parece pronto"; se ele não tem nada para rodar que diga se está pronto de verdade, "parece pronto" é tudo o que ele tem [1]. Na prática, você vira o conjunto de testes.

## Como funciona

### O ciclo recomendado

1. **Explorar.** Peça para o Claude ler e explicar antes de mexer ("como a autenticação funciona aqui?"). Para pesquisas grandes, delegue a um subagente, para que só o resumo volte à sua conversa [2].
2. **Planejar.** Use o **plan mode**: o Claude lê arquivos e propõe um plano, mas não edita nada até você aprovar. Ative com `Shift+Tab` (até aparecer "plan mode on") ou iniciando com `claude --permission-mode plan` [2]. Isso separa pensar de agir e evita que o agente resolva o problema errado antes de você notar (comentário meu, não citação da documentação).
3. **Implementar.** Com o plano aprovado, deixe o Claude codar. Se estiver fora do rumo, `Esc` interrompe sem perder o que foi feito [1].
4. **Verificar.** Rode testes, build, linter, ou compare uma captura de tela com o mockup [1].
5. **Commitar.** Peça um commit com mensagem descritiva (e um PR, se for o caso) [2].

Para tarefas pequenas e claras (corrigir um typo), pule o plano. A documentação oficial também diz que, em muitos casos, o primeiro prompt simples já funciona [1].

### Dar uma forma de verificação

O que o agente pode rodar e que responde "passou" ou "falhou": um arquivo de teste, o código de saída do build, um linter, um script que compara saídas, uma captura de tela do navegador ao lado do mockup [1]. A linha mais útil do seu `CLAUDE.md` costuma ser o comando que roda essa verificação [1].

Quatro níveis de rigor, do mais solto ao mais firme [1]:

- **No prompt:** "rode os testes de autenticação e continue até passarem".
- **`/goal`:** define uma condição que um modelo separado confere a cada turno.
- **Hook `Stop`:** o Claude Code roda seu script quando o agente tenta terminar e, se o script sair com código 2, o agente volta ao trabalho. É imposto pelo programa, não pedido por texto.
- **Revisão por quem não escreveu:** `/code-review` revisa o diff num subagente que não viu a conversa.

Peça sempre **evidência**: o comando que rodou e a saída dele, não um "tudo passou" solto [1]. Dois praticantes reconhecidos reforçam: Simon Willison abre sessões em projetos existentes com "first run the tests" ("primeiro rode os testes"), o que faz o agente descobrir a suíte de testes e tender a rodá-la de novo depois [4]. Armin Ronacher recomenda deixar comandos críticos num `Makefile` e logs que o agente consiga ler, para ele diagnosticar problemas sozinho [5]. Ambos são opiniões de prática, não regras da Anthropic.

### Contexto enxuto: /clear, /compact e retomada

O **contexto** é tudo que o agente "tem na cabeça" na sessão: conversa, arquivos lidos, saídas de comandos. A cada resposta, a conversa inteira é reenviada, então sessões que misturam tarefas custam mais [1].

- `/clear`: recomeça do zero. Use entre tarefas sem relação. Se você corrigiu a mesma coisa duas vezes e continua errado, limpe e escreva um prompt melhor, em vez de uma terceira correção [1].
- `/compact`: resume a conversa. Dá para dizer o foco: `/compact keep the API changes and the test commands` [1]. O Claude Code também compacta sozinho antes de a janela encher [1].
- `/rewind` (ou `Esc` duas vezes): volta código e/ou conversa a um ponto anterior. Os checkpoints não substituem o git [1].
- `claude --continue` retoma a última sessão; `claude --resume` deixa escolher [2].

### Subagentes: quando usar

Subagentes valem a pena para trabalho em paralelo, para manter saídas longas fora da conversa e para ter um revisor que não viu seu raciocínio. Custam mais tokens e não dão, sozinhos, uma resposta melhor [1]. Detalhes no [tópico 05](05-skills-subagentes-e-hooks.md).

### Modelo e esforço

**Esforço** é o quanto o modelo "pensa" antes de responder. No Claude Code, Opus 5.5, Sonnet 5.5 e Haiku 5.5 (e o Fable 5.2) vêm no nível `medium`, suficiente para trabalho do dia a dia [1]. Ajuste com `/effort`:

- `/effort high` ou `xhigh` para bugs sutis, testes instáveis, mudanças que tocam muitos lugares.
- `/effort low` para idas e vindas rápidas.
- `max` só para problemas difíceis que você deixa rodando sozinho; em tarefas comuns tende a pensar demais [1].

Troque de modelo com `/model`; Sonnet custa menos em trabalho rotineiro e Haiku serve para subagentes simples [1]. Cada modelo tem seu próprio cache, então o primeiro pedido após a troca relê a conversa inteira sem desconto [3].

## Na prática

Sessão típica para a spec `docs/specs/lista-tarefas.md`, como uma sequência de prompts:

```text
# 1. Explorar (sessão nova)
Leia @docs/specs/lista-tarefas.md e @CLAUDE.md e me diga o que falta para começar.

# 2. Planejar (Shift+Tab até "plan mode on")
Proponha um plano de implementação em etapas pequenas, com os testes de cada etapa.

# 3. Implementar (depois de aprovar o plano)
Implemente a etapa 1. Rode "pnpm test" e "pnpm tsc --noEmit" e mostre a saída.

# 4. Verificar
Use um subagente para revisar o diff contra a spec; aponte só falhas de corretude, ignore estilo.

# 5. Commitar
Faça um commit com mensagem descritiva.
```

O pedido de revisão "ignore estilo" vem da documentação: um revisor sempre acha *alguma coisa* e, se você corrige tudo, acaba com abstrações e testes desnecessários [1].

## Decisões e trade-offs

- **Plano sempre?** Não. Use para mudanças em vários arquivos ou território desconhecido; dispense em correções de uma linha.
- **Verificação automática:** quanto mais firme (hook), menos você vigia, mas mais configuração.
- **Sessões paralelas:** com `claude --worktree nome`, cada sessão trabalha numa cópia isolada do repositório, sem colisão [2].

## Erros comuns

- Aceitar "está pronto" sem ver a saída dos testes.
- Uma sessão longa para dez tarefas diferentes.
- Insistir numa terceira correção em vez de `/clear`.
- Subir o esforço ao máximo por reflexo: mais esforço não dá conhecimento que o modelo não tem.
- Commits gigantes. Commite a cada etapa verde.

## Como estudar

1. Escolha uma tarefa pequena e faça o ciclo completo, com plano e evidência.
2. Repita com um hook `Stop` rodando seu typecheck (veja o [tópico 05](05-skills-subagentes-e-hooks.md)).
3. Compare o tempo e o número de correções com e sem plano.

## Conecta com

- [Visão geral](00-visao-geral.md)
- [DESIGN.md e specs](02-design-md.md)
- [Estrutura do projeto](03-estrutura-do-projeto.md)
- [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md)

## Fontes

1. Best practices for Claude Code — Anthropic (sucessora do post "Claude Code: Best practices for agentic coding"). https://code.claude.com/docs/en/best-practices
2. Common workflows — Anthropic. https://code.claude.com/docs/en/common-workflows
3. Settings files and precedence — Anthropic (sobre troca de modelo e cache). https://code.claude.com/docs/en/settings
4. First run the tests — Simon Willison, Agentic Engineering Patterns. https://simonwillison.net/guides/agentic-engineering-patterns/first-run-the-tests/
5. Agentic Coding Recommendations — Armin Ronacher. https://lucumr.pocoo.org/2025/6/12/agentic-coding/
