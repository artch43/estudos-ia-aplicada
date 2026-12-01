---
titulo: Estrutura do projeto
etapa: 08 · Claude Code
ordem: 3
resumo: Onde colocar cada pasta e arquivo (CLAUDE.md, .claude/, docs/, specs) para que você, o time e o agente achem tudo, e o que é regra oficial e o que é só convenção.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/08-claude-code/estrutura-do-projeto.mp4
---

## Em um parágrafo

Organizar o projeto para o Claude Code é <mark>dar um lugar fixo a cada coisa (instruções, configuração, specs, planos)</mark>, usando os nomes que o programa reconhece quando existe uma regra, e nomes combinados pelo time no resto.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa da estrutura do projeto: CLAUDE.md carrega no início; regras com paths e skills carregam quando necessárias; specs só quando citadas; settings.json impõe permissões e hooks; /context all mostra o que entrou."><defs><marker id="seta-estrutura-do-projeto" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">CLAUDE.md</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">no início</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-estrutura-do-projeto)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Regras</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">com paths:</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-estrutura-do-projeto)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Skills</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">quando úteis</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-estrutura-do-projeto)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">settings.json</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">impõe</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-estrutura-do-projeto)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">permissões</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">e hooks</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">/context all</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">o que entrou</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="657.6" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">confira, não</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">adivinhe</text></svg></figure>

## Por que isso importa

Pense numa cozinha de restaurante. Se facas, panelas e temperos têm lugar fixo, qualquer cozinheiro novo trabalha desde o primeiro dia, sem perguntar onde está o sal. O Claude Code é esse cozinheiro novo todos os dias: cada sessão começa do zero, sem lembrar da conversa de ontem. <mark>Só o que está escrito em arquivos atravessa de uma sessão para outra</mark>. [1]

Há duas razões para cuidar da estrutura:

1. **Nomes que o Claude Code procura sozinho.** Ele lê `CLAUDE.md`, a pasta `.claude/` e o arquivo `.mcp.json` por convenção do próprio programa. Se você errar o nome (`claude.md` em vez de `CLAUDE.md`, ou `.claude/skill/` no singular), <mark>o arquivo é ignorado e ninguém avisa</mark>. [2]
2. **Pessoas.** Um repositório com specs, planos e decisões em lugares previsíveis é mais fácil de entender para quem chega, e o que ajuda uma pessoa nova também ajuda o agente.

Duas ideias vão aparecer o tempo todo: o que fica no git (compartilhado com o time) e o que fica só na sua máquina (pessoal). Misturar as duas é o erro mais comum desta etapa.

## Como funciona

### Passo 1: separar "oficial" de "convenção"

Muita gente acha que existe uma estrutura de pastas "do Claude Code" para tudo. Não existe. Existem **nomes oficiais**, que o programa reconhece, e **convenções da comunidade**, que são só combinados. Vale saber qual é qual, porque os primeiros você não pode renomear.

**Oficial (documentação da Anthropic)**:

| Caminho | O que é | No git? |
|---|---|---|
| `CLAUDE.md` (ou `.claude/CLAUDE.md`) | Instruções do projeto, carregadas no começo de toda sessão | Sim |
| `CLAUDE.local.md` | Suas preferências neste projeto; você cria à mão e põe no `.gitignore` | Não |
| `AGENTS.md` | Instruções para agentes de código em geral; o Claude Code o lê quando não há `CLAUDE.md` (detalhes no tópico 01) | Sim |
| `.claude/settings.json` | Permissões, hooks, variáveis de ambiente, modelo padrão | Sim |
| `.claude/settings.local.json` | Seus ajustes pessoais para este projeto | Não |
| `.claude/rules/*.md` | Instruções por tema, opcionalmente só para certos arquivos | Sim |
| `.claude/skills/<nome>/SKILL.md` | Skills: procedimentos reutilizáveis (tópico 05) | Sim |
| `.claude/commands/*.md` | Comandos de arquivo único; mesmo mecanismo das skills | Sim |
| `.claude/agents/*.md` | Subagentes (tópico 05) | Sim |
| `.claude/output-styles/*.md` | Estilos de resposta | Sim |
| `.mcp.json` (na raiz) | Servidores MCP compartilhados com o time | Sim |
| `.worktreeinclude` (na raiz) | Arquivos ignorados pelo git que devem ser copiados para cada worktree novo (explicado no tópico 04) | Sim |

