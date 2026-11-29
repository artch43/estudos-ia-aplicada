---
titulo: Skills, subagentes, comandos, hooks e MCP
etapa: 08 · Claude Code
ordem: 5
resumo: Cinco formas de estender o Claude Code, para que serve cada uma, quando cada uma carrega no contexto, como escolher entre elas e um exemplo simples e testado de cada.
tempo_leitura: 16 min
atualizado_em: 2026-11-28
---

## Em uma frase

São cinco ferramentas para ensinar coisas novas ao agente ou impor regras a ele: **skills** (receitas), **subagentes** (ajudantes com contexto próprio), **comandos** (atalhos), **hooks** (gatilhos automáticos) e **MCP** (conexões com serviços externos).

## Por que isso importa

Imagine uma cozinha. A **skill** é uma ficha de receita que o cozinheiro consulta quando o prato aparece. O **subagente** é um ajudante com tarefa própria, que volta só com o prato pronto. O **hook** é o alarme do forno: toca sempre, sem depender de alguém lembrar. O **MCP** é a linha telefônica com o fornecedor.

Sem isso, você repete as mesmas instruções em todo prompt, ou torce para o agente lembrar uma regra do `CLAUDE.md`. A documentação separa dois tipos de instrução [1]:

- **Não determinística:** você escreve e o modelo decide o que fazer com ela (seu prompt, o `CLAUDE.md`, uma skill). Ele costuma seguir, mas não há garantia.
- **Determinística:** você configura e o Claude Code (o programa, não o modelo) executa sempre: um hook, uma regra `deny`, uma configuração gerenciada.

A regra de bolso da documentação: se você fica reforçando uma linha do `CLAUDE.md` e o Claude continua errando, essa linha provavelmente pertence a um hook. O inverso também vale: hooks para o que é só preferência devem ser apagados [1].

## Como funciona

### O mapa das cinco ferramentas

| Ferramenta | O que é | Onde mora | Quando carrega no contexto |
|---|---|---|---|
| Skill | Instruções em Markdown que o Claude usa quando relevantes ou que você chama com `/nome` | `.claude/skills/<nome>/SKILL.md` | Só nome e descrição ficam no contexto; o conteúdo entra quando a skill é usada |
| Comando | Prompt salvo em um arquivo, chamado com `/nome`; mesmo mecanismo das skills | `.claude/commands/*.md` | Como as skills |
| Subagente | Agente separado, com janela de contexto, ferramentas e (opcionalmente) modelo próprios | `.claude/agents/*.md` | Contexto isolado do seu; só o resumo volta |
| Hook | Script (ou requisição HTTP, chamada MCP, prompt, subagente) disparado em um evento do ciclo de vida | `settings.json` | Zero, a menos que o hook devolva texto |
| MCP | Padrão aberto para conectar ferramentas, bancos e APIs externas | `.mcp.json` (do time) ou `~/.claude.json` (seu) | Nomes das ferramentas no início; esquemas completos só quando usados |

Tudo isso vem da página "Extend Claude Code" e das páginas específicas de cada recurso [2][3][4][5][6].

![Linha do tempo de uma sessão com o exemplo "marcar tarefa como concluída". O prompt do usuário entra e carrega sempre. À direita, uma conexão MCP github busca a issue; carrega sob demanda, só com os nomes das ferramentas no início. A skill /resumir-mudancas carrega sob demanda: só nome e descrição ficam no contexto até ser usada. O subagente "revisor" abre uma janela separada (carrega isolado) e devolve só um resumo de 3 linhas. Os hooks carregam zero: o PostToolUse roda o Prettier depois de cada edição e o Stop roda pnpm tsc e barra o fim se houver erro.](./img/cinco-ferramentas-no-ciclo.png)

### Skills e comandos

Uma **skill** é uma pasta com um arquivo `SKILL.md`: um cabeçalho de configuração (frontmatter, entre `---`) seguido das instruções em Markdown [3]. Todos os campos do cabeçalho são opcionais, mas `description` é recomendado: é o texto que o Claude lê para decidir quando usar a skill. Os campos mais úteis [3]:

