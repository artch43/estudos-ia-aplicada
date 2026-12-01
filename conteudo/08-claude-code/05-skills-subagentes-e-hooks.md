---
titulo: Skills, subagentes, comandos, hooks e MCP
etapa: 08 · Claude Code
ordem: 5
resumo: Cinco formas de estender o Claude Code, para que serve cada uma, quando cada uma carrega no contexto, como escolher entre elas e um exemplo simples de cada.
tempo_leitura: 16 min
atualizado_em: 2026-11-29
video: videos/08-claude-code/skills-subagentes-e-hooks.mp4
---

## Em um parágrafo

São cinco ferramentas para <mark>ensinar coisas novas ao agente ou impor regras a ele</mark>: **skills** (receitas), **subagentes** (ajudantes com contexto próprio), **comandos** (atalhos), **hooks** (gatilhos automáticos) e **MCP** (conexões com serviços externos).

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa das extensões do Claude Code: o CLAUDE.md e as skills são instruções que o modelo pode ignorar; o subagente trabalha em contexto isolado; hooks e regras deny são impostos pelo programa; o MCP conecta serviços externos."><defs><marker id="seta-skills-subagentes-e-hooks" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">CLAUDE.md</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">sempre lido</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-skills-subagentes-e-hooks)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Skill</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">receita</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-skills-subagentes-e-hooks)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">instruções: o modelo</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">pode ignorar</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Subagente</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">contexto isolado</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-skills-subagentes-e-hooks)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Hook</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">imposto</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-skills-subagentes-e-hooks)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">roda sempre,</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">zero contexto</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">MCP</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">serviço externo</text></svg></figure>

## Por que isso importa

Imagine uma cozinha. A **skill** é uma ficha de receita que o cozinheiro consulta quando o prato aparece. O **subagente** é um ajudante com tarefa própria, que volta só com o prato pronto. O **hook** é o alarme do forno: toca sempre, sem depender de alguém lembrar. O **MCP** é a linha telefônica com o fornecedor.

Sem isso, você repete as mesmas instruções em todo prompt, ou torce para o agente lembrar uma regra do `CLAUDE.md`. A documentação separa dois tipos de instrução:

- **Não determinística:** você escreve e o modelo decide o que fazer com ela (seu prompt, o `CLAUDE.md`, uma skill). Ele costuma seguir, mas não há garantia.
- **Determinística:** você configura e <mark>o Claude Code (o programa, não o modelo) executa sempre</mark>: um hook, uma regra `deny`, uma configuração gerenciada.

A regra de bolso da documentação: se você fica reforçando uma linha do `CLAUDE.md` e o Claude continua errando, <mark>essa linha provavelmente pertence a um hook</mark>. O inverso também vale: hooks para o que é só preferência devem ser apagados. [1]

## Como funciona

### O mapa das cinco ferramentas

| Ferramenta | O que é | Onde mora | Quando carrega no contexto |
|---|---|---|---|
| Skill | Instruções em Markdown que o Claude usa quando relevantes ou que você chama com `/nome` | `.claude/skills/<nome>/SKILL.md` | Só nome e descrição ficam no contexto; o conteúdo entra quando a skill é usada |
| Comando | Prompt salvo em um arquivo, chamado com `/nome`; mesmo mecanismo das skills | `.claude/commands/*.md` | Como as skills |
| Subagente | Agente separado, com janela de contexto, ferramentas e (opcionalmente) modelo próprios | `.claude/agents/*.md` | Contexto isolado do seu; só o resumo volta |
| Hook | Script (ou requisição HTTP, chamada MCP, prompt, subagente) disparado em um evento do ciclo de vida | `settings.json` | Zero, a menos que o hook devolva texto |
| MCP | Padrão aberto para conectar ferramentas, bancos e APIs externas | `.mcp.json` (do time) ou `~/.claude.json` (seu) | Nomes das ferramentas no início; esquemas completos só quando usados |

Tudo isso vem da página "Extend Claude Code" e das páginas específicas de cada recurso. [2][3][4][5][6]

![Linha do tempo de uma sessão com o exemplo "marcar tarefa como concluída". O prompt do usuário entra e carrega sempre. À direita, uma conexão MCP github busca a issue; carrega sob demanda, só com os nomes das ferramentas no início. A skill /resumir-mudancas carrega sob demanda: só nome e descrição ficam no contexto até ser usada. O subagente "revisor" abre uma janela separada (carrega isolado) e devolve só um resumo de 3 linhas. Os hooks carregam zero: o PostToolUse roda o Prettier depois de cada edição e o Stop roda pnpm tsc e barra o fim se houver erro.](./img/cinco-ferramentas-no-ciclo.png)

