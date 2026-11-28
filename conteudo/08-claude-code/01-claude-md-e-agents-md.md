---
titulo: CLAUDE.md e AGENTS.md
etapa: 08 · Claude Code
ordem: 1
resumo: O arquivo de instruções que o agente lê no início de toda sessão, onde ele fica, o que escrever nele e como conviver com o padrão AGENTS.md.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

O `CLAUDE.md` é o bilhete que você deixa para o agente ler no começo de toda sessão, com o que ele não consegue descobrir sozinho olhando o código. O `AGENTS.md` é a mesma ideia num formato aberto, que várias ferramentas entendem.

## Por que isso importa

Imagine um professor substituto que chega todo dia sem saber nada da turma. Se houver uma folha na mesa dizendo "a prova é na sexta, a Ana precisa de lugar na frente", o dia corre bem. Sem a folha, ele pergunta tudo de novo.

O Claude Code funciona assim: cada sessão começa com a "memória" vazia, e o `CLAUDE.md` é carregado no início de toda sessão [1]. A documentação sugere um critério prático para adicionar algo: o Claude errou a mesma coisa pela segunda vez, ou você digitou a mesma correção na sessão passada [1].

## Como funciona

### Onde o arquivo pode ficar

Os arquivos são lidos em camadas e somados (um não apaga o outro) [1]:

| Escopo | Caminho | Para quê |
|---|---|---|
| Usuário | `~/.claude/CLAUDE.md` | Suas preferências em todos os projetos |
| Projeto | `./CLAUDE.md` ou `./.claude/CLAUDE.md` | Regras do time, versionadas no git |
| Local | `./CLAUDE.local.md` | Preferências suas neste projeto; vai no `.gitignore` |
| Pastas | `CLAUDE.md` dentro de subpastas | Regras daquela parte do código; carregam quando o Claude mexe em arquivos ali |
| Organização | Caminhos do sistema (ex.: `/Library/Application Support/ClaudeCode/CLAUDE.md` no macOS) | Políticas da empresa, definidas pela TI |

Se você rodar o Claude em `foo/bar/`, ele lê `foo/bar/CLAUDE.md` e também os de pastas acima [1].

### O que colocar e o que não colocar

Regra de ouro da documentação: coloque só o que o Claude **não consegue descobrir lendo o código** [2].

**Coloque:**
- Comandos exatos para testar, checar tipos e rodar um arquivo de teste.
- Lugares onde o código engana (ex.: uma pasta antiga que ainda está em uso, mas não deve ser copiada).
- Decisões que não estão no repositório (como o time trata erros, como é o deploy).
- Qualquer coisa que você já precisou corrigir duas vezes.

**Não coloque:**
- Descrição da arquitetura e da árvore de arquivos: o Claude lê o repositório sozinho [2].
- Procedimentos longos de várias etapas ou regras de uma área só: vão para uma skill ou uma regra por caminho [1] (tópico 05).
- Regras que não admitem exceção. O `CLAUDE.md` é **contexto, não trava**; para bloquear algo de verdade, use hooks ou regras de permissão [1][2].
- Segredos (senhas, chaves de API). O arquivo vai para o git.

### Tamanho

A documentação recomenda **menos de 200 linhas** por arquivo: mais que isso gasta contexto e reduz a obediência [1]. Escreva instruções verificáveis: "use indentação de 2 espaços" em vez de "formate bem" [1]. Gritar com IMPORTANTE em maiúsculas tende a piorar; modelos atuais seguem uma frase simples [2].

### /init e imports com @

O comando `/init` analisa seu código e gera um `CLAUDE.md` inicial; se já existir, sugere melhorias sem sobrescrever [1]. Depois, o trabalho é principalmente **cortar linhas** [2].

Dentro do arquivo, `@caminho/do/arquivo` importa outro arquivo para o contexto. Caminhos relativos contam a partir do arquivo que importa, e imports podem encadear até quatro níveis [1]. Atenção: o import organiza, mas **não economiza contexto**, porque o arquivo importado é carregado junto [1]. Para citar um caminho sem importar, use crases: `` `@README` `` [1].

Comentários HTML em bloco (`<!-- ... -->`) são removidos antes de chegar ao Claude: servem para notas aos humanos sem gastar contexto [1].

Para conferir o que foi carregado, rode `/context all` [1]. Para achar instruções velhas ou contraditórias, `/doctor prompt-audit` [1].