| Campo | Para que serve |
|---|---|
| `name` | Nome do comando `/nome`; por padrão, o nome da pasta |
| `description` | O que a skill faz e quando usar. Junto com `when_to_use`, é cortada em 1.536 caracteres na listagem: ponha o caso de uso principal primeiro |
| `disable-model-invocation: true` | O Claude não pode acionar a skill sozinho; só você, com `/nome` |
| `user-invocable: false` | Some do menu `/`; só o Claude aciona |
| `allowed-tools` | Ferramentas liberadas sem perguntar enquanto a skill roda |
| `context: fork` | Roda a skill dentro de um subagente isolado |

Os nomes de campo precisam ser exatos: campos desconhecidos são ignorados sem aviso [3].

**Como você ou o Claude a chama.** Por padrão os dois podem. Digitar `/nome` no começo da mensagem roda a skill diretamente; mencionar `/nome` no meio da frase só dá permissão ao Claude para rodá-la [3]. Argumentos entram pelo texto `$ARGUMENTS` (ou `$0`, `$1`, ou nomes declarados em `arguments`) [3].

**Contexto dinâmico.** Uma linha com ``!`comando` `` roda o comando antes de o Claude ler a skill, e a saída substitui a linha [3]. Cuidado: se o comando falhar (código de saída diferente de zero), a invocação inteira é abortada; termine comandos que podem falhar com `|| true` [3].

**Quanto custa em contexto.** Listagem (nome e descrição) a cada turno; o texto completo, quando invocada, entra na conversa como uma mensagem e permanece nos turnos seguintes. Por isso escreva instruções permanentes, não passos de uma vez só [3].

**Onde mora.** Pessoais em `~/.claude/skills/`, do projeto em `.claude/skills/`. Arquivos de apoio ficam na mesma pasta e são citados no `SKILL.md`, que a documentação recomenda manter abaixo de 500 linhas [3].

**Skill ou `CLAUDE.md`?** A skill só entra no contexto quando necessária. A documentação recomenda pôr procedimentos longos e conhecimento de time em skills, e deixar no `CLAUDE.md` só o que vale em toda sessão. Para uma skill com efeito colateral (publicar uma versão), use `disable-model-invocation: true` e ela só roda quando você digitar `/release` [1][2].

**Comandos.** Um arquivo `.claude/commands/deploy.md` roda como `/deploy`. Na documentação atual, comando e skill são o mesmo mecanismo, e para criar algo novo ela recomenda uma skill, que pode levar documentos, modelos e scripts junto do prompt [7]. Comandos antigos continuam funcionando.

### Subagentes

Um **subagente** é um assistente com a própria janela de contexto, prompt de sistema e acesso a ferramentas; o resultado volta à sua conversa como um resumo, o que mantém saídas longas (buscas, logs, leituras de arquivo) fora do seu contexto [4].

O Claude Code traz subagentes embutidos que ele usa sozinho: **Explore** (somente leitura, para busca e análise de código), **Plan** (pesquisa durante o plan mode), **general-purpose** (tarefas que exploram e agem) e outros [4].

Para criar o seu, escreva um arquivo Markdown em `.claude/agents/` (do projeto) ou `~/.claude/agents/` (seus, em todos os projetos): o corpo é o prompt de sistema. Só `name` e `description` são obrigatórios. Campos que importam [4]:

- `tools`: lista de ferramentas permitidas (se omitida, herda todas). Para restringir de verdade, por exemplo `Read, Grep, Glob`, um revisor que não consegue editar. Essa limitação é imposta pelo Claude Code, não apenas pedida por texto [1].
- `disallowedTools`: lista de ferramentas negadas.
- `model`: `sonnet`, `opus`, `haiku`, `fable`, um ID completo de modelo ou `inherit`. Sem o campo, usa o modelo da conversa principal.
- `skills`: skills cujo conteúdo é injetado no contexto do subagente ao iniciar.
- `permissionMode`, `maxTurns`, `isolation`, `memory`, `hooks`, entre outros.

**Como invocar** [4]: o Claude pode delegar sozinho, combinando a tarefa com a `description` (escrever "use proactively" na descrição incentiva isso); você pode pedir pelo nome ("use o subagente revisor..."); pode mencioná-lo com `@`; ou pode rodar a sessão inteira como ele, com `claude --agent nome`.

