---
titulo: DESIGN.md e documentos de spec
etapa: 08 · Claude Code
ordem: 2
resumo: Como descrever por escrito o visual (DESIGN.md) e o que construir (specs) para que o agente não precise adivinhar.
tempo_leitura: 13 min
atualizado_em: 2026-11-29
video: videos/08-claude-code/design-md.mp4
---

## Em um parágrafo

Um `DESIGN.md` descreve como o produto deve parecer (cores, fontes, espaçamentos, componentes). Uma spec descreve o que construir. <mark>Os dois tiram do agente a tarefa de adivinhar</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do DESIGN.md e das specs: os tokens em YAML e a prosa formam o DESIGN.md; ele só é usado se for apontado; a spec traz objetivo, requisitos e pronto quando; uma sessão nova constrói e um revisor compara com a spec."><defs><marker id="seta-design-md" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">DESIGN.md</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">tokens + prosa</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-design-md)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Apontar</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">import ou paths</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-design-md)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">sem apontar,</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">é ignorado</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Spec</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">requisitos</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-design-md)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">objetivo e</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">pronto quando</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Construir</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">sessão nova</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-design-md)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Revisar</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">contra a spec</text></svg></figure>

## Por que isso importa

Se você pede a um pintor "pinte a sala de um tom bonito", cada tentativa sai diferente. Se entrega a paleta com o código de cada tinta, o resultado se repete, mesmo que quem pinta mude.

Com agentes é igual. <mark>Sem um guia visual, cada tela nova sai com um azul ligeiramente diferente</mark>, e o botão da página de login não combina com o da lista. Sem spec, o agente "entende" o pedido do jeito mais conservador: a documentação do Claude Code observa que o Claude tende a ler um pedido de forma conservadora e a construir o menor que o satisfaça, porque não sabe o quanto você esperava. Quem escreve "adicione tarefas" pode receber só um campo de texto, sem validação, sem tratamento de lista vazia e sem testes. [3]

Um aviso de honestidade: <mark>**nada disso é recurso oficial do Claude Code**</mark>. O Claude Code lê arquivos que você aponta; ele não conhece a palavra "DESIGN.md". O formato `DESIGN.md` é um projeto aberto do Google Labs, em versão alpha. A técnica de gerar uma spec pedindo ao Claude que entreviste você, essa sim, está na documentação oficial. Cada trecho abaixo diz de qual lado está. [1][2]

## Como funciona

### Parte 1: o DESIGN.md

#### As duas camadas

Segundo a especificação, um `DESIGN.md` é uma representação em texto simples de um sistema de design, pensada para que as escolhas visuais sejam seguidas entre sessões e entre agentes e ferramentas diferentes [1]. Ele tem duas camadas:

1. **Tokens** em YAML. Um "token de design" é um valor com nome, como `primary: "#2F5D50"`. YAML é um formato de texto para listas e pares nome-valor, indentado com espaços. Os tokens são os valores **normativos**: se prosa e token discordam, vale o token.
2. **Prosa** em Markdown. Explica o porquê e como aplicar, em seções. A prosa pode usar nomes descritivos ("verde-floresta") que correspondem aos nomes dos tokens (`primary`).

Resumindo: <mark>os tokens dão ao agente o valor exato, e a prosa dá o julgamento para os casos que nenhum token cobre</mark>. [2]

![Diagrama de um DESIGN.md do app Lista de Tarefas em duas faixas. A faixa de cima traz os tokens em YAML: primary "#2F5D50", on-primary "#FFFFFF", danger "#B8422E" e o componente button-primary com backgroundColor referenciando {colors.primary}. A faixa de baixo traz a prosa: "Um único tom de destaque. O vermelho aparece só em erros". Uma seta leva as duas faixas ao agente, que as lê e gera um botão verde com texto branco e cantos de 8px.](./img/design-md-tokens-e-prosa.png)

#### Onde ficam os tokens

Os tokens podem entrar de duas maneiras, e você pode combinar as duas [1]:

- **Front matter:** um bloco no começo do arquivo, entre duas linhas contendo exatamente `---`.
- **Blocos YAML intercalados:** blocos de código ```` ```yaml ```` dentro da seção que descrevem.

Cada chave de nível superior (`colors`, `typography`...) só pode ser definida **uma vez** no documento todo: repetir é erro.

#### Os grupos de tokens

O esquema da especificação tem estes grupos [1]:

| Grupo | O que guarda | Exemplo |
|---|---|---|
| `colors` | Cores (qualquer cor CSS: hex, `rgb()`, `oklch()`...) | `primary: "#2F5D50"` |
| `typography` | Família, tamanho, peso, altura de linha, espaçamento entre letras | `fontSize: 16px` |
| `spacing` | Escala de espaçamentos | `md: 16px` |
| `rounded` | Raios de canto | `md: 8px` |
| `motion` | Animações (`duration`, `delay`, `timingFunction`) | `duration: 100ms` |
| `components` | Combinações dos anteriores por componente | `button-primary` |

Um token pode apontar para outro com chaves e caminho: `{colors.primary}`.

Variantes de um componente (passar o mouse, pressionado) são entradas separadas com nome parecido, como `button-primary-hover`.

#### As seções de prosa

As seções usam títulos `##`, todas opcionais, mas as que existirem devem seguir uma ordem fixa (Overview, Colors, Typography e assim por diante). Um título duplicado (duas seções `## Colors`) faz a especificação rejeitar o arquivo. [1]

A seção "Do's and Don'ts" funciona como cerca de proteção. A especificação dá exemplos como "use a cor primária só na ação mais importante de cada tela" e "mantenha contraste WCAG AA (4,5:1 para texto normal)".

#### Referências a outros arquivos

Na prosa, um trecho de código no formato `` `@components/button.html` `` é uma **referência externa** para um arquivo que detalha o componente. Pegadinha: o caminho conta sempre a partir da pasta do `DESIGN.md`, nunca do arquivo onde a referência aparece. Isso é diferente do `@import` do `CLAUDE.md` (que conta a partir do arquivo que importa, veja o [tópico 01](01-claude-md-e-agents-md.md)). São dois mecanismos parecidos com regras diferentes. [1]

#### Como o agente usa o arquivo

<mark>O Claude Code não procura o `DESIGN.md` sozinho</mark>. Há três jeitos de ele chegar ao arquivo:

1. **Pelo prompt:** "crie a tela de login seguindo `DESIGN.md`". Barato, mas você precisa lembrar.
2. **Por um import no `CLAUDE.md`:** a linha `@DESIGN.md` carrega o arquivo inteiro em toda sessão. Bom se o arquivo é curto e quase toda tarefa mexe na interface. Ruim se ele é longo: o import organiza, mas não economiza contexto. [4]
3. **Por uma regra com escopo:** um arquivo em `.claude/rules/` com `paths: ["src/**/*.tsx"]` no cabeçalho só carrega quando o Claude abre arquivos que combinam, e pode dizer "leia o `DESIGN.md` antes de criar telas".

Guias da comunidade (não oficiais) costumam pôr o arquivo na raiz, ao lado do `CLAUDE.md`. Se o seu projeto já tem tokens em código (Tailwind, variáveis CSS), a opção mais simples é um `DESIGN.md` curto, que aponta para esses arquivos em vez de duplicar valores.

### Parte 2: a spec

Uma **spec** (especificação) é um documento curto com o problema, o comportamento esperado e o que está fora do escopo. Não existe formato oficial. O que a documentação do Claude Code oferece é um processo [3]:

1. **Entrevista.** Quando você não sabe exatamente o que quer, em vez de decidir tudo antes, peça: "Quero adicionar limite de requisições à API pública, mas ainda não pensei direito. Me entreviste até você conseguir escrever a spec, depois grave em `SPEC.md`". O Claude volta com perguntas de múltipla escolha sobre o que você não definiu (limite por usuário ou por chave, o que acontece com requisições acima do limite, o que fica de fora) e só para quando as respostas formam uma spec.
2. **Sessão nova.** Com a spec escrita, comece uma sessão limpa para construir a partir dela, de modo que o trabalho começa com o contexto limpo e uma definição escrita de pronto.
3. **Revisão contra a spec.** O arquivo é também o que você aponta ao revisor. A documentação mostra um prompt em que um subagente (um segundo Claude, com contexto próprio) revisa a mudança contra o `SPEC.md`, confere se todo requisito foi implementado e se os casos de borda listados têm teste, e relata só as lacunas que afetam a correção.

![Diagrama em três etapas para o app Lista de Tarefas. Etapa 1, sessão A: o Claude faz a entrevista, perguntando "título máximo de quantos caracteres?" e "o que fazer com título vazio?", e grava docs/specs/lista-tarefas.md. Depois do comando /clear, etapa 2, sessão B: com o contexto limpo, lê a spec e escreve o código. Etapa 3: um subagente revisor compara o código com os requisitos numerados da spec e devolve a lista de lacunas.](./img/spec-entrevista-ao-codigo.png)