### Skills e comandos

Uma **skill** é uma pasta com um arquivo `SKILL.md`: um cabeçalho de configuração (frontmatter, entre `---`) seguido das instruções em Markdown. O campo `description` é o texto que o Claude lê para decidir quando usar a skill. Outros campos controlam, por exemplo, se só você pode acioná-la (`disable-model-invocation: true`). Os nomes de campo precisam ser exatos: campos desconhecidos são ignorados sem aviso. A lista de campos está em "Para ir além".

**Como você ou o Claude a chama.** Por padrão os dois podem. Digitar `/nome` no começo da mensagem roda a skill diretamente; mencionar `/nome` no meio da frase só dá permissão ao Claude para rodá-la.

**Contexto dinâmico.** Uma linha com ``!`comando` `` roda o comando antes de o Claude ler a skill, e a saída substitui a linha.

**Quanto custa em contexto.** Listagem (nome e descrição) a cada turno; o texto completo, quando invocada, entra na conversa como uma mensagem e permanece nos turnos seguintes. Por isso escreva instruções permanentes, não passos de uma vez só.

**Onde mora.** Pessoais em `~/.claude/skills/`, do projeto em `.claude/skills/`. Arquivos de apoio ficam na mesma pasta e são citados no `SKILL.md`.

**Skill ou `CLAUDE.md`?** A skill só entra no contexto quando necessária. A documentação recomenda pôr procedimentos longos e conhecimento de time em skills, e deixar no `CLAUDE.md` só o que vale em toda sessão. Para uma skill com efeito colateral (publicar uma versão), use `disable-model-invocation: true` e ela só roda quando você digitar `/release`. [1][2]

**Comandos.** Um arquivo `.claude/commands/deploy.md` roda como `/deploy`. Na documentação atual, comando e skill são o mesmo mecanismo, e para criar algo novo ela recomenda uma skill, que pode levar documentos, modelos e scripts junto do prompt. Comandos antigos continuam funcionando. [7]

### Subagentes

Um **subagente** é um assistente com a própria janela de contexto, prompt de sistema e acesso a ferramentas; <mark>o resultado volta à sua conversa como um resumo</mark>, o que mantém saídas longas (buscas, logs, leituras de arquivo) fora do seu contexto. [4]

O Claude Code traz subagentes embutidos que ele usa sozinho, como o **Explore** (somente leitura, para busca e análise de código).

Para criar o seu, escreva um arquivo Markdown em `.claude/agents/` (do projeto) ou `~/.claude/agents/` (seus, em todos os projetos): o corpo é o prompt de sistema. Só `name` e `description` são obrigatórios. Campos que importam:

- `tools`: lista de ferramentas permitidas (se omitida, herda todas). Para restringir de verdade, por exemplo `Read, Grep, Glob`, um revisor que não consegue editar. Essa limitação é imposta pelo Claude Code, não apenas pedida por texto. [1]
- `model`: qual modelo o subagente usa (por exemplo `haiku`). Sem o campo, usa o modelo da conversa principal.
- Há outros campos opcionais (veja "Para ir além").

**Como invocar.** O Claude pode delegar sozinho, combinando a tarefa com a `description` do subagente; você também pode pedir pelo nome ("use o subagente revisor...").

**Quando vale, e quando não.** Valem para trabalho independente em paralelo, para manter saída longa fora da conversa e para ter um revisor que não viu o seu raciocínio. O custo é tokens: cada subagente faz os próprios pedidos e conta para o mesmo uso, e um subagente novo precisa reunir contexto que a sua conversa já tinha, então pode ser mais lento. Por padrão é o mesmo modelo (ou menor) na mesma tarefa: dá paralelismo ou um olhar novo, não uma resposta mais inteligente. Simon Willison, um autor reconhecido da comunidade, descreve o subagente como "uma cópia nova de si mesmo, com uma janela de contexto nova", e o usa para poupar o contexto do agente principal (prática da comunidade). [1][9]

### Hooks

**Hooks** são comandos que o Claude Code executa em momentos fixos do ciclo de vida. Como rodam sempre, dão controle **determinístico**, diferente de uma instrução que o modelo pode esquecer. Os eventos mais usados: [5]