**Quando vale, e quando não.** Valem para trabalho independente em paralelo, para manter saída longa fora da conversa e para ter um revisor que não viu o seu raciocínio [1]. O custo é tokens: cada subagente faz os próprios pedidos e conta para o mesmo uso, e um subagente novo precisa reunir contexto que a sua conversa já tinha, então pode ser mais lento. Por padrão é o mesmo modelo (ou menor) na mesma tarefa: dá paralelismo ou um olhar novo, não uma resposta mais inteligente [1]. Simon Willison, um autor reconhecido da comunidade, descreve o subagente como "uma cópia nova de si mesmo, com uma janela de contexto nova", e o usa para poupar o contexto do agente principal (prática da comunidade) [9].

### Hooks

**Hooks** são comandos que o Claude Code executa em momentos fixos do ciclo de vida. Como rodam sempre, dão controle **determinístico**, diferente de uma instrução que o modelo pode esquecer [5]. Os eventos mais usados [5]:

| Evento | Quando dispara |
|---|---|
| `PreToolUse` | Antes de uma ferramenta rodar; pode bloquear |
| `PostToolUse` | Depois de uma ferramenta terminar com sucesso |
| `Stop` | Quando o Claude termina de responder |
| `Notification` | Quando o Claude Code envia uma notificação (precisa de você) |
| `SessionStart` | Quando uma sessão começa ou retoma |
| `UserPromptSubmit` | Quando você envia um prompt, antes de o Claude processar |

A lista completa tem dezenas de eventos [5].

**Estrutura.** No `settings.json`, dentro de `hooks`, cada evento é uma lista de grupos; cada grupo tem um `matcher` (filtro, por exemplo `Edit|Write` para os nomes das ferramentas) e uma lista de `hooks` com `type` e o que executar. O tipo mais comum é `"command"` (comando de shell); existem também `http`, `mcp_tool`, `prompt` (um modelo decide numa rodada) e `agent` (verificação em várias rodadas, experimental) [5]. Hooks `prompt` e `agent` pedem a *outro modelo* para decidir, então **não são determinísticos**; para imposição de verdade, use `command`, `http` ou `mcp_tool` [1].

**Como o hook "conversa" com o Claude Code** [5]:

1. O Claude Code envia pela entrada padrão (stdin) um JSON com os dados do evento. No `PostToolUse` de uma edição, o caminho do arquivo está em `.tool_input.file_path`, e por isso os exemplos usam `jq` para lê-lo.
2. O script faz seu trabalho e responde pelo **código de saída**:
   - **0:** tudo certo; o stdout de alguns eventos vira contexto para o Claude.
   - **2:** bloqueie, e o que foi escrito no stderr volta ao Claude como motivo, para ele se ajustar (o efeito exato depende do evento).
   - **Outro valor:** na maioria dos eventos, a ação segue em frente.
3. Para controle mais fino, o hook sai com 0 e imprime um JSON no stdout. Escolha uma abordagem por hook: código 2 ou JSON.

Quando vários hooks casam com o mesmo evento, todos rodam em paralelo até o fim; para decisões de permissão em `PreToolUse`, vale a resposta mais restritiva (`deny`, `defer`, `ask`, `allow`, nessa ordem) [5].

**Onde configurar.** `~/.claude/settings.json` (todos os seus projetos), `.claude/settings.json` (o projeto, vai ao git), `.claude/settings.local.json` (só você). O comando `/hooks` abre um navegador dos hooks ativos, bom para conferir [5].

**Cuidado com o `Stop`.** Um hook `Stop` que sai com 2 manda o Claude continuar. Se ele bloquear oito vezes seguidas sem nenhuma chamada de ferramenta no meio, o Claude Code passa por cima e encerra o turno. Seu script deve ler o campo `stop_hook_active` do JSON e sair cedo se for `true`, para evitar laço [5].

**Hook ou permissão?** Para "nunca ler o `.env`", a regra `deny` vale em qualquer modo, mas casa com chamadas de ferramenta, não com a intenção: um script que abre o arquivo escapa dela, e só o sandbox cobre isso [1].

### MCP

O **Model Context Protocol** (MCP) é um padrão aberto que deixa o agente usar serviços externos (issues do GitHub, banco de dados, navegador) sem você colar dados no chat [6]. Se o sistema tem uma CLI (como `gh` para o GitHub), a documentação diz que costuma ser o caminho mais fácil; MCP serve para sistemas sem CLI [1]. Um servidor MCP existe em três escopos [6]:

| Escopo | Carrega em | Compartilhado com o time? | Guardado em |
|---|---|---|---|
| `local` (padrão) | só este projeto | Não | `~/.claude.json` |
| `project` | só este projeto | Sim, pelo git | `.mcp.json` na raiz |
| `user` | todos os seus projetos | Não | `~/.claude.json` |

Por segurança, o Claude Code pede sua aprovação antes de usar servidores de um `.mcp.json` [6]. Os esquemas completos das ferramentas ficam adiados (a busca de ferramentas está ligada por padrão), então servidores parados custam pouco contexto, mas ainda é bom desligar os que você não usa pelo `/mcp` [1][2]. Sobre MCP como conceito (protocolo, servidores, clientes), veja o [tópico de MCP da etapa de agentes](../03-agentes/04-mcp.md).

Um contraponto da comunidade: Armin Ronacher conta que prefere ferramentas comuns, scripts e `Makefile`, e só usa MCP quando a alternativa é pouco confiável [8]. É opinião de prática, não regra.

### Como escolher

Regra prática: o que tem de acontecer sempre vira hook (ou regra `deny`); convenção de toda sessão vai para `CLAUDE.md` ou `rules`; procedimento ocasional vira skill; saída longa ou revisão independente vai para subagente; dados em outro sistema pedem CLI ou MCP.

A página oficial "Extend Claude Code" propõe gatilhos: o Claude erra a mesma convenção duas vezes, vira `CLAUDE.md`; você cola o mesmo procedimento pela terceira vez, vira skill; algo precisa acontecer toda vez, vira hook [2]. Elas se combinam: um subagente pode carregar skills (`skills:`), uma skill pode rodar isolada (`context: fork`), uma skill ensina como usar bem um servidor MCP, e um hook `PostToolUse` pode rodar o linter e mandar os erros ao Claude [2].

## Na prática

Um exemplo de cada, montados num projeto de teste em diretório temporário. O que consegui rodar sem o Claude Code, eu rodei e mostro a saída; o que depende de uma sessão do Claude Code, eu não executei e digo isso.

### 1. Skill

`.claude/skills/resumir-mudancas/SKILL.md` resume o que mudou. A linha com `!` roda o comando antes de o Claude ler [3].

```markdown
---
description: Resume as mudanças não commitadas e aponta riscos. Use quando o usuário perguntar o que mudou ou pedir mensagem de commit.
---

## Mudanças atuais

!`git diff HEAD`

## Instruções

Resuma as mudanças acima em 2 ou 3 tópicos e liste riscos. Se o diff estiver vazio, diga que não há mudanças.
```

Uso: `/resumir-mudancas`. Para conferir o que a linha `!` injetaria, rodei `git diff HEAD` num repositório de teste depois de adicionar uma linha ao README:

```text
diff --git a/README.md b/README.md
index e69de29..5e3c31e 100644
--- a/README.md
+++ b/README.md
@@ -0,0 +1 @@
+- [ ] nova tarefa
```

Esse é o texto que o Claude veria no lugar da linha `!`. A skill em si não foi executada pelo Claude Code.

### 2. Comando

`.claude/commands/revisar.md`: o nome do arquivo vira `/revisar` [7]. Sem frontmatter, o arquivo inteiro é o prompt.

```markdown
Revise o diff atual procurando bugs e falta de testes. Responda em português, em tópicos curtos.
```

### 3. Subagente

`.claude/agents/revisor.md`: um revisor que só lê, nunca edita. Adaptado do exemplo da documentação [1][4]. Checei o frontmatter (campos `name`, `description`, `tools`, `model`) com um script de leitura simples; o subagente não foi invocado.

```markdown
---
name: revisor
description: Revisa os arquivos alterados contra a spec. Use depois de implementar uma funcionalidade, antes do PR.
tools: Read, Grep, Glob
model: haiku
---
Você revisa código que não escreveu. Compare os arquivos alterados com a spec recebida,
confira se cada requisito foi implementado e se os casos de borda têm teste,
e relate só as falhas que afetam a corretude. Ignore estilo.
```

Uso: "peça ao revisor para comparar a implementação com @docs/specs/lista-tarefas.md". O `model: haiku` é uma escolha de custo: a documentação sugere Haiku para trabalhos simples, mas revisão contra uma spec pode pedir um modelo maior; teste.