Esta é a lista que a página "Explore the .claude directory" traz, com uma coluna "commit" que marca o que deve ir para o git. [2]

**Convenção (não oficial):** `docs/`, `docs/specs/`, `docs/plans/`, `docs/decisoes/`, `README.md`, `DESIGN.md`. O Claude Code lê qualquer arquivo do projeto; esses nomes só existem para as pessoas se acharem. O `DESIGN.md` e as specs são o assunto do [tópico 02](02-design-md.md). O ganho vem de citá-los no `CLAUDE.md`, para o agente saber que existem.

### Passo 2: a árvore de um projeto real

Esta é a árvore do projeto de exemplo (uma lista de tarefas), usada nos comandos desta página:

```text
lista-tarefas/
├── CLAUDE.md                  # regras curtas, só o que o agente não descobre sozinho
├── CLAUDE.local.md            # só seu, fora do git (você cria à mão)
├── README.md                  # para humanos: o que é e como rodar
├── DESIGN.md                  # convenção: guia visual (tópico 02)
├── .mcp.json                  # servidores MCP do time (opcional)
├── .gitignore
├── .claude/
│   ├── settings.json          # permissões e hooks do time (vai para o git)
│   ├── settings.local.json    # seus ajustes (fora do git)
│   ├── rules/
│   │   └── testes.md          # regras só sobre testes
│   ├── skills/
│   │   └── resumir-mudancas/SKILL.md
│   ├── agents/
│   │   └── revisor.md
│   └── hooks/
│       └── protect-files.sh   # script chamado por um hook (nome é convenção)
├── docs/
│   ├── specs/                 # convenção: o QUE construir, uma por funcionalidade
│   │   └── lista-tarefas.md
│   ├── plans/                 # convenção: COMO, planos aprovados
│   └── decisoes/              # convenção: por que escolhemos X
├── src/
└── tests/
```

![Árvore do projeto lista-tarefas dividida em duas colunas, com cada arquivo marcado por quando o Claude Code o lê. Quadrado cheio dourado: carrega no início da sessão (CLAUDE.md, CLAUDE.local.md, .mcp.json e .claude/rules/testes.md, rules sem paths). Quadrado vazado dourado: só quando necessário (DESIGN.md, skills, subagentes e docs/specs, plans e decisoes quando citados). Quadrado cinza: nunca lido como instrução (README.md, .gitignore, src/, tests/, settings e o script de hook). Um cadeado marca os arquivos fora do git: CLAUDE.local.md e settings.local.json.](./img/estrutura-arvore.png)

Repare em `.claude/hooks/`: a documentação mostra um script dessa pasta sendo chamado por um hook de exemplo, mas o nome da pasta é escolha sua. O Claude Code só exige que o script exista e seja executável. [4]

### Passo 3: quem lê o quê, e quando

"Carregar" quer dizer entrar no contexto do modelo, aquilo que ele "tem na cabeça" naquela sessão. Cada arquivo entra em um momento diferente, e isso importa porque tudo que entra ocupa espaço e atenção:

- **`CLAUDE.md`:** inteiro, no começo da sessão. O Claude Code lê o do diretório onde você iniciou e os de todas as pastas acima dele. Os `CLAUDE.md` de subpastas só entram quando o Claude lê ou edita um arquivo daquela subpasta.
- **`CLAUDE.local.md`:** carrega junto com o `CLAUDE.md`, na mesma pasta, e vem depois dele.
- **`.claude/rules/*.md`:** regras sem o campo `paths:` carregam no início, como o `CLAUDE.md`. Regras com `paths:` só carregam quando o Claude lê, escreve ou edita um arquivo que combina com o padrão. [1]
- **Skills:** só o nome e a descrição ficam no contexto; o conteúdo entra quando a skill é usada. [5]
- **`docs/specs/` e `docs/plans/`:** não carregam sozinhos. O Claude lê quando você aponta (`@docs/specs/lista-tarefas.md`) ou quando o `CLAUDE.md` indica. Isto é convenção, não regra do programa.
- **`.mcp.json`:** os servidores aprovados conectam no início da sessão. [2]

Um exemplo de regra com `paths:`, tirado da documentação de boas práticas [3]. Este arquivo, `.claude/rules/api.md`, só entra no contexto quando o Claude mexe em TypeScript dentro de `src/api/`:

