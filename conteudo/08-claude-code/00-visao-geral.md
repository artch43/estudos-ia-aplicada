---
titulo: Começando um projeto com Claude Code
etapa: 08 · Claude Code
ordem: 0
resumo: O que é o Claude Code, por que organizar o projeto importa quando um agente escreve o código e qual a ordem para montar tudo.
tempo_leitura: 12 min
atualizado_em: 2026-11-29
---

## Em um parágrafo

O Claude Code é um assistente de IA que trabalha dentro do seu projeto: lê arquivos, escreve código, roda comandos e testes. <mark>Quanto mais organizado o projeto, melhor ele trabalha</mark>. Pense num estagiário muito rápido que chega todo dia sem lembrar de nada do dia anterior. Se a casa estiver arrumada e houver um bilhete na porta explicando as regras, ele rende. Se não, ele perde a manhã adivinhando.

## Por que isso importa

Um **agente de código** é uma IA que não só responde perguntas, mas age: abre arquivos, edita, executa comandos e olha o resultado. A documentação descreve o Claude Code como uma ferramenta de código agêntica que lê a sua base de código, edita arquivos, roda comandos e se integra às suas ferramentas, disponível no terminal, em IDEs, no app desktop e no navegador [1].

O problema: **cada sessão começa do zero**. O agente não lembra da conversa de ontem. Tudo que ele precisa saber (como rodar os testes, quais convenções seguir, o que ficou decidido) <mark>tem de estar escrito em algum lugar que ele leia sozinho</mark>.

Exemplo concreto. Você pede "adicione login". Sem organização, o agente escolhe uma biblioteca qualquer, inventa um padrão de pastas e diz "pronto" sem rodar nada. Com um projeto organizado, ele lê suas regras, segue o padrão existente, roda os testes e só então avisa que terminou.

Há ainda uma razão mais sutil. A documentação observa que o Claude tende a ler um pedido de forma conservadora e a construir o menor que o satisfaça [3]. <mark>Quanto mais você deixa por escrito (regras, visual, requisitos), menos o resultado depende de sorte</mark>.

## Como funciona

### O ciclo do agente

Por baixo, o Claude Code trabalha em três fases que se misturam: **juntar contexto, agir e verificar o resultado**. Ele usa ferramentas o tempo todo, seja para buscar arquivos e entender o código, editar, ou rodar testes e conferir o próprio trabalho. <mark>Cada passo dá informação nova que decide o próximo</mark>.

Isso explica a estrutura desta etapa. Para cada fase, o agente precisa de algo seu:

1. **Juntar contexto:** regras e visual escritos (`CLAUDE.md`, `DESIGN.md`) e uma spec do que construir.
2. **Agir:** um lugar certo para cada arquivo, para que ele edite onde deve.
3. **Verificar:** um comando que diga se deu certo (testes, build, linter).

| Pergunta do agente | Onde a resposta mora |
|---|---|
| "Como este projeto funciona e quais são as regras?" | `CLAUDE.md` / `AGENTS.md` |
| "Como deve parecer e o que exatamente devo construir?" | `DESIGN.md` e specs (documentos de requisitos) |
| "Como eu confirmo que fiz certo?" | Testes, build, linter, screenshots |

