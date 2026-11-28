# Estudos de IA aplicada

Site didático para quem está começando a estudar IA aplicada: o que são modelos de linguagem, como buscar informação com RAG, agentes, avaliação, custo, segurança e produção. Cada tópico explica a ideia com analogias do dia a dia, mostra um exemplo de código curto e lista as fontes usadas.

Baseado no roadmap de IA aplicada de [ganeko.dev](https://ganeko.dev/roadmaps).

> Conteúdo pesquisado e escrito com ajuda de IA, com fontes citadas.

## Como rodar

Você precisa do Node.js (versão 24 ou superior).

```bash
npm install        # instala as dependências
npm run dev        # sobe o site local para visualizar as mudanças
npm test           # roda os testes
npm run check      # gera o site e verifica se há links internos quebrados
```

## Como adicionar um tópico

1. Crie um arquivo `conteudo/<pasta-etapa>/<NN-slug>.md`, por exemplo `conteudo/02-rag/05-reranking.md`.
2. Siga o modelo e as regras de `conteudo/_guia-de-escrita.md`.
3. Preencha o frontmatter:

```yaml
---
titulo: Reranking
etapa: 02 · RAG
ordem: 5
resumo: Uma frase que diz o que é e por que importa.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---
```

Arquivos cujo nome começa com `_` não viram páginas.

## Publicação

Cada push na branch `main` publica o site no GitHub Pages pelo workflow em `.github/workflows/deploy.yml`.