```markdown
---
paths:
  - "src/api/**/*.ts"
---
- Validate request bodies with the zod schemas in src/api/schemas/, don't hand-roll checks
- Every new endpoint needs an entry in openapi.yaml, CI fails without it
```

`paths` é o único campo de frontmatter que o Claude Code lê em uma regra; outros campos são ignorados sem erro.

### Passo 4: o `CLAUDE.md` aponta para o resto

O `CLAUDE.md` pode importar outros arquivos com `@caminho`: `Veja @README para a visão geral e @package.json para os comandos.` Os arquivos importados são carregados junto com o `CLAUDE.md`. Atenção: <mark>importar organiza, mas não economiza contexto</mark>, porque o arquivo importado entra inteiro do mesmo jeito. Para economizar, use regras com `paths:` ou skills. [1]

E se você já tem um `AGENTS.md`, usado por outras ferramentas? Pela documentação (numa versão recente do Claude Code), o Claude lê o `AGENTS.md` sozinho quando não existe nenhum `CLAUDE.md` no diretório de trabalho nem acima dele. Se existir um `CLAUDE.md`, ele vale e o `AGENTS.md` só entra se o `CLAUDE.md` o importar com `@AGENTS.md`. É a forma de manter uma fonte única para várias ferramentas. O padrão `AGENTS.md` é descrito em agents.md. [1][8]

### Passo 5: o que vai para o git e o que fica local

Regra simples: <mark>**o que o time precisa para trabalhar igual vai para o git; o que é só seu fica local.**</mark>

- Para o git: `CLAUDE.md`, `.claude/settings.json`, `rules/`, `skills/`, `agents/`, `.mcp.json`.
- Só local: `CLAUDE.local.md` e `.claude/settings.local.json`.

A documentação diz que o `settings.local.json` fica fora do git "quando o Claude Code salva uma configuração nele". Se você criar o arquivo à mão, não conte com isso: adicione-o ao `.gitignore` você mesmo. O mesmo vale para o `CLAUDE.local.md`, que a documentação manda pôr no `.gitignore`. [2]

Há também uma ordem de prioridade entre arquivos de configuração: `.claude/settings.local.json` vale mais que `.claude/settings.json`, que vale mais que `~/.claude/settings.json`. Configuração gerenciada pela organização fica acima de tudo isso (detalhes em "Para ir além").

### Passo 6: o equivalente na sua máquina

Existe uma pasta `.claude` também no seu diretório pessoal, `~/.claude/`, com `CLAUDE.md`, `settings.json`, `rules/`, `skills/`, `commands/`, `agents/` e `output-styles/` que valem para todos os projetos da sua máquina. Dentro dela o Claude Code também guarda a memória automática do projeto, as anotações que ele mesmo faz. Não é arquivo seu para versionar.

Por segurança, saiba que as transcrições das sessões ficam em texto puro no `~/.claude/projects/`: se o Claude leu um `.env`, o conteúdo pode estar lá. Por isso a regra de negar a leitura do `.env` abaixo faz diferença. [2]

## Na prática

### Sem código

Abra uma pasta de projeto qualquer no terminal e rode `ls -a`. Veja o que existe e classifique cada item: oficial (`CLAUDE.md`, `.claude/`, `.mcp.json`), convenção (`docs/`, `DESIGN.md`) ou nenhum dos dois. Depois abra o Claude Code nessa pasta e rode `/context all`: a lista "Memory files" mostra quais arquivos de instrução ele realmente carregou. Se um arquivo que você esperava não aparece, o nome ou o lugar está errado.

### Com código

Vamos montar a estrutura mínima e ver os arquivos de configuração em ação.

#### 1. Criar as pastas e proteger os arquivos pessoais

```bash
# pastas de documentos e de configuração do agente (os nomes de docs/ são convenção)
mkdir -p docs/specs docs/plans .claude/rules .claude/skills .claude/agents .claude/hooks

# arquivos que ficam só na sua máquina
printf "CLAUDE.local.md\n.claude/settings.local.json\n.env\n" >> .gitignore
```

#### 2. Um `.claude/settings.json` que o time compartilha

Libera dois comandos seguros, bloqueia a leitura de arquivos `.env` (regras `deny` valem em qualquer modo de permissão) e registra um hook que protege arquivos sensíveis. O hook do `PreToolUse` roda antes de toda edição, o `Stop` roda quando o agente tenta terminar (veja o [tópico 05](05-skills-subagentes-e-hooks.md)):