![Diagrama das peças da etapa. No centro, o projeto lista-tarefas com o ciclo em três fases: juntar contexto, agir e verificar, que se repete. À esquerda, três arquivos alimentam o contexto: CLAUDE.md, com a linha pnpm test; DESIGN.md, com primary #2F5D50; e docs/specs/lista-tarefas.md, a spec do que construir. À direita, as extensões opcionais: skills, subagentes e hooks. Embaixo, o comando de verificação pnpm test, que confirma que deu certo.](./img/claude-code-pecas-da-etapa.png)

Por cima disso há ferramentas opcionais: skills, subagentes, hooks e MCP (tópico 05).

### Onde o Claude Code roda

O mesmo ciclo vale em qualquer lugar; o que muda é onde o código executa e como você interage. As opções documentadas: terminal (CLI), extensões de VS Code e JetBrains, app desktop e navegador (claude.ai/code). Este material usa o terminal, que é a forma mais completa [4].

### Ordem de leitura

Cada tópico depende um pouco do anterior:

1. [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md): o "bilhete na porta" com as regras do projeto.
2. [DESIGN.md e documentos de spec](02-design-md.md): o visual e o que construir, por escrito.
3. [Estrutura do projeto](03-estrutura-do-projeto.md): onde cada arquivo mora.
4. [Fluxo de trabalho](04-fluxo-de-trabalho.md): explorar, planejar, implementar, verificar, commitar.
5. [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md): extensões para automatizar o que se repete.

### O que é oficial e o que é prática da comunidade

Nem tudo aqui é regra. A documentação da Anthropic define arquivos, comandos e caminhos (`CLAUDE.md`, `/init`, `.claude/rules/`). Já escrever um `DESIGN.md` (formato aberto do Google Labs, em alpha) ou ter uma pasta `docs/specs` são **práticas da comunidade**: funcionam bem, mas você pode adaptar. Cada página marca o que é oficial e o que é opinião.

## Na prática

Projeto prático: iniciar do zero um site de lista de tarefas. <mark>Você vai arrumar a casa antes de pedir qualquer código</mark>.

1. **Instale o Claude Code.** Na documentação, o instalador nativo no macOS e Linux é `curl -fsSL https://claude.ai/install.sh | bash`; há também Homebrew (`brew install --cask claude-code`) e WinGet (`winget install Anthropic.ClaudeCode`). Abra um terminal novo e rode `claude --version`: se aparecer um número, funcionou [5]. Os comandos vêm do quickstart.
2. **Crie a pasta e o git.** O git guarda o histórico e permite desfazer erros do agente.

```bash
mkdir lista-tarefas && cd lista-tarefas
git init
```

3. **Inicie o Claude Code** na pasta do projeto: `claude`.
4. **Crie o `CLAUDE.md`.** Digite `/init` na sessão: o Claude analisa o projeto e propõe o arquivo. Como a pasta está vazia, escreva à mão as decisões iniciais (linguagem, comando de teste). Modelo no [tópico 01](01-claude-md-e-agents-md.md).
5. **Peça uma spec antes do código.** A documentação sugere pedir ao Claude que entreviste você e grave o resultado [3]:

```text
Quero um app de lista de tarefas. Me entreviste até você conseguir escrever a spec e grave em docs/specs/lista-tarefas.md.
```

6. **Escreva um `DESIGN.md` curto** com cores e fontes (tópico 02).
7. **Abra uma sessão nova** com `/clear` e peça a implementação em modo de plano: pressione `Shift+Tab` até a barra mostrar "plan mode on" [6]. Leia o plano e aprove.
8. **Exija verificação:** "rode os testes e o build e mostre a saída".
9. **Commite** quando estiver verde: "faça um commit com mensagem descritiva".

Para conferir a arrumação, veja a estrutura que resulta dos passos 2, 4, 5 e 6 (com os arquivos de exemplo dos tópicos 01 e 02, e uma spec ainda vazia). A saída de `find` mostra:

```
./.gitignore
./AGENTS.md
./CLAUDE.md
./DESIGN.md
./docs/specs/lista-tarefas.md
```

(O `.gitignore` contém `CLAUDE.local.md`, para suas preferências pessoais ficarem fora do repositório.)

**Critérios de pronto:**

- `CLAUDE.md` com menos de 200 linhas e os comandos de teste e tipos.
- `DESIGN.md` com cores, fontes e raio de canto, sem referências quebradas.
- Uma spec em `docs/specs/` com requisitos numerados, casos de borda e "fora do escopo".
- Código que passa nos testes e no build, com a saída mostrada na conversa.
- Um commit com mensagem descritiva.
- Teste final: abra uma sessão nova, peça algo pequeno ("adicione um botão de limpar concluídas") e veja se o agente acerta sem você explicar o projeto.

**Armadilhas comuns:** pular a spec e pedir tudo de uma vez; encher o `CLAUDE.md` com a descrição de cada pasta; esquecer de dizer como rodar os testes; usar a mesma sessão para entrevistar e construir; não usar git.

## Decisões e trade-offs

- **Começar simples.** A página de boas práticas lista como "conselho antigo que caiu" descrever a arquitetura no `CLAUDE.md`, porque o Claude lê o repositório sozinho. Só acrescente estrutura quando sentir a dor.
- **Usa outras ferramentas de IA?** O `AGENTS.md` é um padrão aberto que várias ferramentas leem [7]; o tópico 01 mostra como conviver com o `CLAUDE.md`.
- **Projeto novo ou existente?** Em projeto existente, comece pelo `/init`. Em projeto vazio, comece pela spec.
- **Pouca instrução é melhor que muita.** A documentação mira em menos de 200 linhas por `CLAUDE.md` [2].
- **Regra que não pode falhar não é papel do `CLAUDE.md`.** Ele é contexto; para garantir algo, use hooks ou permissões [2].
- **Sessão limpa entre tarefas.** `/clear` entre tarefas não relacionadas é recomendado, porque uma sessão focada dá respostas melhores e custa menos. Se algo der errado, `/rewind` (ou Esc duas vezes) volta código, conversa ou ambos [3].

## Erros comuns

- Pedir código antes de existir spec ou plano.
- Escrever um `CLAUDE.md` enorme com tudo que você sabe.
- Não dar ao agente nenhuma forma de testar o próprio trabalho.
- Não usar git: sem histórico, um erro do agente vira prejuízo.
- Tratar o `CLAUDE.md` como regra obrigatória: é contexto, não trava de segurança.
- Corrigir o mesmo erro três vezes na mesma conversa. A documentação sugere, depois de duas correções falhas, rodar `/clear` e escrever um prompt melhor [3].

## Resumo para fixar

- O Claude Code é um agente: lê, edita, roda comandos e verifica. Cada sessão começa sem memória da anterior.
- O ciclo é juntar contexto, agir e verificar. Esta etapa prepara as três coisas.
- `CLAUDE.md` guarda as regras, `DESIGN.md` o visual, a spec o que construir, e testes e build dizem se deu certo.
- Spec antes do código; entrevista numa sessão, construção em outra.
- Arquivos curtos e verificáveis valem mais que arquivos longos. O que não pode falhar vira hook ou permissão.
- Tenha git, para poder desfazer.

## Como estudar

1. Instale o Claude Code seguindo o quickstart e assista a um dos vídeos abaixo para ver o fluxo completo.
2. Faça o projeto prático acima, um passo por vez, e leia cada tópico da etapa quando chegar ao passo correspondente.
3. Exercício final: abra uma sessão nova e peça algo pequeno. Se o agente acertou sem você explicar nada, a organização funcionou. Se errou, descubra qual informação faltava e escreva-a no arquivo certo.

## Quiz: Claude Code

Pense na resposta antes de abrir. Cada pergunta aplica um tópico da etapa a um caso novo; se errar, o link leva ao tópico.

<details class="quiz">
<summary><span class="quiz-n">1</span> O Claude esquece em toda sessão que os testes rodam com npm run test:unit, não com npm test. Onde registrar isso?</summary>

No CLAUDE.md do projeto, lido no início de toda sessão. Ele guarda o que o agente não descobre sozinho: comandos, armadilhas, decisões. Mantenha-o enxuto, com menos de 200 linhas.

Reveja: [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">2</span> Você escreveu no CLAUDE.md "nunca rode rm -rf", e mesmo assim quer garantia absoluta. O que usar?</summary>

Uma regra deny nas permissões ou um hook. O CLAUDE.md é contexto, não regra rígida: o modelo pode ignorar. Hooks e regras deny são impostos pelo próprio Claude Code.

Reveja: [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">3</span> Seu time usa várias ferramentas de agente, e todas leem um AGENTS.md. Você também usa o Claude Code, com um CLAUDE.md. Como fazer os dois conviverem?</summary>

Importe o AGENTS.md dentro do CLAUDE.md com @AGENTS.md. O Claude Code só lê o AGENTS.md sozinho quando não existe um CLAUDE.md.

Reveja: [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">4</span> Você criou um DESIGN.md com as cores e fontes do produto, mas o Claude ignora o arquivo. Por quê?</summary>

O DESIGN.md não é um recurso do Claude Code: o agente só usa o arquivo se você o apontar, no prompt, por um import no CLAUDE.md (carrega sempre) ou por uma regra com paths.

Reveja: [DESIGN.md e specs](02-design-md.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">5</span> Você não sabe se o Claude carregou as regras da pasta src/api. Como conferir?</summary>

Com /context all, que mostra o que de fato está no contexto. Regras com paths e skills só carregam quando necessárias, e specs só quando citadas.

Reveja: [Estrutura do projeto](03-estrutura-do-projeto.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">6</span> O Claude diz "pronto, corrigi o bug", mas não rodou nada. O que mudar no pedido?</summary>

Dê a ele algo que rode e responda passou ou falhou (um teste, um build, um script) e peça a evidência. Para garantir, use um hook Stop que roda os testes antes de encerrar, ou uma revisão por quem não escreveu o código.

Reveja: [Fluxo de trabalho](04-fluxo-de-trabalho.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">7</span> Você já corrigiu o Claude duas vezes na mesma tarefa, e a terceira tentativa também saiu errada. Continuar corrigindo é o melhor caminho?</summary>

Não. Depois de duas correções erradas, o contexto está cheio de tentativas ruins. Use /clear e recomece com um prompt melhor, que já inclua o que você aprendeu.

Reveja: [Fluxo de trabalho](04-fluxo-de-trabalho.md)

</details>

<details class="quiz">
<summary><span class="quiz-n">8</span> Toda semana você digita as mesmas instruções para preparar um release. Vale criar uma skill, um subagente ou um hook?</summary>

Uma skill: é uma receita sob demanda, que só carrega nome e descrição até ser usada. Subagente vale por paralelismo e contexto isolado; hook é para o que precisa rodar sempre, imposto pelo programa.

Reveja: [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md)

</details>

## Vídeos para estudar

- **"Claude Code - Tutorial Completo (para Iniciantes)"**, canal Hashtag Programação, cerca de 46 minutos, em português. Tutorial para iniciantes, para quem quer um panorama longo. https://www.youtube.com/watch?v=yDO21vewdes
- **"Claude Code: Tutorial COMPLETO para Iniciantes (Do Zero ao Projeto)"**, canal Matheus Battisti - Hora de Codar, cerca de 22 minutos, em português. Pelo título, vai do zero a um projeto, no mesmo espírito do projeto prático desta página. https://www.youtube.com/watch?v=w8HuiXr5Fkc
- **"Claude Code: Tutorial para iniciantes"**, canal Método VTSD, cerca de 21 minutos, em português. Introdução mais curta para o primeiro contato. https://www.youtube.com/watch?v=NRR22EoGMgg

## Conecta com

- [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md)
- [DESIGN.md e specs](02-design-md.md)
- [Estrutura do projeto](03-estrutura-do-projeto.md)
- [Fluxo de trabalho](04-fluxo-de-trabalho.md)
- [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md)
- [Agentes](../03-agentes/02-agentes.md): o conceito geral de agente que o Claude Code aplica a código.

## Fontes

1. "Claude Code overview", Anthropic. https://code.claude.com/docs/en/overview
2. "How Claude remembers your project" (CLAUDE.md, AGENTS.md, memória), Anthropic. https://code.claude.com/docs/en/memory
3. "Best practices for Claude Code", Anthropic (sucessora do post "Claude Code: Best practices for agentic coding"; o endereço antigo https://www.anthropic.com/engineering/claude-code-best-practices redireciona para esta página). https://code.claude.com/docs/en/best-practices
4. "How Claude Code works", Anthropic. https://code.claude.com/docs/en/how-claude-code-works
5. "Quickstart", Anthropic. https://code.claude.com/docs/en/quickstart
6. "Common workflows" (modo de plano com Shift+Tab), Anthropic. https://code.claude.com/docs/en/common-workflows
7. AGENTS.md, site oficial do padrão aberto. https://agents.md