Estrutura que funciona bem para uma spec (sugestão, prática da comunidade e não regra oficial):

1. **Objetivo** em uma frase.
2. **Quem usa** e em que situação.
3. **Requisitos**, numerados e verificáveis ("o título aceita até 100 caracteres" em vez de "título razoável").
4. **Casos de borda** (lista vazia, título vazio, erro de rede).
5. **Fora do escopo**, para impedir que o agente amplie sozinho.
6. **Pronto quando**: como confirmar (comando de teste, tela comparada ao `DESIGN.md`).

A numeração dos requisitos ajuda a revisar: "o requisito 3 não tem teste" é uma frase que o agente entende sem ambiguidade.

## Na prática

### Sem código

Faça o experimento no claude.ai. Primeiro, peça duas vezes, em conversas separadas: "Descreva a tela de login de um app de lista de tarefas, com cores e fontes". Compare: as cores e fontes mudam de uma resposta para outra. Agora peça de novo informando um guia: "Use a cor principal #2F5D50, texto branco nos botões, fonte Inter e cantos de 8px". Repita em outra conversa e veja que o resultado agora se parece. Para a spec, tente: "Quero um app de lista de tarefas. Me entreviste até você conseguir escrever a especificação" e responda às perguntas que ele fizer.

### Com código

Vamos escrever um `DESIGN.md` completo para o app de tarefas e validá-lo com um script. O arquivo segue o formato do Google Labs; os valores são exemplos. [1]

```markdown
---
version: alpha
name: Lista de Tarefas
description: App simples de tarefas, calmo e com muito espaço em branco.
colors:
  primary: "#2F5D50"
  on-primary: "#FFFFFF"
  surface: "#FAF7F2"
  text: "#1A1C1E"
  danger: "#B8422E"
typography:
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  h1:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.2
spacing:
  base: 8px
  md: 16px
rounded:
  md: 8px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: 12px
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
---

## Overview
Visual calmo e simples.

## Colors
Um único tom de destaque (primary). O vermelho aparece só em erros e exclusão.

## Components
Botão principal: fundo primary, texto branco, cantos md.

## Do's and Don'ts
- Faça: use sempre os tokens acima.
- Não faça: criar cores novas sem atualizar este arquivo.
```

O projeto do Google Labs traz uma CLI própria (`npx @google/design.md lint DESIGN.md`) que valida o arquivo, aponta referências quebradas e checa contraste WCAG, e outro comando, `diff`, que compara duas versões. [2]

> ⚠ Precisa instalar pacotes npm. Comando conferido com o README oficial, mas não executado.

Para ver o mecanismo, use um validador minúsculo em Python (com a biblioteca `pyyaml`) que faz três coisas: separa o front matter do corpo, confere se toda referência `{caminho.do.token}` existe e calcula o contraste entre texto e fundo de cada componente com a fórmula do W3C. É uma imitação, bem menor que a CLI oficial.

```python
import re, sys
import yaml

texto = open(sys.argv[1], encoding="utf-8").read()
# 1) separa o front matter (entre as duas linhas "---") do corpo em Markdown
m = re.match(r"---\n(.*?)\n---\n(.*)", texto, re.S)
tokens, corpo = yaml.safe_load(m.group(1)), m.group(2)
print("seções (##):", re.findall(r"^## (.+)$", corpo, re.M))

# 2) resolve referências {caminho.do.token}
def buscar(caminho):
    no = tokens
    for parte in caminho.split("."):
        no = no[parte]
    return no

for comp, props in tokens["components"].items():
    for prop, valor in props.items():
        r = re.fullmatch(r"\{(.+)\}", str(valor))
        if r:
            try:
                buscar(r.group(1))
            except KeyError:
                print("REFERÊNCIA QUEBRADA:", comp, prop, valor)

# 3) contraste WCAG entre texto e fundo de cada componente
def lum(hexa):
    c = [int(hexa[i:i+2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

def cor(ref):
    return buscar(re.fullmatch(r"\{(.+)\}", ref).group(1))

for comp, props in tokens["components"].items():
    if "backgroundColor" in props and "textColor" in props:
        a, b = lum(cor(props["backgroundColor"])), lum(cor(props["textColor"]))
        razao = (max(a, b) + 0.05) / (min(a, b) + 0.05)
        print(f"{comp}: contraste {razao:.2f}:1 -> {'passa' if razao >= 4.5 else 'FALHA'} no AA")
```

