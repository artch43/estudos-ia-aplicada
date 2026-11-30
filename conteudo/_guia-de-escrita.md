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
1. `## Em um parágrafo` — a ideia central em um parágrafo curto (definição + analogia).
2. `## Por que isso importa` — o problema real que o tema resolve; um exemplo concreto.
3. `## Como funciona` — a explicação de verdade, com subtítulos `###` quando ajudar. Pode ter diagrama em texto, tabela, fórmula simples.
4. `## Na prática` — duas subseções: `### Sem código` (o que qualquer pessoa faz sem programar para ver o conceito, e o que observar) e `### Com código`: exemplo de código curto e funcional (Python ou TypeScript), comentado em português. Use APIs e nomes de modelo atuais (verifique na documentação oficial; ex.: Claude `claude-sonnet-5-5`, `claude-haiku-5-5`, `claude-opus-5-5`). Se o tema não tiver código natural, use um exemplo passo a passo.
5. `## Decisões e trade-offs` — quando usar, quando não usar, valores típicos (tamanho de chunk, k, temperatura…), alternativas.
6. `## Erros comuns` — lista de armadilhas reais.
7. `## Resumo para fixar` — 4–6 bullets com as ideias que o leitor precisa lembrar (sem repetir Erros comuns).
7b. `## Para ir além` — 3–6 itens com os detalhes avançados (números de benchmarks, siglas de nicho, listas exaustivas de opções) que ficaram fora do texto principal.
8. `## Como estudar` — sequência curta: o que ler primeiro, um exercício pequeno para fazer (com o resultado esperado).
9. `## Vídeos para estudar` — 2–4 vídeos, cada um com: título exato, canal, duração aproximada (se souber), idioma, e uma frase dizendo o que o vídeo explica e para quem serve. Prefira vídeos em português quando houver um bom; senão, os melhores em inglês. **Todo vídeo precisa ser verificado**: confirme título e canal via `https://www.youtube.com/oembed?url=<URL>&format=json`. Vídeo não verificado não entra.
10. `## Conecta com` — links relativos para tópicos relacionados do roadmap (ex.: `[Embeddings](../01-fundamentos/08-embeddings.md)`).
11. `## Fontes` — lista numerada com título, autor/organização e URL. Inclua os links do roadmap original **e** as fontes extras que você usou. Marque com "(roadmap)" os que vieram do roadmap.

## Tom: didático e introdutório (pedido do usuário — prioridade máxima)
- Escreva para **qualquer pessoa entender**, inclusive quem nunca programou com IA. Pressuponha só curiosidade, não conhecimento prévio.
- Comece sempre pelo simples: uma **analogia do dia a dia** na seção "Em um parágrafo" ou "Por que isso importa" (ex.: tokens como "sílabas que o modelo lê"; embedding como "endereço num mapa de significados").
- Todo termo técnico é explicado em palavras simples **na primeira vez** que aparece. Nada de jargão sem explicação.
- Uma ideia por parágrafo, parágrafos curtos (2–4 frases). Exemplos concretos antes de abstrações.
- "Como funciona" vai do intuitivo para o técnico: primeiro a intuição, depois o detalhe. Fórmulas só se ajudarem, sempre explicadas em português.
- O código em "Na prática" é curto, comentado linha a linha em português, e precedido de uma frase dizendo o que ele faz e o que o leitor vai ver.
- Evite tom acadêmico. Fale com o leitor ("você").

## Profundidade (v2, revisão de 2026-11-28)
- "Como funciona" é o coração da página: explique o mecanismo **passo a passo, numerado**, com um **exemplo trabalhado** (números ou texto reais acompanhando cada passo). Depois aprofunde: variações, detalhes que um iniciante encontra na prática.
- Antecipe as dúvidas que um iniciante teria e responda no texto ("Mas e se…?").
- Onde um desenho ajudaria a entender, deixe um marcador numa linha própria: `<!-- diagrama: <id-curto> — <o que o desenho deve mostrar, em 1–2 frases> -->`. No máximo 2 por tópico. Eles serão substituídos por imagens do Figma.
- Cite pelo menos 5 fontes boas, de tipos diferentes (documentação oficial, paper ou blog técnico de referência, tutorial reconhecido).

## Regras
- Tamanho: 1800–3000 palavras por tópico. Completo, mas sem enrolação: cada parágrafo ensina algo.
- Toda afirmação técnica específica (números, preços, limites, nomes de parâmetros) precisa vir de uma fonte que você leu e que está listada em Fontes. Prefira documentação oficial e autores reconhecidos (Anthropic, OpenAI, Hugging Face, papers, Hamel Husain, Eugene Yan, Simon Willison, Chip Huyen, Pinecone Learn…).
- Não invente URL. Só liste link que você abriu ou que está no roadmap.
- Preços e limites mudam: quando citar, diga "em nov/2026" e aponte a fonte.
- Português claro e direto, frases curtas. Termos técnicos consagrados ficam em inglês (token, embedding, chunk), explicados na primeira vez.
- Não copie trechos longos de fontes; explique com suas palavras.
- Sem emojis.

## Leitura leve (revisão de 2026-11-29)
- Citações `[n]`: no máximo uma por parágrafo, no fim, só para números, citações literais, afirmações surpreendentes ou recomendações oficiais.
- Nada de notas de bastidor ("rodei", "não executei", "verificado via oEmbed"). Código que precisa de chave de API leva antes a linha: `> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.`
- Decisões, Erros comuns e Resumo não repetem as mesmas ideias.

## Grifos (revisão de 2026-11-29)
- Destaque de 5 a 8 ideias-chave por tópico com `<mark>…</mark>`, como um marca-texto: trechos de 3 a 15 palavras com a conclusão ou a regra prática, nunca um termo isolado (para isso já existe o **negrito**).
- No máximo 2 por seção, e 1 obrigatório em "Em um parágrafo". Não grife títulos, código, tabelas, links, nem as seções Resumo para fixar, Para ir além, Como estudar, Vídeos, Conecta com e Fontes. A citação [n] fica fora do grifo.