> ⚠ Precisa do Claude Code instalado. Código conferido com a documentação oficial, mas não executado.

```json
{
  "permissions": {
    "allow": ["Bash(pnpm test *)", "Bash(pnpm tsc --noEmit)"],
    "deny": ["Read(./.env)", "Read(./.env.*)"]
  },
  "hooks": {
    "PreToolUse": [
      { "matcher": "Edit|Write", "hooks": [ { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/protect-files.sh" } ] }
    ],
    "Stop": [
      { "hooks": [ { "type": "command", "command": "pnpm tsc --noEmit 1>&2 || exit 2" } ] }
    ]
  }
}
```

Esses exemplos vêm da documentação de hooks e das boas práticas. JSON de configuração não aceita comentários. [3][4]

#### 3. O script do hook, testado sozinho

O script abaixo é o exemplo oficial de bloqueio de arquivos protegidos. Ele lê da entrada padrão um JSON descrevendo a ferramenta que o Claude quer usar, e sai com código 2 se o caminho for protegido. Salve em `.claude/hooks/protect-files.sh` e torne executável com `chmod +x`. Para testar sem o Claude Code, alimente o script com um JSON parecido com o que ele recebe:

```text
$ echo '{"tool_name":"Edit","tool_input":{"file_path":"/proj/.env"}}' | .claude/hooks/protect-files.sh
Blocked: /proj/.env matches protected pattern '.env'
exit=2

$ echo '{"tool_name":"Edit","tool_input":{"file_path":"/proj/src/app.ts"}}' | .claude/hooks/protect-files.sh
exit=0
```

Exit 2 significa "bloqueie e devolva a mensagem do stderr ao Claude". O script usa `jq`, que precisa estar instalado.

#### 4. Conferir o que o Claude carregou

Dentro de uma sessão, rode `/context all` e olhe a lista "Memory files" para ver os arquivos de instrução que entraram. Se um arquivo que você esperava não aparece, o nome ou o lugar está errado.

## Decisões e trade-offs

- **Comece pequeno.** `CLAUDE.md` curto (a documentação recomenda menos de 200 linhas por arquivo) mais `docs/specs/` já resolvem a maior parte. Crie `rules/`, `skills/` e `agents/` quando uma dor real aparecer. A página "Extend Claude Code" lista gatilhos: o Claude erra a mesma convenção duas vezes, vai para o `CLAUDE.md`; você cola o mesmo procedimento pela terceira vez, vira skill. [1][6]
- **`CLAUDE.md` demais ou regras?** Passou de 200 linhas, ou uma regra só vale para uma pasta: quebre em `.claude/rules/` com `paths:`.
- **Monorepo.** `CLAUDE.md` por pasta funciona, porque os de subpastas carregam sob demanda. Se arquivos de outras equipes atrapalham, a configuração `claudeMdExcludes` permite ignorá-los. A documentação tem uma página própria sobre monorepos e repositórios grandes. [1]
- **Documentos de planejamento viram lixo** se ninguém os apaga. Isto é opinião: <mark>arquive ou apague specs e planos de funcionalidades já entregues</mark>, para o agente não ler instruções velhas.
- <mark>**Segredos nunca em arquivos versionados.**</mark> Para servidores MCP com token, o `.mcp.json` aceita variáveis como `${API_KEY}` em vez do valor. [7]

## Erros comuns

- Nome ou pasta errados (`claude.md`, `.claude/skill/`): o arquivo é ignorado em silêncio.
- Colocar o `settings.local.json` ou o `CLAUDE.local.md` no git.
- Espalhar documentos sem índice: o agente não sabe que existem. Cite os principais no `CLAUDE.md`.
- Esperar que o Claude "se lembre" da estrutura: ele só sabe o que está nos arquivos carregados.

## Resumo para fixar

- Há nomes **oficiais** (`CLAUDE.md`, `.claude/...`, `.mcp.json`) e **convenções** (`docs/specs`, `docs/plans`, `DESIGN.md`). Só os oficiais têm efeito automático.
- O que o time compartilha vai para o git; `CLAUDE.local.md` e `settings.local.json` ficam locais, no `.gitignore`.
- Cada coisa carrega em um momento: `CLAUDE.md` no início, regras com `paths:` e skills só quando necessário, specs só quando citadas.
- `CLAUDE.md` guarda orientação; `settings.json` (permissões e hooks) guarda o que é imposto.
- Confira com `/context all` o que o Claude realmente carregou.

