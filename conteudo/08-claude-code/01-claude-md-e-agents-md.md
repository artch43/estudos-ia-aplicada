---
titulo: CLAUDE.md e AGENTS.md
etapa: 08 · Claude Code
ordem: 1
resumo: O arquivo de instruções que o agente lê no início de toda sessão, onde ele fica, o que escrever nele e como conviver com o padrão AGENTS.md.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/08-claude-code/claude-md-e-agents-md.mp4
---

## Em um parágrafo

O `CLAUDE.md` é o bilhete que você deixa na porta para o agente ler no começo de toda sessão, <mark>com o que ele não consegue descobrir sozinho olhando o código</mark>. O `AGENTS.md` é a mesma ideia num formato aberto, que várias ferramentas entendem.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do CLAUDE.md: os arquivos de organização, usuário, projeto e local se somam em camadas; o de subpasta carrega sob demanda; tudo entra no contexto no início da sessão; o que nunca pode falhar vai em hook ou permissão."><defs><marker id="seta-claude-md-e-agents-md" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Organização</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">política</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-claude-md-e-agents-md)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Usuário</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">~/.claude</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-claude-md-e-agents-md)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Projeto</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">CLAUDE.md</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-claude-md-e-agents-md)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">menos de</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">200 linhas</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Subpasta</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">sob demanda</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-claude-md-e-agents-md)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Contexto</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">início da sessão</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="657.6" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">é contexto,</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">não regra rígida</text></svg></figure>

## Por que isso importa

Imagine um professor substituto que chega todo dia sem saber nada da turma. Se houver uma folha na mesa dizendo "a prova é na sexta, a Ana precisa sentar na frente", o dia corre bem. Sem a folha, ele pergunta tudo de novo, ou pior: decide sozinho e erra.

O Claude Code funciona assim. Cada sessão nova começa com a "memória" vazia (o Claude trabalha em um ciclo de juntar contexto, agir e verificar, mas não carrega a conversa de ontem), e o `CLAUDE.md` é lido no início de toda sessão. <mark>Ele é o jeito de você escrever uma vez o que, senão, teria de repetir toda manhã</mark>. A documentação observa que a maioria das pessoas só edita o `CLAUDE.md` e o `settings.json`, e que o resto da pasta `.claude/` é opcional. [1][4][5]

A documentação dá um critério simples para decidir quando escrever uma linha nele. Adicione algo quando:

- o Claude erra a mesma coisa pela segunda vez;
- uma revisão de código pega algo que o Claude deveria saber sobre este projeto;
- você digita a mesma correção que digitou na sessão passada;
- uma pessoa nova no time precisaria do mesmo contexto para ser produtiva.

Exemplo: o seu projeto roda testes com `pnpm vitest run`, mas o agente tenta `npm test` e falha. Uma linha no `CLAUDE.md` resolve para sempre.

## Como funciona

### O que o arquivo é (e o que não é)

O `CLAUDE.md` é um arquivo de texto comum em Markdown (a formatação simples com `#` para títulos e `-` para listas), sem campos obrigatórios.

O ponto mais importante da página inteira: <mark>**o `CLAUDE.md` é contexto, não trava**</mark>. A documentação explica que o conteúdo chega ao Claude como uma mensagem do usuário depois do prompt de sistema (o conjunto de instruções interno do Claude Code), e que "não há garantia de obediência estrita", principalmente para instruções vagas ou conflitantes. O Claude lê, tenta seguir e, quase sempre, segue. Mas a decisão, a cada turno, continua sendo dele. [1][2]

Quando uma regra não admite exceção ("nunca editar a pasta `migrations/`"), o caminho certo é um **hook** (um comando que o Claude Code executa automaticamente em momentos fixos, como "antes de usar uma ferramenta") ou uma regra de permissão, que o programa aplica independentemente do que o modelo decida. Se você já escreveu uma linha em maiúsculas e o Claude continua ignorando, a documentação diz que "IMPORTANTE" provavelmente não resolve: ou o arquivo ficou longo e a linha se perdeu, ou a regra é daquelas sem exceção e deveria ser um hook. [1][2]

