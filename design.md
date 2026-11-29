# design.md — Roadmap de IA aplicada (site de estudo)

> v1 — 2026-11-28. Decisões do grill-me incorporadas (ver seção "Decisões"). Aguardando aprovação final.

## Referência
Estilo inspirado em https://ganeko.dev e no roadmap embutido (https://ganeko-roadmap.yudiganeko.workers.dev). Valores abaixo medidos no site em 2026-11-28.
Seguimos a **linguagem visual** (preto, linhas finas, tipografia limpa, tabelas de tópicos). **Não** usamos nome, foto, logo ou marca do Ganeko: o site é próprio e credita o roadmap original como fonte.

## Princípios
1. **Preto e silencioso.** Fundo preto puro, texto branco, quase nada de cor. O conteúdo é o destaque.
2. **Tópicos como linhas de tabela.** Listas de tópicos são blocos retangulares com borda fina de 1px, cantos de 4px — como no roadmap.
3. **Uma cor de acento só:** dourado, usado com parcimônia (rótulos de etapa, links, "Projeto prático").
4. **Expositivo.** Sem login, sem progresso, sem animações chamativas. Hover discreto e só.

## Tokens

### Cores
| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#000000` | fundo da página |
| `--surface` | `#0C0E11` (rgb 12,14,17) | blocos/cards elevados |
| `--edge` | `#1C2026` (rgb 28,32,38) | borda padrão de blocos e divisórias |
| `--edge-strong` | `#2A2F36` (rgb 42,47,54) | borda em hover, botões |
| `--ink` | `#FFFFFF` | títulos e texto principal |
| `--ink-soft` | `#E6E8EB` | texto de corpo longo |
| `--muted` | `#A1A6AE` | descrições, navegação, metadados |
| `--gold` | `#C9A96E` | acento: rótulos, links, projeto prático |
| `--gold-bg` | `rgba(201,169,110,0.14)` | fundo de selo dourado |

Cores por etapa (opcional, só no número da etapa, como no roadmap): azul `rgb(55,103,168)`, dourado `rgb(201,169,110)`, roxo `rgb(90,75,209)`, rosa `rgb(194,59,94)`, verde `rgb(47,138,91)`, ciano `rgb(14,124,134)`, âmbar `rgb(184,122,18)` — sempre em baixa opacidade (borda 0.4, fundo 0.12).

### Tipografia
- **Texto e títulos:** Onest (Google Fonts), fallback `system-ui, sans-serif`.
- **Rótulos técnicos, números de etapa, código:** JetBrains Mono.
- Escala:
  - H1 página: 44px / 600 / letter-spacing -0.04em (32px no mobile)
  - H2 seção: 28px / 600 / -0.03em
  - Título de bloco/tópico: 15–16px / 600
  - Corpo: 16px / 400 / line-height 1.7 (leitura longa)
  - Descrição/meta: 14px / 400 / `--muted`
  - Rótulo de etapa: 12px mono, MAIÚSCULAS, letter-spacing 0.12em

### Forma e espaço
- Raio: 4px em blocos; 6px em botões.
- Borda: 1px `--edge`; hover → `--edge-strong` + fundo `--surface`.
- Largura do conteúdo: 1120px na home; 720px no texto do tópico.
- Espaçamento base 8px; entre blocos de lista 12px; entre seções 64–96px.

## Layout

### Barra superior
Linha fina no topo, nome do site à esquerda (texto simples), links à direita em 13px `--muted`. Divisória 1px `--edge` embaixo.

### Página inicial
```
Roadmap de IA aplicada                        (H1)
Resumo curto + crédito ao roadmap original    (muted)

01 FUNDAMENTOS                                 (rótulo mono, cor da etapa)
Descrição da etapa                             (muted)
┌──────────────────────┐ ┌──────────────────────┐
│ Tokens            →  │ │ Janela de contexto → │
├──────────────────────┤ ├──────────────────────┤
│ Temperatura e top-p  │ │ Alucinação           │
└──────────────────────┘ └──────────────────────┘
┌ PROJETO PRÁTICO ──────────────────────────────┐   (dourado, só nas etapas que têm)
│ RAG de uma base de conhecimento            →  │
└───────────────────────────────────────────────┘
02 RAG …
```
Tópicos em 2 colunas no desktop, 1 no mobile. Cada bloco é um link inteiro.

### Página do tópico
```
← Roadmap                         01 · FUNDAMENTOS
Tokens                                          (H1)
Resumo em uma linha · 8 min de leitura          (muted)

┌───────────────────────────────────────────────┐
│ EM UM PARÁGRAFO                                 │  (rótulo mono)
│ texto…                                        │
└───────────────────────────────────────────────┘
┌───────────────────────────────────────────────┐
│ POR QUE ISSO IMPORTA                          │
└───────────────────────────────────────────────┘
… um bloco por seção do Markdown …
┌───────────────────────────────────────────────┐
│ FONTES  1. … 2. …                             │
└───────────────────────────────────────────────┘
← Anterior: …                  Próximo: … →
```

### Código
Bloco com fundo `--surface`, borda `--edge`, JetBrains Mono 14px, destaque de sintaxe em tema escuro discreto.

## Acessibilidade
- Contraste: `--muted` sobre preto ≈ 7.9:1 (OK). Dourado sobre preto ≈ 9:1 (OK).
- Foco visível: contorno 2px `--gold`.
- Respeitar `prefers-reduced-motion`.

## Decisões (grill-me, 2026-11-28)
| Tema | Decisão |
|---|---|
| Nome do site | **Estudos de IA aplicada** |
| Home | Lista por etapa: rótulo da etapa + tópicos em blocos de 2 colunas (1 no mobile). Sem diagrama. |
| Título da etapa | Clicável → página de visão geral da etapa (`00-visao-geral.md`). |
| Projeto prático | Bloco dourado no fim da etapa → seção do projeto na visão geral. |
| Página do tópico | Blocos empilhados, **todos abertos** (um por seção do Markdown). Navegação anterior/próximo no fim. |
| Etapa extra | **08 · Claude Code** ("Começando um projeto com Claude Code") — última etapa, depois de Produção. |
| Cores | **Só dourado** como acento. Sem cores por etapa. |
| Crédito | Linha abaixo do título da home + rodapé de todas as páginas, com link para o roadmap de ganeko.dev. |
| Aviso de IA | Rodapé: "Conteúdo pesquisado e escrito com ajuda de IA, com fontes citadas." |
| Tom do conteúdo | Didático e introdutório, para qualquer pessoa (ver `conteudo/_guia-de-escrita.md`). |
| Stack | Astro, site estático gerado a partir de `conteudo/`. |
| Publicação | GitHub Pages, repositório público novo, deploy por GitHub Actions — só após aprovação do site rodando local. |
| Antes de publicar | Revisão do conteúdo: pontos não verificados, links relativos, exemplos de código executáveis. |

## Trilha System Design (2026-11-29)
| Tema | Decisão |
|---|---|
| Lugar | Trilha separada na home (seletor "IA aplicada / System Design"); URLs em `/system-design/<etapa>/<tópico>/`. URLs da trilha de IA não mudam. |
| Conteúdo | `conteudo/system-design/<etapa>/`; etapas 01 Júnior (8), 02 Pleno (10), 03 Sênior (8), 04 Estudos de caso (2: encurtador de URL, feed). |
| Profundidade | Igual à trilha de IA: ~3000 palavras, 1–2 diagramas, vídeos verificados. |
| Crédito | Trilha própria; fontes citadas em cada tópico (não vem do roadmap do Ganeko). |