### 4. Hook

`.claude/settings.json`: roda o Prettier depois de toda edição de arquivo [5]. Precisa de `jq` e Node. O comando que o hook executa lê o JSON do stdin; para provar a parte do `jq`, alimentei o comando com um JSON de exemplo e troquei o Prettier por um `echo`:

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

```text
$ echo '{"tool_input":{"file_path":"/proj/src/a.js"}}' | sh -c 'f=$(jq -r ".tool_input.file_path") && echo "npx prettier --write --ignore-unknown \"$f\""'
npx prettier --write --ignore-unknown "/proj/src/a.js"
```

O comando extrai o caminho do arquivo e o passaria ao Prettier. Para ver o hook funcionando de verdade: peça ao Claude uma linha com aspas simples em um arquivo `.js` e abra o arquivo; com as configurações padrão do Prettier, elas viram aspas duplas [5]. (Eu não rodei esse teste dentro do Claude Code.)

Um hook que **bloqueia** (exemplo oficial [5]), testado por mim como script isolado:

```text
$ echo '{"tool_name":"Edit","tool_input":{"file_path":"/proj/.env"}}' | .claude/hooks/protect-files.sh
Blocked: /proj/.env matches protected pattern '.env'
exit=2
```

### 5. MCP

Conecta o GitHub; troque o token pelo seu e nunca o comite. Depois rode `/mcp` para conferir o status [6]. Sintaxe conferida na documentação; não executei, porque exige conta e token.

```bash
claude mcp add --transport http github https://api.githubcopilot.com/mcp/ \
  --header "Authorization: Bearer SEU_TOKEN"
```

Para o time, o `.mcp.json` aceita variáveis como `${API_KEY}` no lugar do valor do segredo (formas `${VAR}` e `${VAR:-padrão}`); se a variável não existir e não houver padrão, a configuração carrega com o texto literal e `claude mcp list` avisa [6].

## Decisões e trade-offs

- **Subagente ou conversa principal?** Subagente quando a saída é longa e você só quer o resumo, ou para um revisor que não viu seu raciocínio. Para tarefas curtas é mais lento e caro [1].
- **Modelo do subagente:** `haiku` para trabalhos simples; modelos maiores para julgamento [1].
- **Quantidade de hooks:** mantenha pequeno o conjunto imposto; cada hook ou regra vai disparar uma vez quando não devia, e alguém precisa mantê-lo [1].
- **Segurança:** servidores MCP externos acessam seus dados; instale só os que confia. Uma skill de projeto pode liberar ferramentas por `allowed-tools` mesmo em pasta não confiável, então revise skills de repositórios alheios [3].
- **Plugins:** quando a mesma combinação serve a vários repositórios, ela pode ser empacotada como plugin [2].

## Erros comuns

- Colocar um procedimento de 50 linhas no `CLAUDE.md` em vez de numa skill.
- Esperar que subagente ou hook "dê uma resposta melhor": delegar a mesma tarefa não melhora a resposta [1].
- Descrição vaga ou muito parecida entre skills e subagentes: o Claude usa a `description` para decidir; descrições confusas fazem acionar a errada ou nenhuma [2].
- Nome de campo errado no frontmatter (`disallowed-tools` em vez de `disallowedTools` num subagente): é ignorado sem aviso. Campos de skill são com hífen; os de subagente são em camelCase [3][4].
- Hook `Stop` que sempre sai com 2, sem checar `stop_hook_active`.
- `settings.json` com JSON inválido (comentário ou vírgula sobrando): o Claude Code mostra um "Settings Error" no início da sessão [10].
- Gravar tokens no `.mcp.json`; use `${API_KEY}`.

## Resumo para fixar

- Skill = receita sob demanda; subagente = ajudante com contexto isolado; comando = atalho (mesmo mecanismo das skills); hook = gatilho que o programa executa sempre; MCP = conexão com serviço externo.
- `CLAUDE.md` e skills são instruções que o modelo pode ignorar; hooks e regras `deny` são impostos pelo Claude Code.
- Skills carregam só nome e descrição até serem usadas; hooks custam zero de contexto; subagentes ficam em contexto isolado.
- Um hook conversa por stdin (JSON), código de saída (2 = bloquear, com a mensagem no stderr) e, opcionalmente, JSON no stdout.
- Subagente não responde melhor por ser subagente: vale por paralelismo, isolamento e revisão independente, ao custo de tokens.
- Crie cada uma só quando a dor se repetir: erro duas vezes, `CLAUDE.md`; mesmo procedimento três vezes, skill.