| Evento | Quando dispara |
|---|---|
| `PreToolUse` | Antes de uma ferramenta rodar; pode bloquear |
| `PostToolUse` | Depois de uma ferramenta terminar com sucesso |
| `Stop` | Quando o Claude termina de responder |
| `Notification` | Quando o Claude Code envia uma notificação (precisa de você) |
| `SessionStart` | Quando uma sessão começa ou retoma |
| `UserPromptSubmit` | Quando você envia um prompt, antes de o Claude processar |

A lista completa tem dezenas de eventos.

**Estrutura.** No `settings.json`, dentro de `hooks`, cada evento é uma lista de grupos; cada grupo tem um `matcher` (filtro, por exemplo `Edit|Write` para os nomes das ferramentas) e uma lista de `hooks` com `type` e o que executar. O tipo mais comum é `"command"` (comando de shell). Hooks que pedem a *outro modelo* para decidir **não são determinísticos**; para imposição de verdade, use hooks de comando. [1][5]

**Como o hook "conversa" com o Claude Code** [5]:

1. O Claude Code envia pela entrada padrão (stdin) um JSON com os dados do evento. No `PostToolUse` de uma edição, o caminho do arquivo está em `.tool_input.file_path`, e por isso os exemplos usam `jq` para lê-lo.
2. O script faz seu trabalho e responde pelo **código de saída**:
   - **0:** tudo certo; o stdout de alguns eventos vira contexto para o Claude.
   - **2:** bloqueie, e o que foi escrito no stderr volta ao Claude como motivo, para ele se ajustar (o efeito exato depende do evento).
   - **Outro valor:** na maioria dos eventos, a ação segue em frente.
3. Para controle mais fino, o hook sai com 0 e imprime um JSON no stdout. Escolha uma abordagem por hook: código 2 ou JSON.

**Onde configurar.** `~/.claude/settings.json` (todos os seus projetos), `.claude/settings.json` (o projeto, vai ao git), `.claude/settings.local.json` (só você). O comando `/hooks` abre um navegador dos hooks ativos, bom para conferir. [5]

**Cuidado com o `Stop`.** Um hook `Stop` que sai com 2 manda o Claude continuar. Seu script deve ler o campo `stop_hook_active` do JSON e sair cedo se for `true`, para evitar laço. [5]

**Hook ou permissão?** Para "nunca ler o `.env`", a regra `deny` vale em qualquer modo, mas casa com chamadas de ferramenta, não com a intenção: um script que abre o arquivo escapa dela, e só o sandbox cobre isso. [1]

### MCP

O **Model Context Protocol** (MCP) é um padrão aberto que deixa o agente usar serviços externos (issues do GitHub, banco de dados, navegador) sem você colar dados no chat. Se o sistema tem uma CLI (como `gh` para o GitHub), a documentação diz que costuma ser o caminho mais fácil; MCP serve para sistemas sem CLI. Um servidor MCP pode valer só para você neste projeto, para todos os seus projetos ou para o time inteiro, via `.mcp.json` (os escopos estão em "Para ir além"). [1][6]

Por segurança, o Claude Code pede sua aprovação antes de usar servidores de um `.mcp.json`. Os esquemas completos das ferramentas ficam adiados, então servidores parados custam pouco contexto, mas ainda é bom desligar os que você não usa pelo `/mcp`. Sobre MCP como conceito (protocolo, servidores, clientes), veja o [tópico de MCP da etapa de agentes](../03-agentes/04-mcp.md). [1][6]

Um contraponto da comunidade: Armin Ronacher conta que prefere ferramentas comuns, scripts e `Makefile`, e só usa MCP quando a alternativa é pouco confiável. É opinião de prática, não regra. [8]

### Como escolher

Regra prática: <mark>o que tem de acontecer sempre vira hook (ou regra `deny`)</mark>; convenção de toda sessão vai para `CLAUDE.md` ou `rules`; procedimento ocasional vira skill; saída longa ou revisão independente vai para subagente; dados em outro sistema pedem CLI ou MCP.

A página oficial "Extend Claude Code" propõe gatilhos: o Claude erra a mesma convenção duas vezes, vira `CLAUDE.md`; você cola o mesmo procedimento pela terceira vez, vira skill; algo precisa acontecer toda vez, vira hook. Elas se combinam: um subagente pode carregar skills (`skills:`), uma skill pode rodar isolada (`context: fork`), uma skill ensina como usar bem um servidor MCP, e um hook `PostToolUse` pode rodar o linter e mandar os erros ao Claude. [2]

## Na prática

### Sem código

