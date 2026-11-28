# Guia de escrita dos tópicos

Cada tópico do roadmap vira um arquivo Markdown que depois será uma página do site. O site é **expositivo**: o leitor chega, lê e entende o tema. Público: desenvolvedores que estão aprendendo IA aplicada, em português do Brasil.

## Arquivo
- Pasta: `conteudo/NN-etapa/` (ex.: `conteudo/02-rag/`)
- Nome: `NN-slug.md` na ordem do roadmap (ex.: `01-chunking.md`), slug em minúsculas, sem acento, com hífens.

## Frontmatter (obrigatório)
```yaml
---
titulo: Chunking
etapa: 02 · RAG
ordem: 1
resumo: Uma frase que diz o que é e por que importa.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---
```

## Estrutura da página (nesta ordem, com estes títulos)
1. `## Em uma frase` — a ideia central em 1–2 frases.
2. `## Por que isso importa` — o problema real que o tema resolve; um exemplo concreto.
3. `## Como funciona` — a explicação de verdade, com subtítulos `###` quando ajudar. Pode ter diagrama em texto, tabela, fórmula simples.
4. `## Na prática` — exemplo de código curto e funcional (Python ou TypeScript), comentado em português. Use APIs e nomes de modelo atuais (verifique na documentação oficial; ex.: Claude `claude-sonnet-5-5`, `claude-haiku-5-5`, `claude-opus-5-5`). Se o tema não tiver código natural, use um exemplo passo a passo.
5. `## Decisões e trade-offs` — quando usar, quando não usar, valores típicos (tamanho de chunk, k, temperatura…), alternativas.
6. `## Erros comuns` — lista de armadilhas reais.
7. `## Como estudar` — sequência curta: o que ler/assistir primeiro, um exercício pequeno para fazer.
8. `## Conecta com` — links relativos para tópicos relacionados do roadmap (ex.: `[Embeddings](../01-fundamentos/08-embeddings.md)`).
9. `## Fontes` — lista numerada com título, autor/organização e URL. Inclua os links do roadmap original **e** as fontes extras que você usou. Marque com "(roadmap)" os que vieram do roadmap.

## Tom: didático e introdutório (pedido do usuário — prioridade máxima)
- Escreva para **qualquer pessoa entender**, inclusive quem nunca programou com IA. Pressuponha só curiosidade, não conhecimento prévio.
- Comece sempre pelo simples: uma **analogia do dia a dia** na seção "Em uma frase" ou "Por que isso importa" (ex.: tokens como "sílabas que o modelo lê"; embedding como "endereço num mapa de significados").
- Todo termo técnico é explicado em palavras simples **na primeira vez** que aparece. Nada de jargão sem explicação.
- Uma ideia por parágrafo, parágrafos curtos (2–4 frases). Exemplos concretos antes de abstrações.
- "Como funciona" vai do intuitivo para o técnico: primeiro a intuição, depois o detalhe. Fórmulas só se ajudarem, sempre explicadas em português.
- O código em "Na prática" é curto, comentado linha a linha em português, e precedido de uma frase dizendo o que ele faz e o que o leitor vai ver.
- Evite tom acadêmico. Fale com o leitor ("você").

## Regras
- Tamanho: 900–1800 palavras por tópico. Completo, mas sem enrolação.
- Toda afirmação técnica específica (números, preços, limites, nomes de parâmetros) precisa vir de uma fonte que você leu e que está listada em Fontes. Prefira documentação oficial e autores reconhecidos (Anthropic, OpenAI, Hugging Face, papers, Hamel Husain, Eugene Yan, Simon Willison, Chip Huyen, Pinecone Learn…).
- Não invente URL. Só liste link que você abriu ou que está no roadmap.
- Preços e limites mudam: quando citar, diga "em nov/2026" e aponte a fonte.
- Português claro e direto, frases curtas. Termos técnicos consagrados ficam em inglês (token, embedding, chunk), explicados na primeira vez.
- Não copie trechos longos de fontes; explique com suas palavras.
- Sem emojis.