## Como estudar

1. Comece pelo hook de Prettier (exemplo 4): é o mais fácil de ver funcionando. Peça uma mudança com aspas simples e veja virarem duplas. Abra `/hooks` para vê-lo listado.
2. Crie o hook de bloqueio `protect-files.sh` e teste com `echo ... | script; echo $?`. Resultado esperado: a mensagem `Blocked` e `2` para `.env`, e `0` para outros arquivos.
3. Crie o subagente `revisor` e use-o numa mudança real; confira que ele não consegue editar arquivos.
4. Só depois crie uma skill, quando perceber que repetiu o mesmo prompt três vezes. Teste a descrição: pergunte algo que deveria acioná-la e veja se ela é carregada.
5. Leia a página "Extend Claude Code" [2] e escreva, para um projeto seu, uma linha dizendo qual das cinco ferramentas resolveria cada dor que você já teve.

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026. Não confirmei as durações; as descrições se baseiam só no título e no canal.

- **"Hooks in Claude Code"**, canal Claude (oficial), em inglês. Do canal da Anthropic, sobre hooks. Para ver a fonte oficial apresentando o recurso. https://www.youtube.com/watch?v=IkaPHiMDazM
- **"Como usar Hooks no Claude Code (Guia Prático e Completo)"**, canal Rafael Quintanilha – QuantBrasil, em português. Guia prático de hooks. Boa opção em português para quem quer fazer junto. https://www.youtube.com/watch?v=4GYuS9SeB0g
- **"Como usar subagents do JEITO CERTO no Claude Code"**, canal Matheus Battisti - Hora de Codar, em português. Sobre uso de subagentes. Para entender quando e como delegar. https://www.youtube.com/watch?v=WfRwjSh6LzU
- **"What are skills?"**, canal Claude (oficial), em inglês. Do canal da Anthropic, apresenta o conceito de skills. Para começar pela definição oficial. https://www.youtube.com/watch?v=bjdBVZa66oU

## Conecta com

- [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md)
- [Estrutura do projeto](03-estrutura-do-projeto.md): onde ficam `.claude/skills`, `agents` e `settings.json`.
- [Fluxo de trabalho](04-fluxo-de-trabalho.md): onde entram o hook `Stop` e o revisor.
- [MCP](../03-agentes/04-mcp.md): o protocolo em si, como construir um servidor.
- [Multi-agente](../03-agentes/03-multi-agente.md): a ideia geral por trás dos subagentes.
- [Permissões de tools](../06-seguranca/02-permissoes-de-tools.md)

## Fontes

O roadmap original não traz links para este tópico. Fontes lidas em 28/11/2026:

1. Anthropic. "Best practices for Claude Code" (sucessora do post "Claude Code: Best practices for agentic coding"). https://code.claude.com/docs/en/best-practices
2. Anthropic. "Extend Claude Code" (quando usar CLAUDE.md, skills, subagentes, hooks, MCP). https://code.claude.com/docs/en/features-overview
3. Anthropic. "Skills" (frontmatter, invocação, carregamento no contexto). https://code.claude.com/docs/en/skills
4. Anthropic. "Subagents" (campos, locais, invocação, aninhamento). https://code.claude.com/docs/en/sub-agents
5. Anthropic. "Automate actions with hooks". https://code.claude.com/docs/en/hooks-guide
6. Anthropic. "Connect Claude Code to tools via MCP". https://code.claude.com/docs/en/mcp
7. Anthropic. "Explore the .claude directory" (comandos, agentes, campos de frontmatter por arquivo). https://code.claude.com/docs/en/claude-directory
8. Armin Ronacher. "Agentic Coding Recommendations". https://lucumr.pocoo.org/2025/6/12/agentic-coding/ (prática da comunidade)
9. Simon Willison. "Subagents" (Agentic Engineering Patterns). https://simonwillison.net/guides/agentic-engineering-patterns/subagents/ (prática da comunidade)
10. Anthropic. "Settings files and precedence". https://code.claude.com/docs/en/settings
