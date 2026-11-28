---
titulo: Skills, subagentes, comandos, hooks e MCP
etapa: 08 · Claude Code
ordem: 5
resumo: Cinco formas de estender o Claude Code, para que serve cada uma, quando vale a pena e um exemplo simples de cada.
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## Em uma frase

São cinco ferramentas para ensinar coisas novas ao agente ou impor regras: **skills** (receitas), **subagentes** (ajudantes), **comandos** (atalhos), **hooks** (gatilhos automáticos) e **MCP** (conexões com serviços externos).

## Por que isso importa

Imagine uma cozinha. A **skill** é uma ficha de receita que o cozinheiro consulta quando o prato aparece. O **subagente** é um ajudante com tarefa própria, que volta só com o resultado. O **hook** é o alarme do forno: toca sempre, sem depender de alguém lembrar. O **MCP** é a linha telefônica com o fornecedor.

Sem isso, você repete as mesmas instruções em todo prompt, ou torce para o agente lembrar de uma regra do `CLAUDE.md`. Como a própria documentação diz, o `CLAUDE.md` é contexto, não regra imposta; para o que não pode falhar, existem hooks [1].

## Como funciona

| Ferramenta | O que é | Onde mora | Quando vale a pena |
|---|---|---|---|
| Skill | Instruções em Markdown carregadas quando relevantes ou chamadas com `/nome` | `.claude/skills/<nome>/SKILL.md` [2] | Procedimento de várias etapas que se repete |
| Comando | Prompt salvo, chamado com `/nome`; hoje é o mesmo mecanismo das skills [2] | `.claude/commands/*.md` | Atalho simples (ainda funciona; para novos, prefira skill) |
| Subagente | Agente separado, com contexto, ferramentas e modelo próprios [3] | `.claude/agents/*.md` | Revisão, pesquisa ampla, trabalho em paralelo |
| Hook | Comando de shell que roda em pontos do ciclo de vida [4] | `settings.json` | Regra que **não** pode ter exceção |
| MCP | Padrão aberto para conectar ferramentas, bancos e APIs [5] | `.mcp.json` | O agente precisa de dados ou ações fora do repositório |

### Skills e comandos

Uma skill é uma pasta com um `SKILL.md`. O cabeçalho tem `name` (opcional, padrão é o nome da pasta) e `description`, que o Claude usa para decidir quando carregá-la [2]. Você a chama digitando `/nome`; o Claude também pode carregá-la sozinho se o pedido combinar com a descrição [2]. Skills pessoais ficam em `~/.claude/skills/`, as do projeto em `.claude/skills/` [2].

Diferença para o `CLAUDE.md`: a skill só entra no contexto quando necessária, então procedimentos longos devem ir para skills, não para o `CLAUDE.md` [1].

### Subagentes

Um subagente roda na própria janela de contexto e devolve um resumo [3]. Só `name` e `description` são obrigatórios; `tools` limita o que ele pode fazer e `model` escolhe `sonnet`, `opus`, `haiku`, `fable` ou `inherit` [3]. Limitar ferramentas é imposto pelo Claude Code, não apenas pedido por texto [8]. Existem subagentes embutidos, como o Explore (somente leitura, para buscar no código) e o Plan [3]. Custo: tokens extras, e um subagente novo precisa reunir contexto que sua conversa já tinha [8].

### Hooks

Hooks são comandos que o Claude Code executa em momentos como depois de editar um arquivo (`PostToolUse`), quando o agente tenta terminar (`Stop`) ou quando precisa da sua atenção (`Notification`) [4]. Como rodam sempre, dão controle determinístico, ao contrário de uma instrução que o modelo pode esquecer [4]. Um hook que sai com código 2, no evento `Stop`, manda o agente continuar trabalhando [8].

### MCP

O **Model Context Protocol** é um padrão aberto que deixa o agente usar serviços externos (issues do GitHub, banco de dados, navegador) em vez de você colar dados no chat [5]. Há escopos: `local` (padrão, só você neste projeto), `project` (arquivo `.mcp.json`, compartilhado no git) e `user` (todos os seus projetos) [5]. Por segurança, o Claude Code pede aprovação antes de usar servidores de um `.mcp.json` [5].

Opinião da comunidade: Armin Ronacher recomenda evitar MCP quando um script ou comando de `Makefile` resolve [6]. Faz sentido: cada servidor MCP é mais uma peça para manter.

## Na prática

Um exemplo simples de cada. Todos são adaptados dos exemplos oficiais.

