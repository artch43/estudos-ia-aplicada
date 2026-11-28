# Site "Estudos de IA aplicada" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Site estático que lista as 8 etapas e seus tópicos e mostra cada tópico como uma página de blocos empilhados, gerado a partir de `conteudo/`.

**Architecture:** Projeto Astro na raiz do repositório. Uma content collection lê `conteudo/*/[0-9]*.md`. Dois plugins rehype transformam o Markdown renderizado: um agrupa cada `<h2>` e o que vem depois dele num `<section class="bloco">`, e outro reescreve os links relativos `.md` para URLs do site. Uma camada `src/lib/roadmap.ts` monta etapas, tópicos, projeto prático e anterior/próximo para as páginas.

**Tech Stack:** Astro (última estável), TypeScript, Vitest, `@fontsource/onest`, `@fontsource/jetbrains-mono`, `github-slugger`, `unist-util-visit`; deploy por GitHub Actions (`withastro/action`) no GitHub Pages.

**Spec:** `design.md` (tokens, layout, seção "Decisões") + `conteudo/_guia-de-escrita.md` (formato dos arquivos).

## Global Constraints

- Nome do site: **Estudos de IA aplicada** (header e `<title>`: `"<Título da página> · Estudos de IA aplicada"`; home só o nome).
- Cores, fontes, raios, larguras: exatamente os tokens de `design.md` → "Tokens". Acento **só dourado** `#C9A96E`; sem cores por etapa.
- Blocos do tópico **todos abertos**; sem sanfona, sem JS no cliente.
- Rodapé em todas as páginas: crédito `Baseado no roadmap de IA aplicada de ganeko.dev` com link para `https://ganeko.dev/roadmaps`, e a linha `Conteúdo pesquisado e escrito com ajuda de IA, com fontes citadas.`
- A home repete o crédito numa linha abaixo do H1.
- Não usar nome, foto, logo ou marca do Ganeko além do crédito.
- `site: 'https://artch43.github.io'`, `base: '/estudos-ia-aplicada'`. Todo link interno passa por `import.meta.env.BASE_URL`.
- Esquema de URL: `<base>/` (home), `<base>/<pasta-etapa>/` (visão geral, de `00-visao-geral.md`), `<base>/<pasta-etapa>/<arquivo-sem-.md>/` (tópico). Ex.: `/estudos-ia-aplicada/01-fundamentos/01-tokens/`.
- Arquivos que começam com `_` em `conteudo/` nunca viram página.
- Nada é publicado (push, `gh repo create`) antes de o usuário aprovar o site rodando local (Task 6).

## Review Focus

1. **`## ` dentro de blocos de código** (os arquivos de `08-claude-code` têm exemplos de Markdown com `## Colors`, `## Overview`…): não podem virar blocos novos. O agrupamento atua no HTML renderizado, onde código é `<pre>`. Teste na Task 2.
2. **Base path**: todo link e asset precisa funcionar em `/estudos-ia-aplicada/`. O verificador de links da Task 5 roda sobre `dist/` com a base.
3. **Links cruzados escritos pelos agentes** apontam para arquivos que podem não existir ou ter `#âncora`. O build tem que falhar com a lista dos quebrados (Task 5), e não gerar 404 silencioso.
4. **Código e tabelas longos no celular** (largura 375px): rolagem horizontal dentro do bloco, sem a página inteira transbordar. Verificado por screenshot na Task 4.
5. **Âncora do projeto prático com acento** ("Projeto prático: RAG de…"): o link do bloco dourado precisa usar o mesmo slug que o Astro gera no `<h2>` (github-slugger). Teste na Task 3.

---

### Task 1: Projeto Astro, estilos base e layout

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, `src/styles/global.css`, `src/layouts/Base.astro`, `src/pages/index.astro` (placeholder), `vitest.config.ts`
- Test: `npm run build`

**Interfaces:**
- Produces: `Base.astro` com props `{ titulo?: string; descricao?: string }` e um `<slot/>`; variáveis CSS `--bg --surface --edge --edge-strong --ink --ink-soft --muted --gold --gold-bg`; classes `.container` (1120px), `.leitura` (720px).