### Onde o arquivo pode ficar

Os arquivos são lidos em camadas e **somados**: um não apaga o outro. A tabela segue a ordem de carregamento, do escopo mais amplo ao mais específico [1]:

| Escopo | Caminho | Para quê |
|---|---|---|
| Organização | macOS: `/Library/Application Support/ClaudeCode/CLAUDE.md`; Linux e WSL: `/etc/claude-code/CLAUDE.md`; Windows: `C:\Program Files\ClaudeCode\CLAUDE.md` | Políticas da empresa, instaladas pela TI |
| Usuário | `~/.claude/CLAUDE.md` | Suas preferências em todos os projetos |
| Projeto | `./CLAUDE.md` ou `./.claude/CLAUDE.md` | Regras do time, versionadas no git |
| Local | `./CLAUDE.local.md` | Preferências suas neste projeto; vai no `.gitignore` |

Quando o Claude Code abre, ele carrega o `CLAUDE.md` da pasta atual **e de todas as pastas acima dela**. Se você iniciar em `foo/bar/`, ele lê `foo/CLAUDE.md` e depois `foo/bar/CLAUDE.md`: a ordem vai da raiz para a pasta atual, então o que está mais perto de você é lido por último. Dentro de cada pasta, o `CLAUDE.local.md` vem depois do `CLAUDE.md`, então suas notas pessoais são a última coisa lida naquele nível.

Já os `CLAUDE.md` de **subpastas** abaixo de onde você começou não carregam na abertura. Cada um entra quando o Claude lê, escreve ou edita um arquivo daquela subpasta. Em monorepos (um repositório com vários projetos), as regras de um app só pesam quando o trabalho chega lá.

![Diagrama das camadas de CLAUDE.md ao iniciar em lista-tarefas/app/, na ordem em que entram no contexto: 1, organização; 2, ~/.claude/CLAUDE.md; 3, lista-tarefas/CLAUDE.md; 4, lista-tarefas/CLAUDE.local.md; 5, lista-tarefas/app/CLAUDE.md, a pasta atual, lido por último. Ao lado, um quadro separado "sob demanda" com lista-tarefas/app/billing/CLAUDE.md, que não carrega ao iniciar e só entra quando o Claude edita um arquivo em billing/.](./img/claude-md-camadas-de-carregamento.png)

Uma garantia útil: o `CLAUDE.md` da raiz sobrevive ao `/compact` (o comando que resume a conversa para liberar espaço), porque o Claude o relê do disco. Uma instrução dada só na conversa não sobrevive; se precisa persistir, escreva no arquivo. [1]

### O que colocar e o que não colocar

A regra de ouro da documentação: <mark>coloque no arquivo só o que o Claude **não consegue descobrir lendo o código**</mark>. Cada linha custa um pouco da atenção do modelo em toda tarefa, seja relevante ou não. [2]

**Coloque:**

- Como confirmar que o trabalho está certo: os comandos exatos de teste, checagem de tipos e lint, e como rodar um único arquivo de teste.
- Lugares onde o código engana: um padrão antigo que aparece em todo canto e não deve ser copiado, ou uma pasta que parece abandonada mas não está.
- Decisões que não estão no repositório: qual helper de erro o time escolheu, como é o deploy, o que exige revisão de migração.
- Tudo que você já precisou corrigir duas vezes.

**Não coloque:**

- Descrição da arquitetura e da árvore de pastas. A própria documentação lista isso como conselho antigo que caiu: o Claude lê o repositório sozinho. [2]
- Procedimentos longos de várias etapas ou regras que só valem para uma parte do código. Esses vão para uma skill ou uma regra por caminho (veja o [tópico 05](05-skills-subagentes-e-hooks.md)).
- Regras sem exceção: essas viram hooks ou regras de permissão.
- Segredos (senhas, chaves de API). O arquivo vai para o git. Isto é bom senso, não uma regra da documentação.