No Claude Code, digite `/` e veja a lista de comandos e skills disponíveis. Rode `/hooks` para ver os hooks ativos e `/mcp` para o status dos servidores MCP. Depois peça: "use um subagente para ler a pasta `src` e me dizer o que ela faz". <mark>Observe que a conversa principal recebe só o resumo</mark>, sem a leitura de cada arquivo.

### Com código

Um exemplo de cada. As saídas mostradas vêm de comandos que rodam sem o Claude Code; o que depende de uma sessão do Claude Code vem com aviso.

#### 1. Skill

`.claude/skills/resumir-mudancas/SKILL.md` resume o que mudou. A linha com `!` roda o comando antes de o Claude ler.

> ⚠ Precisa do Claude Code. Código conferido com a documentação oficial, mas não executado.

```markdown
---
description: Resume as mudanças não commitadas e aponta riscos. Use quando o usuário perguntar o que mudou ou pedir mensagem de commit.
---

## Mudanças atuais

!`git diff HEAD`

## Instruções

Resuma as mudanças acima em 2 ou 3 tópicos e liste riscos. Se o diff estiver vazio, diga que não há mudanças.
```

Uso: `/resumir-mudancas`. Para ver o que a linha `!` injetaria, esta é a saída de `git diff HEAD` num repositório de teste depois de adicionar uma linha ao README:

```text
diff --git a/README.md b/README.md
index e69de29..5e3c31e 100644
--- a/README.md
+++ b/README.md
@@ -0,0 +1 @@
+- [ ] nova tarefa
```

Esse é o texto que o Claude veria no lugar da linha `!`.

#### 2. Comando

`.claude/commands/revisar.md`: o nome do arquivo vira `/revisar` [7]. Sem frontmatter, o arquivo inteiro é o prompt.

```markdown
Revise o diff atual procurando bugs e falta de testes. Responda em português, em tópicos curtos.
```

#### 3. Subagente

`.claude/agents/revisor.md`: um revisor que só lê, nunca edita. Adaptado do exemplo da documentação.

> ⚠ Precisa do Claude Code. Código conferido com a documentação oficial, mas não executado.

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

#### 4. Hook

`.claude/settings.json`: roda o Prettier depois de toda edição de arquivo. Precisa de `jq` e Node. O comando que o hook executa lê o JSON do stdin; para ver a parte do `jq`, alimente o comando com um JSON de exemplo e troque o Prettier por um `echo`.

> ⚠ Precisa do Claude Code, de `jq` e de Node. Código conferido com a documentação oficial, mas não executado.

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

O comando extrai o caminho do arquivo e o passaria ao Prettier. Para ver o hook funcionando de verdade: peça ao Claude uma linha com aspas simples em um arquivo `.js` e abra o arquivo; com as configurações padrão do Prettier, elas viram aspas duplas.

Um hook que **bloqueia** (exemplo oficial), com o script rodado isolado:

```text
$ echo '{"tool_name":"Edit","tool_input":{"file_path":"/proj/.env"}}' | .claude/hooks/protect-files.sh
Blocked: /proj/.env matches protected pattern '.env'
exit=2
```

#### 5. MCP

Conecta o GitHub; troque o token pelo seu e nunca o comite. Depois rode `/mcp` para conferir o status [6].

> ⚠ Precisa de conta no GitHub e token. Comando conferido com a documentação oficial, mas não executado.

```bash
claude mcp add --transport http github https://api.githubcopilot.com/mcp/ \
  --header "Authorization: Bearer SEU_TOKEN"
```

Para o time, o `.mcp.json` aceita variáveis como `${API_KEY}` no lugar do valor do segredo. [6]

## Decisões e trade-offs

- **Subagente ou conversa principal?** Subagente quando a saída é longa e você só quer o resumo, ou para um revisor que não viu seu raciocínio. Para tarefas curtas é mais lento e caro. [1]
- **Modelo do subagente:** `haiku` para trabalhos simples; modelos maiores para julgamento.
- **Quantidade de hooks:** <mark>mantenha pequeno o conjunto imposto</mark>; cada hook ou regra vai disparar uma vez quando não devia, e alguém precisa mantê-lo.
- **Segurança:** <mark>servidores MCP externos acessam seus dados; instale só os que confia</mark>. Uma skill de projeto pode liberar ferramentas por `allowed-tools` mesmo em pasta não confiável, então revise skills de repositórios alheios. [3]
- **Plugins:** quando a mesma combinação serve a vários repositórios, ela pode ser empacotada como plugin.