## Para ir além

- **Prioridade entre configurações.** Para valores únicos (como `model`) vence o arquivo de maior prioridade; a maioria das listas (como `permissions.allow`) é somada entre os arquivos [2].
- **Memória automática.** Fica em `~/.claude/projects/<projeto>/memory/MEMORY.md`; as primeiras 200 linhas (até 25 KB) carregam no início da sessão [2].
- **Servidores MCP.** Os servidores aprovados conectam no início da sessão, mas os esquemas das ferramentas ficam adiados e só carregam quando usados [2].
- **Frontmatter de regras.** `paths` é o único campo que o Claude Code lê em uma regra; outros campos são ignorados sem erro [1].
- **Monorepos.** A configuração `claudeMdExcludes` permite ignorar `CLAUDE.md` de outras equipes; a documentação tem uma página própria sobre repositórios grandes [1].

## Como estudar

1. Abra um projeto seu e desenhe a árvore atual no papel, marcando o que é do time e o que é só seu.
2. Crie `docs/specs/` e mova para lá um documento de requisitos; cite-o no `CLAUDE.md` com `@docs/specs/...`.
3. Crie o `.claude/settings.json` do exemplo (ajuste os comandos para o seu projeto) e o script `protect-files.sh`. Teste o script com `echo '{"tool_input":{"file_path":".env"}}' | .claude/hooks/protect-files.sh; echo $?`. Resultado esperado: a mensagem `Blocked` e `2`.
4. Inicie o Claude Code e rode `/context all`. Resultado esperado: o seu `CLAUDE.md` na lista de memory files.

## Vídeos para estudar

- **"The CLAUDE.md file"**, canal Claude (oficial), em inglês. Vídeo do canal da própria Anthropic sobre o arquivo de instruções do projeto. Para ver a fonte oficial falando do tema. https://www.youtube.com/watch?v=O0FGCxkHM-U
- **"Como usar o CLAUDE.md no Claude Code: a memória do seu projeto passo a passo"**, canal RepoShots, em português. Passo a passo sobre o `CLAUDE.md` como memória do projeto. Porta de entrada em português. https://www.youtube.com/watch?v=7o4nHi4SxMo
- **"Crie Agentes e Skills no Claude Code | Passo a passo para iniciantes"**, canal Ruan Braz, em português. Mostra como criar agentes e skills, que ficam em `.claude/agents` e `.claude/skills`. Para ver essas pastas sendo usadas. https://www.youtube.com/watch?v=Yjq60UwYmp0

## Conecta com

- [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md)
- [DESIGN.md e specs](02-design-md.md)
- [Fluxo de trabalho](04-fluxo-de-trabalho.md): como usar essa estrutura numa sessão.
- [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md): o que mora em `.claude/skills`, `agents` e `settings.json`.
- [Permissões de tools](../06-seguranca/02-permissoes-de-tools.md): as regras `allow`/`deny` do `settings.json` sob a ótica de segurança.

## Fontes

O roadmap original não traz links para este tópico; as fontes abaixo são a documentação oficial lida em 28/11/2026, mais uma de referência da comunidade.

1. Anthropic. "How Claude remembers your project" (CLAUDE.md, rules, AGENTS.md, imports). https://code.claude.com/docs/en/memory
2. Anthropic. "Explore the .claude directory". https://code.claude.com/docs/en/claude-directory
3. Anthropic. "Best practices for Claude Code" (sucessora do post "Claude Code: Best practices for agentic coding"). https://code.claude.com/docs/en/best-practices
4. Anthropic. "Automate actions with hooks" (exemplo `protect-files.sh`, configurações). https://code.claude.com/docs/en/hooks-guide
5. Anthropic. "Skills" (carregamento no contexto). https://code.claude.com/docs/en/skills
6. Anthropic. "Extend Claude Code" (quando usar CLAUDE.md, rules, skills, hooks, MCP). https://code.claude.com/docs/en/features-overview
7. Anthropic. "Connect Claude Code to tools via MCP" (escopos, `.mcp.json`, `${VAR}`). https://code.claude.com/docs/en/mcp
8. AGENTS.md. Site do padrão (convenção da comunidade, não é da Anthropic). https://agents.md