- [ ] **Step 1:** `git init` na raiz; criar o projeto Astro com template mínimo e TypeScript strict, sem sobrescrever `conteudo/`, `design.md`, `docs/`. `.gitignore`: `node_modules/`, `dist/`, `.astro/`, `.DS_Store`.
- [ ] **Step 2:** Instalar `@fontsource/onest` (pesos 400, 600) e `@fontsource/jetbrains-mono` (400, 500), `vitest`, `github-slugger`, `unist-util-visit`, `@types/hast`.
- [ ] **Step 3:** `astro.config.mjs`: `site`, `base` e `trailingSlash: 'always'` das Global Constraints; `markdown.shikiConfig.theme: 'github-dark-dimmed'`.
- [ ] **Step 4:** `global.css` com todos os tokens e a escala tipográfica de `design.md`; foco visível `outline: 2px solid var(--gold)`; `@media (prefers-reduced-motion: reduce)` zerando transições; `pre { overflow-x: auto }`; tabelas dentro de um wrapper com `overflow-x: auto`.
- [ ] **Step 5:** `Base.astro`: `<html lang="pt-BR">`, barra superior (nome do site à esquerda linkando para a home, divisória 1px `--edge`), `<main>`, rodapé com as duas linhas exatas das Global Constraints.
- [ ] **Step 6:** Run `npm run build`. Expected: build sem erros, `dist/index.html` contém `Estudos de IA aplicada` e `ganeko.dev/roadmaps`.
- [ ] **Step 7:** Commit `chore: projeto Astro com layout e tokens de design`.

### Task 2: Plugins rehype (blocos e links)

**Files:**
- Create: `src/lib/rehype-blocos.ts`, `src/lib/links.ts`, `src/lib/rehype-links.ts`
- Modify: `astro.config.mjs` (registrar os dois plugins em `markdown.rehypePlugins`)
- Test: `tests/rehype-blocos.test.ts`, `tests/links.test.ts`

**Interfaces:**
- Produces: `rehypeBlocos(): (tree: Root) => void`: agrupa os filhos de topo da raiz em `<section class="bloco" aria-labelledby="<id do h2>">`, começando em cada `<h2>`. O conteúdo antes do primeiro `h2`, se houver, vira um bloco sem título.
- Produces: `mdHrefParaUrl(href: string, arquivoOrigem: string, base: string): string | null`. Recebe `arquivoOrigem` relativo a `conteudo/` (ex.: `02-rag/01-chunking.md`). Devolve `null` para links não relativos (http, mailto, `#…` puro) e para links que não terminam em `.md`.
- Produces: `rehypeLinks(opts: { base: string })`: aplica `mdHrefParaUrl` em todo `<a href>`, usando `file.path` para descobrir `arquivoOrigem`.

- [ ] **Step 1: Testes que falham**

```ts
// tests/links.test.ts
expect(mdHrefParaUrl('../02-rag/01-chunking.md', '01-fundamentos/08-embeddings.md', '/estudos-ia-aplicada'))
  .toBe('/estudos-ia-aplicada/02-rag/01-chunking/');
expect(mdHrefParaUrl('./02-temperatura-e-top-p.md#exemplo', '01-fundamentos/01-tokens.md', '/b'))
  .toBe('/b/01-fundamentos/02-temperatura-e-top-p/#exemplo');
expect(mdHrefParaUrl('../03-agentes/00-visao-geral.md', '02-rag/07-citacoes.md', '/b')).toBe('/b/03-agentes/');
expect(mdHrefParaUrl('https://docs.claude.com/x.md', '01-fundamentos/01-tokens.md', '/b')).toBeNull();
expect(mdHrefParaUrl('#fontes', '01-fundamentos/01-tokens.md', '/b')).toBeNull();
```