### Escreva instruções que dá para verificar

A documentação pede instruções concretas o bastante para serem checadas:

| Vago | Verificável |
|---|---|
| "Formate o código direito" | "Use indentação de 2 espaços" |
| "Teste suas mudanças" | "Rode `npm test` antes de commitar" |
| "Mantenha os arquivos organizados" | "Os handlers da API ficam em `src/api/handlers/`" |

Mais três cuidados: agrupe por títulos e listas; evite contradições (se dois arquivos mandam coisas opostas, o Claude pode escolher qualquer um); e mire em **menos de 200 linhas por arquivo**, porque arquivos maiores gastam mais contexto e reduzem a obediência. [1]

Sobre ênfase: modelos mais antigos às vezes precisavam de caixa alta, mas os atuais seguem uma frase simples, e empilhar ênfase só faz o Claude aplicar a regra demais. [2]

### /init, imports com @ e comentários

O comando `/init` analisa o seu código e gera um `CLAUDE.md` inicial com comandos de build, de teste e convenções que ele descobrir. Se o arquivo já existe, sugere melhorias em vez de sobrescrever. Também lê arquivos de outras ferramentas (regras do Cursor em `.cursor/rules/` ou `.cursorrules`, e `.github/copilot-instructions.md` do Copilot) e aproveita o que for útil. Depois do `/init`, o trabalho é principalmente **cortar linhas**. [1]

Dentro do arquivo, `@caminho/do/arquivo` **importa** outro arquivo: o conteúdo é expandido e carregado junto com o `CLAUDE.md` que o cita. Os detalhes:

- Imports podem encadear outros imports (há um limite de níveis).
- Imports **organizam, mas não economizam contexto**: o arquivo importado entra junto.
- Para mencionar um caminho sem importá-lo, escreva entre crases: `` `@README` `` fica literal, e `@README` solto importa. [1]

**Comentários HTML em bloco** (`<!-- ... -->`) são removidos antes de o texto chegar ao Claude. Servem para deixar notas para humanos sem gastar contexto. Dentro de blocos de código, os comentários são mantidos.

### Como conferir o que foi carregado

- `/context all` lista os "Memory files" carregados na sessão.
- `/memory` abre e permite editar os arquivos.
- `/doctor prompt-audit` procura instruções escritas para modelos antigos, referências a arquivos ou comandos que não existem e arquivos que se contradizem, e entrega um relatório sem alterar nada até você pedir. [1]

Veja um script em Python que imita essas regras (remove comentários em bloco, ignora o que está entre crases, expande imports, conta linhas), rodado no exemplo da seção "Na prática". Saída real:

```
CLAUDE.md: 4 linhas
  AGENTS.md: 10 linhas
  DESIGN.md: 51 linhas
total que entra no contexto: 65 linhas (meta da doc: menos de 200 por arquivo)
```

É uma imitação das regras documentadas, não uma ferramenta oficial; para ver o que o Claude Code carregou de fato, use `/context all`.

### CLAUDE.md não é a memória automática

O Claude Code também tem a **memória automática**: notas que o próprio Claude escreve ao longo do trabalho. Em uma linha: o `CLAUDE.md` você escreve, com regras; a memória automática o Claude escreve, com aprendizados. Tudo é Markdown que você lê e apaga com `/memory`. [1]

### AGENTS.md: o padrão aberto

