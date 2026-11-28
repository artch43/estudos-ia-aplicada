import { describe, expect, it } from 'vitest';
import { mdHrefParaUrl } from '../src/lib/links';

describe('mdHrefParaUrl', () => {
  it('resolve link entre etapas', () => {
    expect(mdHrefParaUrl('../02-rag/01-chunking.md', '01-fundamentos/08-embeddings.md', '/estudos-ia-aplicada'))
      .toBe('/estudos-ia-aplicada/02-rag/01-chunking/');
  });
  it('preserva âncora', () => {
    expect(mdHrefParaUrl('./02-temperatura-e-top-p.md#exemplo', '01-fundamentos/01-tokens.md', '/b'))
      .toBe('/b/01-fundamentos/02-temperatura-e-top-p/#exemplo');
  });
  it('visão geral vira a URL da etapa', () => {
    expect(mdHrefParaUrl('../03-agentes/00-visao-geral.md', '02-rag/07-citacoes.md', '/b')).toBe('/b/03-agentes/');
  });
  it('ignora links externos e âncoras puras', () => {
    expect(mdHrefParaUrl('https://docs.claude.com/x.md', '01-fundamentos/01-tokens.md', '/b')).toBeNull();
    expect(mdHrefParaUrl('#fontes', '01-fundamentos/01-tokens.md', '/b')).toBeNull();
    expect(mdHrefParaUrl('mailto:a@b.c', '01-fundamentos/01-tokens.md', '/b')).toBeNull();
  });
  it('ignora links que não terminam em .md', () => {
    expect(mdHrefParaUrl('../02-rag/', '01-fundamentos/01-tokens.md', '/b')).toBeNull();
  });
});