```ts
// tests/rehype-blocos.test.ts — processa markdown com unified+remark-parse+remark-rehype+rehypeBlocos
// entrada: "## A\n\ntexto\n\n```md\n## Falso\n```\n\n## B\n\nmais"
// espera: exatamente 2 <section class="bloco">; o primeiro contém o <pre> com "## Falso"; o segundo começa no h2 "B"
```

- [ ] **Step 2:** Run `npx vitest run`. Expected: FAIL (módulos inexistentes).
- [ ] **Step 3:** Implementar os três módulos com as assinaturas acima. Os `id` dos `h2` vêm do Astro; `rehypeBlocos` precisa rodar depois de `rehypeHeadingIds` (Astro roda os ids antes dos plugins do usuário; confirme na doc da versão instalada).
- [ ] **Step 4:** Run `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: blocos por seção e reescrita de links .md`.

### Task 3: Collection e camada de dados do roadmap

**Files:**
- Create: `src/content.config.ts`, `src/lib/roadmap.ts`
- Test: `tests/roadmap.test.ts`

**Interfaces:**
- Produces: collection `conteudo`: `glob({ base: './conteudo', pattern: '*/[0-9]*.md' })`; schema `{ titulo: string; etapa: string; ordem: number; resumo: string; tempo_leitura?: string; atualizado_em?: string }` (`atualizado_em` aceita string ou Date do YAML e vira string).
- Produces (funções puras, testáveis sem Astro, recebem a lista de entradas):
  - `type Entrada = { id: string; data: {...schema}; body: string }`; o `id` é o caminho sem `.md`, ex.: `01-fundamentos/01-tokens`. Confirme o formato do id do glob loader e normalize se for diferente.
  - `montarEtapas(entradas: Entrada[]): Etapa[]`
  - `type Etapa = { pasta: string; numero: string; nome: string; visaoGeral: Entrada; topicos: Entrada[]; projeto: { titulo: string; ancora: string } | null }`. `numero` e `nome` vêm de `etapa: "02 · RAG"`; `topicos` ficam ordenados por `ordem` e não incluem o 00.
  - `extrairProjeto(body: string): { titulo: string; ancora: string } | null`: primeiro `## Projeto prático: X` fora de blocos de código. `titulo` = `X`; `ancora` = `github-slugger` do texto inteiro do heading.
  - `vizinhos(etapas: Etapa[], id: string): { anterior: Entrada | null; proximo: Entrada | null }`: ordem global (etapa, depois tópico); atravessa etapas; ignora visões gerais.
  - `urlDe(e: Entrada, base: string): string`: segue o esquema de URL das Global Constraints.

- [ ] **Step 1: Testes que falham** (fixtures mínimas em memória)

```ts
expect(montarEtapas(fx).map(e => e.pasta)).toEqual(['01-fundamentos', '02-rag']);
expect(montarEtapas(fx)[1]).toMatchObject({ numero: '02', nome: 'RAG' });
expect(extrairProjeto('## Projeto prático: RAG de uma base de conhecimento\n'))
  .toEqual({ titulo: 'RAG de uma base de conhecimento', ancora: 'projeto-prático-rag-de-uma-base-de-conhecimento' });
expect(extrairProjeto('```md\n## Projeto prático: falso\n```')).toBeNull();
expect(vizinhos(etapas, '01-fundamentos/08-embeddings').proximo?.id).toBe('02-rag/01-chunking');
expect(vizinhos(etapas, '01-fundamentos/01-tokens').anterior).toBeNull();
expect(urlDe(visaoGeralRag, '/b')).toBe('/b/02-rag/');
```

- [ ] **Step 2:** Run `npx vitest run tests/roadmap.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implementar `src/lib/roadmap.ts` e `src/content.config.ts`.
- [ ] **Step 4:** Run `npx vitest run`. Expected: PASS. Run `npx astro sync`. Expected: sem erros de schema nos 52 arquivos. Se algum frontmatter falhar, corrija o arquivo de conteúdo, não o schema.
- [ ] **Step 5:** Commit `feat: collection de conteúdo e modelo das etapas`.

### Task 4: Páginas (home, visão geral, tópico)

**Files:**
- Create: `src/pages/index.astro` (substitui o placeholder), `src/pages/[etapa]/index.astro`, `src/pages/[etapa]/[topico].astro`, `src/components/BlocoTopico.astro`, `src/components/BlocoProjeto.astro`
- Test: `npm run build` + screenshots

**Interfaces:**
- Consumes: `montarEtapas`, `vizinhos`, `urlDe` (Task 3); `Base.astro` (Task 1); HTML já em blocos (Task 2).