(O trecho acima é a versão enxuta: não tem proteção para o caso de a referência quebrada ser justamente a cor.) Saída real no arquivo acima:

```
seções (##): ['Overview', 'Colors', 'Components', "Do's and Don'ts"]
button-primary: contraste 7.49:1 -> passa no AA (mínimo 4,5:1)
button-danger: contraste 5.44:1 -> passa no AA (mínimo 4,5:1)
```

Para provocar um erro, troque `{colors.danger}` por `{colors.perigo}` (um token que não existe). O validador responde:

```
REFERÊNCIA QUEBRADA: button-danger backgroundColor {colors.perigo}
button-primary: contraste 7.49:1 -> passa no AA (mínimo 4,5:1)
```

É exatamente esse tipo de erro silencioso que faz um agente "inventar" uma cor: <mark>com a referência quebrada, ele não sabe qual vermelho usar</mark>.

Agora a spec, em `docs/specs/lista-tarefas.md` (esqueleto):

```markdown
# Spec: lista de tarefas
## Objetivo
Permitir criar, concluir e apagar tarefas.
## Requisitos
1. Adicionar tarefa com título (máx. 100 caracteres).
2. Marcar como concluída; tarefas concluídas ficam riscadas.
3. Apagar tarefa com confirmação.
## Casos de borda
- Título vazio é recusado com mensagem.
- Lista vazia mostra um texto de orientação.
## Fora do escopo
- Contas de usuário, sincronização.
## Pronto quando
- `pnpm test` passa e a tela segue o DESIGN.md.
```

E o pedido que junta tudo, numa sessão nova: `Implemente docs/specs/lista-tarefas.md seguindo o DESIGN.md. Rode os testes e mostre a saída.` Esse é o padrão "spec em arquivo, sessão limpa" descrito na documentação.

## Decisões e trade-offs

- **Vale a pena?** Em projeto com interface, quase sempre, e custa pouco. Em script ou API sem tela, o `DESIGN.md` não ajuda; a spec continua útil.
- **Formato oficial ou o seu?** O formato do Google Labs está em alpha e pode mudar. Se mudar, o que fica é a ideia: valores exatos num lugar só, mais a razão deles em prosa. Use o formato se valorizar a CLI de validação; senão, um arquivo próprio e curto serve. [1]
- **Import ou menção no prompt?** Import (`@DESIGN.md` no `CLAUDE.md`) garante que o agente sempre sabe, mas gasta contexto em toda sessão. Para arquivos grandes, prefira regra com `paths` ou um pedido explícito.
- **Spec grande ou pequena?** Uma por funcionalidade. Spec de 20 páginas ninguém lê, nem o agente.
- **Onde fica a verdade?** Se o código e o `DESIGN.md` divergirem, corrija um dos dois: <mark>um arquivo desatualizado é pior que nenhum, porque o agente confia nele</mark>. O `/doctor prompt-audit` aponta, entre outras coisas, referências a arquivos que não existem.
- **Spec não é trava.** Ela vira contexto, como o `CLAUDE.md`. <mark>O que precisa ser garantido (testes passando, build verde) deve ser verificado por comando</mark>. [3]

## Erros comuns

- Guia visual com adjetivos ("moderno, limpo") e sem valores. Adjetivos vão na prosa; valores vão nos tokens.
- Declarar a mesma chave de nível superior duas vezes (dois blocos `colors`) ou dois títulos `## Colors`: a especificação rejeita o arquivo.
- Referência de token quebrada, como a `{colors.perigo}` do exemplo.
- Cores com contraste insuficiente: verifique o 4,5:1 do WCAG para texto normal.
- Spec sem casos de borda e sem "fora do escopo": o agente amplia ou encurta por conta própria.
- Pedir para construir na mesma sessão da entrevista. A documentação recomenda sessão nova, com contexto limpo, para construir a partir da spec.
- Esquecer de apontar o arquivo no `CLAUDE.md` ou no prompt: se ninguém referencia, o agente pode nem ler.
- Deixar o `DESIGN.md` envelhecer quando o visual muda.

## Resumo para fixar

- `DESIGN.md` = tokens em YAML (os valores que valem) + prosa em Markdown (o porquê). Formato do Google Labs, em alpha. Não é recurso do Claude Code.
- Cada token é referenciado como `{grupo.nome}`; referência quebrada é erro. As seções têm ordem fixa e não podem se repetir.
- O agente só usa o arquivo se você o apontar: no prompt, por import no `CLAUDE.md` (carrega sempre) ou por regra com `paths`.
- Spec = objetivo, requisitos numerados, casos de borda, fora do escopo e "pronto quando".
- Processo oficial: o Claude entrevista você e grava a spec; uma sessão nova constrói; um revisor compara com a spec.
- Valide o que dá para validar (referências, contraste, testes) em vez de confiar na leitura.

