---
titulo: Começando um projeto com Claude Code
etapa: 08 · Claude Code
ordem: 0
resumo: O que é o Claude Code, por que organizar o projeto importa quando um agente escreve o código e qual a ordem para montar tudo.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

O Claude Code é um assistente de IA que trabalha dentro do seu projeto: lê arquivos, escreve código, roda comandos e testes. Quanto mais organizado o projeto, melhor ele trabalha.

Pense num estagiário muito rápido que chega todo dia sem lembrar de nada do dia anterior. Se a casa estiver arrumada e houver um bilhete na porta explicando as regras, ele rende. Se não, ele perde a manhã adivinhando.

## Por que isso importa

Um **agente de código** é uma IA que não só responde perguntas, mas age: abre arquivos, edita, executa comandos e olha o resultado. O Claude Code é o agente de código da Anthropic e roda no terminal, em editores como VS Code e JetBrains e em um app desktop [3].

O problema: **cada sessão começa do zero**. O agente não lembra da conversa de ontem [1]. Tudo que ele precisa saber (como rodar os testes, quais convenções seguir, o que ficou decidido) tem de estar escrito em algum lugar que ele leia sozinho.

Exemplo concreto. Você pede "adicione login". Sem organização, o agente escolhe uma biblioteca qualquer, inventa um padrão de pastas e diz "pronto" sem rodar nada. Com um projeto organizado, ele lê suas regras, segue o padrão existente, roda os testes e só então avisa que terminou.

## Como funciona

A organização gira em torno de três perguntas que o agente precisa responder sozinho:

| Pergunta do agente | Onde a resposta mora |
|---|---|
| "Como este projeto funciona e quais são as regras?" | `CLAUDE.md` / `AGENTS.md` |
| "Como deve parecer e o que exatamente devo construir?" | `DESIGN.md` e specs (documentos de requisitos) |
| "Como eu confirmo que fiz certo?" | Testes, build, linter, screenshots |

Por cima disso há ferramentas opcionais: skills, subagentes, hooks e MCP (explicados no tópico 05).

### Ordem de leitura

Siga a ordem abaixo. Cada tópico depende um pouco do anterior.

1. [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md): o "bilhete na porta" com as regras do projeto.
2. [DESIGN.md e documentos de spec](02-design-md.md): o visual e o que construir, por escrito.
3. [Estrutura do projeto](03-estrutura-do-projeto.md): onde cada arquivo mora.
4. [Fluxo de trabalho](04-fluxo-de-trabalho.md): explorar, planejar, implementar, verificar, commitar.
5. [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md): extensões para automatizar o que se repete.

### Um aviso de honestidade

Nem tudo aqui é regra oficial. A documentação da Anthropic define arquivos, comandos e caminhos. Já ideias como "ter uma pasta `docs/specs`" ou "escrever um `DESIGN.md`" são **práticas da comunidade**: funcionam bem, mas você pode adaptar. Cada página marca o que é oficial e o que é opinião.

## Na prática

Projeto prático: iniciar do zero um site de lista de tarefas, passo a passo. Você vai criar a casa arrumada antes de pedir qualquer código.

1. **Crie a pasta e o git.** O git guarda o histórico e permite desfazer erros do agente.

```bash
mkdir lista-tarefas && cd lista-tarefas
git init
```

2. **Inicie o Claude Code** na pasta do projeto:

```bash
claude
```

3. **Gere o primeiro CLAUDE.md** digitando `/init` dentro da sessão. O Claude analisa o projeto e propõe o arquivo [1]. Como a pasta está vazia, escreva à mão as decisões iniciais (linguagem, comando de teste). Veja o modelo no [tópico 01](01-claude-md-e-agents-md.md).
4. **Peça uma spec antes do código.** O guia oficial sugere pedir ao Claude para entrevistar você e gravar o resultado em um arquivo [2]:

```text
Quero um app de lista de tarefas. Me entreviste até você conseguir escrever a spec e grave em docs/specs/lista-tarefas.md.
```

5. **Escreva um `DESIGN.md` curto** com cores e fontes (tópico 02).
6. **Abra uma sessão nova** (`/clear`) e peça a implementação em plano: `Shift+Tab` até aparecer "plan mode on" [4]. Leia o plano, aprove.
7. **Exija verificação:** "rode os testes e o build e mostre a saída".
8. **Commite** quando estiver verde: "faça um commit com mensagem descritiva".

Ao final você terá: `CLAUDE.md`, `DESIGN.md`, `docs/specs/`, código testado e histórico limpo.

## Decisões e trade-offs

- **Começar simples.** A própria documentação afirma que o primeiro prompt, numa sessão nova, já costuma funcionar sem configuração [2]. Só adicione estrutura quando sentir a dor.
- **Projeto novo ou existente?** Em projeto existente, comece pelo `/init`. Em projeto vazio, comece pela spec.
- **Pouca instrução é melhor que muita.** Arquivos longos pioram a obediência [1].

## Erros comuns

- Pedir código antes de existir spec ou plano.
- Escrever um `CLAUDE.md` enorme com tudo que você sabe.
- Não dar ao agente nenhuma forma de testar o próprio trabalho.
- Não usar git: sem histórico, um erro do agente vira prejuízo.
- Tratar o `CLAUDE.md` como regra obrigatória: é contexto, não trava de segurança [1].

## Como estudar

Instale o Claude Code seguindo a documentação oficial, crie o projeto prático acima e, a cada tópico, refine os arquivos. Exercício: depois de terminar, abra uma sessão nova e peça algo pequeno. Se o agente acertou sem você explicar nada, a organização funcionou.

## Conecta com

- [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md)
- [DESIGN.md e specs](02-design-md.md)
- [Estrutura do projeto](03-estrutura-do-projeto.md)
- [Fluxo de trabalho](04-fluxo-de-trabalho.md)
- [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md)

## Fontes

1. How Claude remembers your project (CLAUDE.md, AGENTS.md, memória) — Anthropic. https://code.claude.com/docs/en/memory
2. Best practices for Claude Code — Anthropic. Sucessora do post "Claude Code: Best practices for agentic coding"; o endereço antigo https://www.anthropic.com/engineering/claude-code-best-practices redireciona para esta página. https://code.claude.com/docs/en/best-practices
3. Settings files and precedence — Anthropic. https://code.claude.com/docs/en/settings
4. Common workflows — Anthropic. https://code.claude.com/docs/en/common-workflows
5. AGENTS.md — site oficial do padrão aberto. https://agents.md