## Erros comuns

- Descrição vaga ou muito parecida entre skills e subagentes: o Claude usa a `description` para decidir; descrições confusas fazem acionar a errada ou nenhuma.
- Nome de campo errado no frontmatter (`disallowed-tools` em vez de `disallowedTools` num subagente): é ignorado sem aviso. Campos de skill são com hífen; os de subagente são em camelCase.
- `settings.json` com JSON inválido (comentário ou vírgula sobrando): o Claude Code mostra um "Settings Error" no início da sessão. [10]

## Resumo para fixar

- Skill = receita sob demanda; subagente = ajudante com contexto isolado; comando = atalho (mesmo mecanismo das skills); hook = gatilho que o programa executa sempre; MCP = conexão com serviço externo.
- `CLAUDE.md` e skills são instruções que o modelo pode ignorar; hooks e regras `deny` são impostos pelo Claude Code.
- Skills carregam só nome e descrição até serem usadas; hooks custam zero de contexto; subagentes ficam em contexto isolado.
- Um hook conversa por stdin (JSON), código de saída (2 = bloquear, com a mensagem no stderr) e, opcionalmente, JSON no stdout.
- Subagente não responde melhor por ser subagente: vale por paralelismo, isolamento e revisão independente, ao custo de tokens.
- Crie cada uma só quando a dor se repetir: erro duas vezes, `CLAUDE.md`; mesmo procedimento três vezes, skill.

## Para ir além

- **Campos de uma skill.** `name` (nome do `/nome`; por padrão, o da pasta), `description` (o que faz e quando usar; junto com `when_to_use` é cortada em 1.536 caracteres na listagem), `disable-model-invocation: true` (só você aciona), `user-invocable: false` (só o Claude aciona), `allowed-tools` (ferramentas liberadas enquanto a skill roda) e `context: fork` (roda dentro de um subagente isolado) [3].
- **Argumentos e detalhes.** Argumentos entram pelo texto `$ARGUMENTS` (ou `$0`, `$1`). Se um comando de `!` falhar, a invocação inteira é abortada; termine comandos que podem falhar com `|| true`. A documentação recomenda manter o `SKILL.md` abaixo de 500 linhas [3].
- **Subagentes embutidos e campos extras.** Além do Explore, há o **Plan** (pesquisa durante o plan mode) e o **general-purpose**. Campos opcionais incluem `disallowedTools`, `skills`, `permissionMode`, `maxTurns`, `isolation`, `memory` e `hooks`; `claude --agent nome` roda a sessão inteira como um subagente [4].
- **Tipos de hook.** Além de `command`, existem `http`, `mcp_tool`, `prompt` (um modelo decide numa rodada) e `agent` (verificação em várias rodadas, experimental). Quando vários hooks casam com o mesmo evento, todos rodam em paralelo; em `PreToolUse`, vale a resposta mais restritiva (`deny`, `defer`, `ask`, `allow`, nessa ordem). Um hook `Stop` que bloqueia oito vezes seguidas sem chamada de ferramenta no meio é encerrado pelo Claude Code [5].
- **Escopos de MCP.** `local` (padrão; só este projeto, só você, em `~/.claude.json`), `project` (compartilhado pelo git, em `.mcp.json`) e `user` (todos os seus projetos, em `~/.claude.json`) [6].
- **Variáveis no `.mcp.json`.** Valem as formas `${VAR}` e `${VAR:-padrão}`; se a variável não existir e não houver padrão, a configuração carrega com o texto literal e `claude mcp list` avisa [6].

## Como estudar

1. Comece pelo hook de Prettier (exemplo 4): é o mais fácil de ver funcionando. Peça uma mudança com aspas simples e veja virarem duplas. Abra `/hooks` para vê-lo listado.
2. Crie o hook de bloqueio `protect-files.sh` e teste com `echo ... | script; echo $?`. Resultado esperado: a mensagem `Blocked` e `2` para `.env`, e `0` para outros arquivos.
3. Crie o subagente `revisor` e use-o numa mudança real; confira que ele não consegue editar arquivos.
4. Só depois crie uma skill, quando perceber que repetiu o mesmo prompt três vezes. Teste a descrição: pergunte algo que deveria acioná-la e veja se ela é carregada.
5. Leia a página "Extend Claude Code" e escreva, para um projeto seu, uma linha dizendo qual das cinco ferramentas resolveria cada dor que você já teve.

## Vídeos para estudar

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