## Para ir além

- **Unidades e referências.** Dimensões usam `px`, `em` ou `rem`; durações usam `ms`. No grupo `components`, uma referência pode apontar para um conjunto inteiro, como `{typography.body}` [1].
- **Propriedades de componente.** As válidas são `backgroundColor`, `textColor`, `typography`, `rounded`, `padding`, `size`, `height` e `width` [1].
- **Ordem das seções.** Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Motion, Voice & Content Strategy, Components, Do's and Don'ts. Uma seção desconhecida (`## Iconography`) é preservada sem erro [1].
- **Referências externas.** Uma barra inicial ou um caminho que saia da pasta do `DESIGN.md` é erro [1].
- **Exemplos de "Do's and Don'ts".** A especificação cita "use a cor primária só na ação mais importante de cada tela" e "mantenha contraste WCAG AA (4,5:1 para texto normal)" [1][5].
- **CLI oficial.** `npx @google/design.md lint DESIGN.md` valida o arquivo, aponta referências quebradas e checa contraste; `diff` compara duas versões [2].

## Como estudar

1. Leia a especificação do formato e o README.
2. Escreva um `DESIGN.md` para um projeto seu, com pelo menos `colors`, `typography`, `rounded` e `components`. Rode `npx @google/design.md lint DESIGN.md` ou o validador acima. Esperado: nenhum erro de referência e contraste acima de 4,5:1.
3. Peça ao Claude: "crie uma tela de login seguindo o DESIGN.md" e depois, numa sessão limpa, peça a mesma tela sem o arquivo. Compare cores e fontes.
4. Use a técnica da entrevista para gerar uma spec de uma funcionalidade pequena e construa a partir dela numa sessão nova.

## Vídeos para estudar

- **"design.md GitHub Install: Google Labs Standard for AI Design Systems MCP and Tailwind"**, canal Alex Hitt, cerca de 8 minutos, em inglês. Pelo título, mostra a instalação do projeto `design.md` do Google Labs e o uso com MCP e Tailwind. https://www.youtube.com/watch?v=UM6blERUnO8
- **"DESIGN.md vs. MCP: Which One Your Agent Actually Needs"**, canal Headway, cerca de 40 minutos, em inglês. Pelo título, compara o `DESIGN.md` com MCP como formas de dar contexto de design a um agente; serve para quem quer entender quando cada um se aplica. https://www.youtube.com/watch?v=lNAG_ezUzAI

## Conecta com

- [Visão geral da etapa](00-visao-geral.md): onde `DESIGN.md` e specs entram na ordem de montagem.
- [CLAUDE.md e AGENTS.md](01-claude-md-e-agents-md.md): como apontar o `DESIGN.md` com `@` e quando isso pesa no contexto.
- [Estrutura do projeto](03-estrutura-do-projeto.md): onde guardar `DESIGN.md` e `docs/specs/`.
- [Fluxo de trabalho](04-fluxo-de-trabalho.md): spec, plano, implementação e verificação em sequência.
- [Skills, subagentes e hooks](05-skills-subagentes-e-hooks.md): o revisor de spec é um subagente.

## Fontes

1. "DESIGN.md Format Specification" (alpha), Google Labs, repositório `google-labs-code/design.md`. https://raw.githubusercontent.com/google-labs-code/design.md/main/docs/spec.md
2. README do projeto `design.md`, Google Labs (licença Apache 2.0; CLI com `lint` e `diff`). https://github.com/google-labs-code/design.md
3. "Best practices for Claude Code", Anthropic (seções "Write a specific prompt", "Keep CLAUDE.md short" e "Give Claude a check to run"). https://code.claude.com/docs/en/best-practices
4. "How Claude remembers your project", Anthropic (imports com `@`, regras com `paths`, `/doctor prompt-audit`). https://code.claude.com/docs/en/memory
5. "Web Content Accessibility Guidelines (WCAG) 2.2", W3C (contraste mínimo de 4,5:1 e fórmula de luminância). https://www.w3.org/TR/WCAG22/
6. "Design Tokens Format Module", Design Tokens Community Group (citado pela especificação como inspiração para os tokens). https://www.designtokens.org/tr/2025.10/format/