O [AGENTS.md](https://agents.md) é descrito como um "README para agentes": um lugar previsível para o contexto e as instruções que ajudam agentes de código a trabalhar no seu projeto. O README segue sendo para humanos; o `AGENTS.md` guarda passos de build, testes e convenções que atrapalhariam o README.

Fatos do site oficial [3]:

- É Markdown puro, sem campos obrigatórios; você usa os títulos que quiser.
- Seções populares: visão do projeto, build e teste, estilo de código, segurança, commits e pull requests.
- Em monorepos, pode haver um `AGENTS.md` por pacote. O agente lê o mais próximo do arquivo editado, e esse vence em caso de conflito; um pedido explícito seu no chat vence todos.
- O site afirma ser usado por mais de 60 mil projetos de código aberto e ser compatível com muitas ferramentas (como Codex, Cursor e Gemini CLI). Número e lista são autodeclarados, em nov/2026.
- Hoje é mantido pela Agentic AI Foundation, da Linux Foundation.

### Como o Claude Code lê o AGENTS.md

Segundo a documentação do Claude Code, a leitura direta do `AGENTS.md` exige uma versão recente (veja "Para ir além"). O comportamento padrão depende de quais arquivos existem [1]:

| O repositório tem | O Claude lê |
|---|---|
| `AGENTS.md`, e nenhum `CLAUDE.md` nem `CLAUDE.local.md` na pasta atual ou acima | O seu `AGENTS.md` |
| `AGENTS.md` e também um `CLAUDE.md` ou `CLAUDE.local.md` | Só os `CLAUDE.md` |
| Um `CLAUDE.md` que importa o `AGENTS.md` | O `CLAUDE.md`, com o `AGENTS.md` incluído pelo import |

Dois detalhes que pegam as pessoas de surpresa. Primeiro, o seu `~/.claude/CLAUDE.md` e os arquivos de `.claude/rules/` **não** contam nessa verificação: eles continuam carregando junto com o `AGENTS.md`. Segundo, um `CLAUDE.local.md` conta como `CLAUDE.md`, então criar um para guardar notas pessoais num projeto que usa só `AGENTS.md` faz o Claude parar de ler o `AGENTS.md`.

Se você quiser mudar isso, digite `/config` e ajuste **Project instructions**. Há opções para ler os dois arquivos, só o `CLAUDE.md` ou só o da organização (lista em "Para ir além").

![Diagrama com três caixas lado a lado para o projeto lista-tarefas. 1, só AGENTS.md: o Claude lê o AGENTS.md. 2, AGENTS.md e CLAUDE.md sem import: o Claude lê só o CLAUDE.md e o AGENTS.md fica de fora. 3, CLAUDE.md com a linha "@AGENTS.md" seguida de "## Claude Code": o Claude lê o CLAUDE.md com o AGENTS.md dentro, por causa do import.](./img/agents-md-e-claude-md-import.png)

## Na prática

### Sem código

Abra o Claude Code numa pasta de projeto qualquer e digite `/init`. Leia o `CLAUDE.md` que ele propõe: veja que comandos e convenções ele descobriu e o que está sobrando (descrição de pastas, por exemplo). Depois rode `/memory` para ver quais arquivos de memória estão carregados e `/context all` para conferir a lista "Memory files". Observe que tudo é texto comum, que você pode editar à mão.

### Com código

Vamos montar as regras do projeto "lista de tarefas" no formato que serve a várias ferramentas: o `AGENTS.md` guarda o que vale para qualquer agente, e o `CLAUDE.md` o importa e acrescenta o que é só do Claude Code. Arquivos de exemplo, com comandos de um projeto fictício em TypeScript. Eles são os mesmos usados no script da seção anterior.

`AGENTS.md`:

```markdown
# Lista de Tarefas
## Comandos
- Instalar: pnpm install
- Rodar um arquivo de teste: pnpm vitest run caminho/arquivo.test.ts
- Checar tipos: pnpm tsc --noEmit
## Convenções
- Erros: use os helpers de src/lib/errors.ts, nunca `throw "texto"`.
## Cuidados
- src/legado/ ainda está em uso, mas não copie seus padrões.
- Testes de integração precisam de DATABASE_URL (veja .env.example).
```

`CLAUDE.md`:

```markdown
@AGENTS.md
<!-- Nota para humanos: este comentário é removido antes de chegar ao Claude. -->

## Claude Code
- Use o plan mode antes de mexer em `src/billing/`.
- Visual: siga o @DESIGN.md (cores e fontes).
```

Repare: o `AGENTS.md` não descreve a arquitetura (o Claude lê o código), e <mark>os comandos são exatos, para o Claude conferir o próprio trabalho</mark>. O formato curto segue o exemplo da página de boas práticas, e o `@AGENTS.md` seguido de uma seção "Claude Code" é o padrão da documentação de memória. [1][2]

Alternativa sem conteúdo específico do Claude: `ln -s AGENTS.md CLAUDE.md` cria um link simbólico (um "atalho" de arquivo). Mas a documentação lista duas ressalvas: as ferramentas de edição do Claude se recusam a escrever através do link e mandam editar o alvo, `AGENTS.md`; e no Windows criar o link exige privilégios de administrador ou o Modo Desenvolvedor, e o Git pode baixar o link como um arquivo de texto de uma linha, deixando o `CLAUDE.md` vazio de instruções. Se alguém do time usa Windows, prefira o import. [1]

Depois de criar, abra uma sessão nova e rode `/context all` para confirmar que o `CLAUDE.md` aparece em "Memory files".

## Decisões e trade-offs

- **Um arquivo ou vários?** <mark>Comece com um. Quando crescer, divida</mark> em `.claude/rules/*.md`, um assunto por arquivo. Regras com `paths:` no cabeçalho (como `src/api/**/*.ts`) só entram quando o Claude mexe em arquivo que combina. [1]
- **Só usa Claude Code?** O `CLAUDE.md` basta. **Usa várias ferramentas?** `AGENTS.md` como fonte única e um `CLAUDE.md` que o importa (ou o ajuste `claude-md-and-agents-md`).
- **Preferências pessoais** vão em `CLAUDE.local.md` (no `.gitignore`) ou em `~/.claude/CLAUDE.md`.
- **Regra que não pode falhar:** <mark>hook ou permissão, não `CLAUDE.md`</mark>. [1][2]
- **Procedimento longo e raro** (como "publicar uma versão"): skill, que pesa menos no contexto, pois só nome e descrição ficam sempre visíveis.
- **Prática da comunidade, não regra oficial:** tratar o arquivo como um "diário de erros", com uma linha nova a cada falha do agente. Funciona, desde que você também apague linhas obsoletas.

## Erros comuns

- Aceitar o arquivo do `/init` sem podar. <mark>Acima de 200 linhas a documentação avisa que a obediência cai</mark>. [1]
- Instruções vagas ("escreva código limpo") em vez de verificáveis.
- Contradições entre o arquivo global e o do projeto: o Claude pode seguir qualquer um.
- Descrever o que o código já mostra (árvore de pastas, lista de dependências).
- Criar um `CLAUDE.md` ao lado de um `AGENTS.md` sem importá-lo e achar que o Claude leu os dois: ele lê só o `CLAUDE.md`.

## Resumo para fixar

- O `CLAUDE.md` é lido no início de toda sessão e guarda o que o agente não descobre sozinho: comandos, armadilhas, decisões.
- É contexto, não regra rígida. Para o que nunca pode falhar, use hook ou permissão.
- Os arquivos se somam por camadas (organização, usuário, projeto, local) e os de subpastas carregam sob demanda. Meta: menos de 200 linhas por arquivo.
- `@arquivo` importa, mas não economiza contexto. Comentários HTML em bloco não chegam ao Claude.
- `AGENTS.md` é o padrão aberto, usado por várias ferramentas. O Claude Code o lê sozinho só quando não há `CLAUDE.md`; para os dois conviverem, importe com `@AGENTS.md`.
- Confira com `/context all` e pode com `/doctor prompt-audit`.

## Para ir além

- **Versões.** A leitura direta do `AGENTS.md` exige o Claude Code 2.1.277 ou superior; o `/doctor prompt-audit`, o 2.1.283 ou superior [1].
- **Valores de Project instructions (`/config`).** `claude-md-or-agents-md` (o padrão da tabela), `claude-md-and-agents-md` (lê os dois, o `CLAUDE.md` de cada pasta primeiro), `claude-md` (só `CLAUDE.md`) e `managed-only` (só o `CLAUDE.md` da organização e a memória automática) [1].
- **O que não é lido.** `AGENTS.local.md`, `AGENTS.override.md` e pastas `.agents/` [1].
- **Regras de import.** Caminhos relativos contam a partir do arquivo que importa, não da pasta de trabalho; caminhos absolutos também valem; imports encadeiam até quatro níveis [1].
- **Comentários.** Comentários HTML em bloco são removidos, mas dentro de blocos de código são mantidos [1].
- **Quem usa o AGENTS.md.** O site cita Codex, Jules, Aider, Zed, Warp, VS Code, Devin, Junie, Cursor, Gemini CLI e o agente de código do GitHub Copilot, entre outras (lista autodeclarada) [3].

## Como estudar

1. Leia a seção "How Claude remembers your project" e a de "Keep CLAUDE.md short" na página de boas práticas. Assista a um dos vídeos abaixo.
2. Exercício: rode `/init` num projeto seu e leia o resultado. Corte tudo que o Claude descobriria sozinho. O esperado: um arquivo bem abaixo de 200 linhas, só com comandos, armadilhas e decisões.
3. Abra uma sessão nova, rode `/context all` e confirme que o arquivo aparece em "Memory files". Peça uma tarefa pequena e veja se o Claude usou os comandos certos sem você explicar.

## Vídeos para estudar

- **"The CLAUDE.md file"**, canal Claude, cerca de 3 minutos, em inglês. Vídeo curto do canal oficial sobre o arquivo `CLAUDE.md`; serve como primeiro contato. https://www.youtube.com/watch?v=O0FGCxkHM-U
- **"CLAUDE.md: o arquivo que faz o Claude Code trabalhar do seu jeito"**, canal Danki Code, cerca de 3 minutos, em português. Introdução rápida em português ao `CLAUDE.md`. https://www.youtube.com/watch?v=jyYQPFqxgnc
- **"CLAUDE.md and Agents.md Explained: Stop Repeating Yourself to AI"**, canal GritAI Studio, cerca de 14 minutos, em inglês. Trata os dois arquivos juntos; serve para quem quer entender a relação entre eles. https://www.youtube.com/watch?v=4m8AgfeK6kU

## Conecta com

- [Visão geral da etapa](00-visao-geral.md): onde este arquivo entra na ordem de montagem do projeto.
- [DESIGN.md e specs](02-design-md.md): o arquivo que o `CLAUDE.md` do exemplo importa com `@DESIGN.md`.
- [Estrutura do projeto](03-estrutura-do-projeto.md): onde ficam `.claude/rules/` e os demais arquivos.
- [Fluxo de trabalho](04-fluxo-de-trabalho.md): como o agente usa os comandos de teste que você escreveu.
- [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md): para o que não cabe (ou não pode falhar) no `CLAUDE.md`.
- [Permissões de tools](../06-seguranca/02-permissoes-de-tools.md): a camada que realmente bloqueia ações.

## Fontes

1. "How Claude remembers your project" (CLAUDE.md, AGENTS.md, regras, memória automática), Anthropic. https://code.claude.com/docs/en/memory
2. "Best practices for Claude Code", Anthropic (sucessora do post "Claude Code: Best practices for agentic coding"). https://code.claude.com/docs/en/best-practices
3. AGENTS.md, site oficial do padrão aberto. https://agents.md (roadmap)
4. "Explore the .claude directory", Anthropic (onde o Claude Code lê CLAUDE.md, regras, hooks e skills). https://code.claude.com/docs/en/claude-directory
5. "How Claude Code works" (o ciclo agêntico e o que o Claude Code faz), Anthropic. https://code.claude.com/docs/en/how-claude-code-works
