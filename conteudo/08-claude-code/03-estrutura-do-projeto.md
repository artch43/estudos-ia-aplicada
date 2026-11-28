---
titulo: Estrutura do projeto
etapa: 08 · Claude Code
ordem: 3
resumo: Onde colocar cada pasta e documento (docs, specs, .claude, regras) para que humanos e agente achem tudo.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

Organizar o projeto é decidir um lugar para cada coisa: regras, specs, planos e configuração do agente, de modo que o Claude Code encontre o que precisa sem você explicar.

## Por que isso importa

Pense numa cozinha. Se facas, panelas e temperos têm lugar fixo, qualquer pessoa cozinha, até quem acabou de chegar. O agente é esse recém-chegado todos os dias.

Há uma razão prática: o Claude lê o `CLAUDE.md` e a pasta `.claude/` por convenção, então esses nomes precisam estar certos [1][2]. O resto (como nomear `docs/`) é escolha sua.

## Como funciona

### O que é oficial e o que é convenção

**Oficial (nomes que o Claude Code reconhece)** [2]:

| Caminho | Função | No git? |
|---|---|---|
| `CLAUDE.md` | Instruções do projeto | Sim |
| `CLAUDE.local.md` | Suas preferências neste projeto | Não (`.gitignore`) |
| `.claude/settings.json` | Permissões, hooks, variáveis | Sim |
| `.claude/settings.local.json` | Seus ajustes pessoais | Não |
| `.claude/rules/*.md` | Instruções por tema | Sim |
| `.claude/skills/<nome>/SKILL.md` | Habilidades reutilizáveis | Sim |
| `.claude/commands/*.md` | Comandos salvos (mesmo mecanismo das skills) | Sim |
| `.claude/agents/*.md` | Subagentes | Sim |
| `.mcp.json` | Servidores MCP do time (na raiz) | Sim |

**Convenção da comunidade (não oficial):** `docs/`, `docs/specs/`, `docs/plans/`, `README.md`, `DESIGN.md`. O Claude lê qualquer arquivo; esses nomes só ajudam as pessoas e ficam mais claros quando citados no `CLAUDE.md`.

### Árvore de exemplo

```text
lista-tarefas/
├── CLAUDE.md              # regras curtas do projeto (< 200 linhas)
├── CLAUDE.local.md        # só seu, fora do git
├── AGENTS.md              # opcional: regras comuns a várias ferramentas
├── DESIGN.md              # guia visual
├── README.md              # para humanos: o que é e como rodar
├── .mcp.json              # servidores MCP do time (opcional)
├── .gitignore
├── .claude/
│   ├── settings.json      # permissões e hooks do time
│   ├── settings.local.json  # seus ajustes (fora do git)
│   ├── rules/
│   │   └── testing.md     # regras só sobre testes
│   ├── skills/
│   │   └── novo-componente/SKILL.md
│   └── agents/
│       └── revisor.md
├── docs/
│   ├── specs/             # o que construir, uma por funcionalidade
│   │   └── lista-tarefas.md
│   ├── plans/             # planos de implementação aprovados
│   └── decisoes/          # por que escolhemos X (opcional)
├── src/
└── tests/
```

### Quem lê o quê

- **README.md**: para pessoas novas. Visão do projeto e como rodar. O `CLAUDE.md` pode importá-lo com `@README` [1].
- **CLAUDE.md**: o que o agente deve saber em toda sessão [1].
- **docs/specs/**: o "o que" de cada funcionalidade. O Claude só lê quando você pede ou quando o `CLAUDE.md` indica.
- **docs/plans/**: o "como" de uma tarefa grande. Útil para retomar o trabalho em outra sessão. Opinião minha: salve o plano aprovado aqui, porque o contexto da conversa não dura para sempre.
- **.claude/rules/**: quando o `CLAUDE.md` passa de 200 linhas, quebre por tema. Regras com `paths:` no cabeçalho só carregam quando o Claude mexe em arquivos que combinam [1].

### Configuração local fora do git

O `.claude/settings.local.json` é o seu arquivo pessoal. Quando o Claude Code o cria, ele o exclui do git automaticamente (via o arquivo global de exclusões do git). Se você criar o arquivo à mão, adicione-o ao `.gitignore` você mesmo [3]. O mesmo vale para o `CLAUDE.local.md` [1].

## Na prática

Passo a passo para montar a estrutura mínima do projeto de tarefas:

```bash
# cria as pastas de documentos e de configuração do agente
mkdir -p docs/specs docs/plans .claude/rules

# arquivos que ficam só na sua máquina
printf "CLAUDE.local.md\n.claude/settings.local.json\n.env\n" >> .gitignore
```

E um `.claude/settings.json` simples, que libera comandos seguros e bloqueia a leitura de segredos (exemplo adaptado da documentação [3]):

```json
{
  "permissions": {
    "allow": ["Bash(pnpm test *)", "Bash(pnpm tsc --noEmit)"],
    "deny": ["Read(./.env)", "Read(./.env.*)"]
  }
}
```

Os `allow` liberam esses comandos sem perguntar; os `deny` impedem a leitura de arquivos `.env`. Note que arquivos `.json` de configuração não aceitam comentários.

## Decisões e trade-offs

- **Comece pequeno.** Só `CLAUDE.md` e `docs/specs/` já dão 80% do ganho. Crie `.claude/skills` e `agents` quando uma tarefa se repetir.
- **Monorepo:** `CLAUDE.md` por pasta funciona, pois os de subpastas carregam sob demanda [1]. A documentação oficial tem uma página sobre monorepos e repositórios grandes.
- **Compartilhar com o time:** o que está em `.claude/` (menos o `*.local*`) deve ir para o git, para todos terem o mesmo ambiente [2].
- **Documentos de planejamento viram lixo** se ninguém os apaga. Arquive ou delete specs e planos de funcionalidades já entregues.

## Erros comuns

- Colocar o `settings.local.json` no git (pode vazar permissões pessoais).
- Guardar chaves de API em qualquer arquivo versionado. Use `.env` fora do git.
- Espalhar documentos sem índice: o agente não sabe que existem. Cite os principais no `CLAUDE.md`.
- Criar skills e subagentes antes de ter dor real.
- Esquecer que `settings.json` é JSON estrito: sem comentários e sem vírgula sobrando [3].

## Como estudar

1. Abra um projeto seu e desenhe a árvore atual.
2. Crie `docs/specs/` e mova para lá um documento de requisitos.
3. Rode `/context all` e veja quais arquivos de memória o Claude carregou [1].

## Conecta com

- [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md)
- [DESIGN.md e specs](02-design-md.md)
- [Fluxo de trabalho](04-fluxo-de-trabalho.md)
- [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md)

## Fontes

1. How Claude remembers your project — Anthropic. https://code.claude.com/docs/en/memory
2. Explore the .claude directory — Anthropic. https://code.claude.com/docs/en/claude-directory
3. Settings files and precedence — Anthropic. https://code.claude.com/docs/en/settings
