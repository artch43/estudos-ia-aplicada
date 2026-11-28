---
titulo: DESIGN.md e documentos de spec
etapa: 08 · Claude Code
ordem: 2
resumo: Como descrever por escrito o visual (DESIGN.md) e o que construir (specs) para que o agente não precise adivinhar.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Um `DESIGN.md` descreve como o produto deve parecer (cores, fontes, componentes). Uma spec descreve o que construir. Os dois tiram do agente a tarefa de adivinhar.

## Por que isso importa

Se você pede a um pintor "pinte a sala de um tom bonito", cada tentativa sai diferente. Se entrega a paleta com os códigos das tintas, o resultado repete.

Com agentes é igual. Sem um guia visual, cada tela nova sai com um azul ligeiramente diferente. Sem spec, o agente "entende" o pedido do jeito mais conservador e entrega o mínimo; a própria documentação do Claude Code observa que ele tende a ler pedidos de forma conservadora e construir o menor que satisfaça o pedido [1].

Um aviso de honestidade: **nada disso é recurso oficial do Claude Code**. Ele só lê arquivos Markdown que você aponta. `DESIGN.md` e specs são práticas e convenções; use o que servir.

## Como funciona

### DESIGN.md: o guia visual

O formato mais citado hoje é o do Google Labs, um projeto aberto (licença Apache 2.0) que se declara em versão **alpha**, ou seja, pode mudar [2]. A ideia: um único arquivo com duas camadas.

- **Tokens** (valores em YAML, no topo do arquivo): "tokens de design" são os valores nomeados do visual, como `primary: "#1A1C1E"`. São os valores normativos, os que valem [2].
- **Prosa** (Markdown): explica o porquê e como aplicar. Por exemplo, "um único vermelho, usado só para ações principais" [2].

Grupos de tokens previstos: `colors`, `typography` (família, tamanho, peso, altura de linha), `spacing`, `rounded` (cantos), `motion` (animação) e `components` [2]. Tokens podem referenciar outros, como `{colors.primary}` [2].

Seções sugeridas, nesta ordem (todas opcionais): Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Motion, Voice & Content Strategy, Components, Do's and Don'ts [2].

**Como o agente usa:** você o referencia no `CLAUDE.md` (`@DESIGN.md`, ver [tópico 01](01-claude-md-e-agents-md.md)) ou o cita no prompt. Ao criar uma tela, o agente pega as cores e fontes do arquivo em vez de inventar. Guias da comunidade (não oficiais) sugerem colocá-lo na raiz, ao lado do `CLAUDE.md`.

Se o seu projeto já tem tokens em código (Tailwind, variáveis CSS), a opção mais simples é um `DESIGN.md` curto que aponta para esses arquivos, em vez de duplicar valores.

### Specs: o que construir

Uma **spec** (especificação) é um documento curto que define o problema, o comportamento esperado e o que está fora do escopo. A Anthropic sugere um jeito prático de criar uma: pedir ao Claude para entrevistar você e gravar o resultado, por exemplo em `SPEC.md`. Depois, começar uma sessão nova para construir a partir dela [1]. A spec também serve de "definição de pronto" para o revisor [1].

Estrutura que funciona bem (sugestão minha, não oficial):

1. Objetivo em uma frase.
2. Quem usa e em que situação.
3. Requisitos, numerados e verificáveis.
4. Casos de borda (lista vazia, erro de rede...).
5. Fora do escopo.
6. Como saber que está pronto (testes, telas).

## Na prática

Esqueleto de `DESIGN.md` para o app de tarefas, no formato do Google Labs [2]. Os valores são exemplos.

```markdown
---
version: alpha
name: Lista de Tarefas
colors:
  primary: "#2F5D50"      # ação principal (botões)
  surface: "#FAF7F2"      # fundo das páginas
  text: "#1A1C1E"
  danger: "#B8422E"       # só para erros e exclusão
typography:
  body:
    fontFamily: Inter
    fontSize: 16px
    lineHeight: 1.5
  h1:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: 600
spacing:
  base: 8px
rounded:
  md: 8px
---

## Overview
Visual calmo e simples, com muito espaço em branco.

## Colors
Um único tom de destaque (primary). O vermelho aparece só em erros.

## Components
Botão principal: fundo primary, texto branco, cantos md.

## Do's and Don'ts
- Faça: use sempre os tokens acima.
- Não faça: criar cores novas sem atualizar este arquivo.
```

Esqueleto de spec, em `docs/specs/lista-tarefas.md`:

```markdown
# Spec: lista de tarefas
## Objetivo
Permitir criar, concluir e apagar tarefas.
## Requisitos
1. Adicionar tarefa com título (máx. 100 caracteres).
2. Marcar como concluída; tarefas concluídas ficam riscadas.
## Casos de borda
- Título vazio é recusado com mensagem.
## Fora do escopo
- Contas de usuário, sincronização.
## Pronto quando
- `pnpm test` passa e a tela bate com o DESIGN.md.
```

O projeto também menciona uma CLI (`@google/design.md`) para validar o arquivo (tokens quebrados, contraste de cor) e exportar para Tailwind. Essa informação vem de resumos de busca sobre o README; consulte o repositório antes de usar.

## Decisões e trade-offs

- **Vale a pena?** Em projeto com interface, quase sempre, e é barato. Em script ou API sem tela, não.
- **Formato:** como o formato está em alpha, trate-o como convenção sua. O importante é ter cores, fontes e regras num lugar só.
- **Spec grande ou pequena?** Uma por funcionalidade. Spec de 20 páginas ninguém lê, nem o agente.
- **Onde fica a verdade?** Tokens no `DESIGN.md` mandam; a prosa explica [2]. Se o código e o arquivo divergirem, corrija um deles.

## Erros comuns

- Documento visual com adjetivos ("moderno, limpo") e sem valores concretos.
- Spec sem casos de borda e sem "fora do escopo": o agente amplia por conta própria.
- Deixar o `DESIGN.md` envelhecer: quando mudar o visual, mude o arquivo.
- Duplicar tokens em três lugares.
- Esquecer de apontar o arquivo no `CLAUDE.md`: se ninguém referencia, o agente pode nem ler.

## Como estudar

1. Leia a especificação do formato (fonte 2) e escreva um `DESIGN.md` para um projeto seu.
2. Peça ao Claude: "crie uma tela de login seguindo o @DESIGN.md" e compare com o que ele faria sem o arquivo.
3. Use a técnica da entrevista [1] para gerar uma spec.

## Conecta com

- [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md)
- [Estrutura do projeto](03-estrutura-do-projeto.md)
- [Fluxo de trabalho](04-fluxo-de-trabalho.md)

## Fontes

1. Best practices for Claude Code — Anthropic (sucessora do post "Claude Code: Best practices for agentic coding"). https://code.claude.com/docs/en/best-practices
2. DESIGN.md Format Specification (alpha) — Google Labs, repositório google-labs-code/design.md. https://raw.githubusercontent.com/google-labs-code/design.md/main/docs/spec.md