**1. Skill** em `.claude/skills/resumir-mudancas/SKILL.md`: resume o que mudou. A linha com `!` roda o comando antes de o Claude ler [2].

```markdown
---
description: Resume as mudanças não commitadas e aponta riscos. Use quando o usuário perguntar o que mudou ou pedir mensagem de commit.
---

## Mudanças atuais
!`git diff HEAD`

## Instruções
Resuma as mudanças acima em 2 ou 3 tópicos e liste riscos. Se o diff estiver vazio, diga que não há mudanças.
```

Uso: `/resumir-mudancas`.

**2. Comando** em `.claude/commands/revisar.md`: o nome do arquivo vira `/revisar` [2].

```markdown
Revise o diff atual procurando bugs e falta de testes. Responda em português, em tópicos curtos.
```

**3. Subagente** em `.claude/agents/revisor.md`: um revisor que só lê, nunca edita [2].

```markdown
---
name: revisor
description: Revisa os arquivos alterados contra a spec. Use depois de implementar uma funcionalidade, antes do PR.
tools: Read, Grep, Glob
---
Você revisa código que não escreveu. Compare os arquivos alterados com a spec recebida,
confira se cada requisito foi implementado e se os casos de borda têm teste,
e relate só as falhas que afetam a corretude. Ignore estilo.
```

Uso: "peça ao revisor para comparar a implementação com @docs/specs/lista-tarefas.md".

**4. Hook** em `.claude/settings.json`: roda o Prettier depois de toda edição de arquivo [4]. Precisa de `jq` e Node instalados.

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "f=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown \"$f\""
          }
        ]
      }
    ]
  }
}
```

**5. MCP**: conecta o GitHub (troque o token pelo seu, nunca o commite). Depois rode `/mcp` para confirmar [5].

```bash
claude mcp add --transport http github https://api.githubcopilot.com/mcp/ \
  --header "Authorization: Bearer SEU_TOKEN"
```

## Decisões e trade-offs

- **Regra que não pode falhar?** Hook ou regra de permissão. **Orientação geral?** `CLAUDE.md`. **Procedimento longo e ocasional?** Skill [1].
- **Subagente ou conversa principal?** Subagente quando a saída é longa e você só quer o resumo, ou quando quer um revisor que não viu seu raciocínio [8]. Para tarefas curtas, é mais lento e caro.
- **Modelo do subagente:** `haiku` para trabalhos simples, como listar arquivos que importam um módulo [8].
- **Segurança do MCP:** servidores externos acessam seus dados; instale só os que confia.

## Erros comuns

- Colocar um procedimento de 50 linhas no `CLAUDE.md` em vez de numa skill.
- Esperar que um hook ou subagente "dê uma resposta melhor": delegar a mesma tarefa não melhora a resposta [8].
- Descrição vaga na skill ou no subagente: o Claude usa a `description` para decidir quando acionar.
- Hook que quebra: `settings.json` precisa ser JSON válido; um erro faz o Claude Code ignorar o arquivo e avisar [7].
- Gravar tokens em `.mcp.json`. O arquivo aceita variáveis como `${API_KEY}` justamente para evitar isso [5].

## Como estudar

1. Comece pelo hook de Prettier (4). É o mais fácil de ver funcionando: peça uma mudança com aspas simples e veja virarem duplas.
2. Crie o subagente `revisor` e use-o numa mudança real.
3. Só depois crie uma skill, quando perceber que repetiu o mesmo prompt três vezes.

## Conecta com

- [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md)
- [Estrutura do projeto](03-estrutura-do-projeto.md)
- [Fluxo de trabalho](04-fluxo-de-trabalho.md)

## Fontes

1. How Claude remembers your project — Anthropic. https://code.claude.com/docs/en/memory
2. Skills — Anthropic. https://code.claude.com/docs/en/skills
3. Subagents — Anthropic. https://code.claude.com/docs/en/sub-agents
4. Automate actions with hooks — Anthropic. https://code.claude.com/docs/en/hooks-guide
5. Connect Claude Code to tools via MCP — Anthropic. https://code.claude.com/docs/en/mcp
6. Agentic Coding Recommendations — Armin Ronacher. https://lucumr.pocoo.org/2025/6/12/agentic-coding/
7. Settings files and precedence — Anthropic. https://code.claude.com/docs/en/settings
8. Best practices for Claude Code — Anthropic (sucessora do post "Claude Code: Best practices for agentic coding"). https://code.claude.com/docs/en/best-practices