- [ ] **Step 1:** Home, conforme `design.md` → "Página inicial": H1 `Estudos de IA aplicada`, linha de crédito, e para cada etapa: rótulo mono `NN NOME →` linkando para a visão geral; grade 2 colunas (1 abaixo de 720px) de `BlocoTopico` (título + `resumo` em `--muted` + `→`; o bloco inteiro é o link); `BlocoProjeto` dourado se `projeto` não for nulo, linkando para `urlDe(visaoGeral)#ancora`.
- [ ] **Step 2:** `[etapa]/index.astro`: `getStaticPaths` com uma rota por etapa. Mostra "← Roadmap", rótulo da etapa, H1 = `titulo`, `resumo`, o conteúdo em blocos e, no fim, a lista dos tópicos da etapa.
- [ ] **Step 3:** `[etapa]/[topico].astro`: uma rota por tópico. Cabeçalho conforme `design.md` → "Página do tópico" (voltar, etapa, H1, `resumo · tempo_leitura`), `<Content/>` dentro de `.leitura`, e anterior/próximo no fim.
- [ ] **Step 4:** CSS dos blocos: `.bloco` com borda 1px `--edge`, raio 4px, padding 24px, 12px entre blocos; `.bloco > h2` vira rótulo mono 12px MAIÚSCULAS em `--muted`.
- [ ] **Step 5:** Run `npm run build`. Expected: 1 home + 8 visões gerais + 44 tópicos = 53 páginas HTML em `dist/`.
- [ ] **Step 6:** `npm run preview` e screenshots (Playwright) da home, de `01-fundamentos/01-tokens/` e de `08-claude-code/02-design-md/`, em 1440px e em 375px. Expected:
  - visual conforme `design.md`;
  - em 375px, sem rolagem horizontal da página (`document.documentElement.scrollWidth <= 375`);
  - o tópico design-md não tem blocos "COLORS" nem "OVERVIEW" soltos.
- [ ] **Step 7:** Commit `feat: páginas da home, etapas e tópicos`.

### Task 5: Verificador de links e revisão do conteúdo

**Files:**
- Create: `scripts/checar-links.mjs`
- Modify: `package.json` (`"check": "astro build && node scripts/checar-links.mjs"`), arquivos em `conteudo/` conforme necessário

**Interfaces:**
- Produces: `node scripts/checar-links.mjs` percorre `dist/**/*.html`. Para todo `href` interno que começa com a base, verifica se o arquivo correspondente existe em `dist/` e, quando houver `#âncora`, se existe um elemento com esse `id`. Termina com código 1 e lista `página → href` quando algum link quebra.

- [ ] **Step 1:** Escrever o script e rodar `npm run check`. Expected: provavelmente FAIL com a lista de links cruzados quebrados.
- [ ] **Step 2:** Corrigir cada link quebrado no Markdown, apontando para o arquivo certo ou removendo o link. Run `npm run check`. Expected: PASS, 0 quebrados.
- [ ] **Step 3:** Revisar os pontos que os agentes marcaram como não verificados e corrigir ou suavizar o texto conforme a fonte oficial:
  - Postgres FTS, BM25 e `pg_search` (02-rag/06);
  - Whisper `segments` (02-rag/04);
  - campos de Citations no SDK Python (02-rag/07);
  - `streamText`/`useChat` (05/02);
  - Promptfoo action com `ANTHROPIC_API_KEY` (04/03);
  - Presidio com CPF (06/04);
  - `content[-1]` no classificador (05/01).
- [ ] **Step 4:** Rodar os exemplos de código que dá para rodar sem chave de API, só a parte local (tiktoken, cálculo de métricas de 04-evals/04, splitters). Corrigir o que falhar.
- [ ] **Step 5:** Commit `fix: links cruzados e revisão do conteúdo`.

### Task 6: Aprovação local e publicação no GitHub Pages

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md`

- [ ] **Step 1:** `npm run preview` e mandar o link local ao usuário. **Parar e esperar a aprovação.**
- [ ] **Step 2 (só após aprovação):** workflow com `withastro/action` + `actions/deploy-pages`, disparado em push na `main`. README curto: o que é o site, crédito, como rodar e como adicionar um tópico.
- [ ] **Step 3:** `gh repo create estudos-ia-aplicada --public --source . --push`; ativar Pages com fonte "GitHub Actions" (`gh api -X POST repos/artch43/estudos-ia-aplicada/pages -f build_type=workflow`).
- [ ] **Step 4:** Esperar o workflow (`gh run watch`). Expected: sucesso, e `https://artch43.github.io/estudos-ia-aplicada/` responde 200 com o H1 certo.
- [ ] **Step 5:** Commit e push do que faltar. Passar a URL ao usuário.