### AGENTS.md: o padrão aberto

O [AGENTS.md](https://agents.md) é descrito como um "README para agentes": Markdown simples com visão do projeto, comandos de build e teste, estilo de código e cuidados de segurança. É usado por ferramentas como Codex, Cursor, Gemini CLI, GitHub Copilot, Zed e outras, e hoje é mantido pela Agentic AI Foundation, da Linux Foundation [3]. Em monorepos, vale o `AGENTS.md` mais próximo do arquivo editado [3].

**Como conviver com o CLAUDE.md** (conforme a documentação do Claude Code, versão 2.1.277 ou superior) [1]:

- Só `AGENTS.md`, sem `CLAUDE.md`: o Claude lê o `AGENTS.md`.
- Os dois existem: o Claude lê só o `CLAUDE.md`.
- `CLAUDE.md` que importa o `AGENTS.md`: lê o `CLAUDE.md` com o `AGENTS.md` incluído.

Quem usa várias ferramentas costuma deixar o `AGENTS.md` como fonte única e fazer o `CLAUDE.md` importá-lo. Um `CLAUDE.local.md` conta como `CLAUDE.md` e pode impedir a leitura do `AGENTS.md` [1].

## Na prática

Modelo de `CLAUDE.md` curto para o projeto "lista de tarefas". Copie, ajuste e corte o que não servir.

```markdown
@AGENTS.md
<!-- Acima: importa as regras comuns a todas as ferramentas.
     Este comentário não chega ao Claude. -->

## Claude Code
- Use o plan mode antes de mexer em `src/billing/`.

# Comandos
- Instalar: pnpm install
- Rodar um arquivo de teste: pnpm vitest run caminho/arquivo.test.ts
- Checar tipos: pnpm tsc --noEmit

# Convenções
- Erros: use os helpers de src/lib/errors.ts, nunca `throw "texto"`.
- Visual: siga o @DESIGN.md (cores e fontes).

# Cuidados
- src/legado/ ainda está em uso, mas não copie seus padrões.
- Testes de integração precisam de DATABASE_URL (veja .env.example).
```

O exemplo segue o formato curto sugerido na documentação [2] e o import `@AGENTS.md` mostrado em [1]. Alternativa sem conteúdo específico do Claude: `ln -s AGENTS.md CLAUDE.md`. Mas há ressalvas: no Windows o link pode quebrar, e o Claude edita o arquivo alvo, não o link [1].

## Decisões e trade-offs

- **Um arquivo ou vários?** Comece com um. Quando crescer, divida em `.claude/rules/*.md`, que podem ser limitados a certos arquivos com `paths:` no cabeçalho [1].
- **Preferências pessoais** vão em `CLAUDE.local.md` (no `.gitignore`) ou em `~/.claude/CLAUDE.md` [1].
- **Só usa Claude Code?** `CLAUDE.md` basta. **Usa várias ferramentas?** `AGENTS.md` mais um `CLAUDE.md` que o importa.
- Opinião da comunidade: tratar o arquivo como um "diário de erros", adicionando uma linha cada vez que o agente falha. Funciona, desde que você também apague linhas obsoletas.

## Erros comuns

- Arquivo gigante gerado pelo `/init` e nunca podado.
- Instruções vagas ("escreva código limpo") em vez de verificáveis.
- Duas regras que se contradizem entre o arquivo global e o do projeto: o Claude pode seguir qualquer uma [1].
- Descrever o que o código já mostra.
- Colocar segredos no arquivo.

## Como estudar

1. Rode `/init` num projeto seu e leia o resultado.
2. Corte metade das linhas, mantendo só o que o Claude não descobriria sozinho.
3. Abra uma sessão nova, rode `/context all` e confirme que o arquivo foi carregado.

## Conecta com

- [Visão geral](00-visao-geral.md)
- [DESIGN.md e specs](02-design-md.md)
- [Estrutura do projeto](03-estrutura-do-projeto.md)
- [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md)

## Fontes

1. How Claude remembers your project — Anthropic. https://code.claude.com/docs/en/memory
2. Best practices for Claude Code — Anthropic (sucessora do post "Claude Code: Best practices for agentic coding"). https://code.claude.com/docs/en/best-practices
3. AGENTS.md — site oficial do padrão aberto. https://agents.md
