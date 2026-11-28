import { describe, it, expect } from 'vitest';
import { montarEtapas, extrairProjeto, vizinhos, urlDe, type Entrada } from '../src/lib/roadmap';

const e = (id: string, etapa: string, ordem: number): Entrada => ({
  id,
  data: { titulo: id, etapa, ordem, resumo: 'r' },
  body: '',
});
const fx: Entrada[] = [
  e('02-rag/01-chunking', '02 · RAG', 1),
  e('01-fundamentos/08-embeddings', '01 · Fundamentos', 8),
  e('01-fundamentos/00-visao-geral', '01 · Fundamentos', 0),
  e('02-rag/00-visao-geral', '02 · RAG', 0),
  e('01-fundamentos/01-tokens', '01 · Fundamentos', 1),
  e('02-rag/02-reranking', '02 · RAG', 2),
];
fx[3].body = '## Projeto prático: RAG de uma base de conhecimento\n';

describe('roadmap', () => {
  const etapas = montarEtapas(fx);
  it('monta etapas ordenadas', () => {
    expect(etapas.map((x) => x.pasta)).toEqual(['01-fundamentos', '02-rag']);
    expect(etapas[1]).toMatchObject({ numero: '02', nome: 'RAG' });
    expect(etapas[0].topicos.map((t) => t.id)).toEqual(['01-fundamentos/01-tokens', '01-fundamentos/08-embeddings']);
    expect(etapas[0].projeto).toBeNull();
    expect(etapas[1].projeto?.titulo).toBe('RAG de uma base de conhecimento');
  });
  it('extrai projeto', () => {
    expect(extrairProjeto('## Projeto prático: RAG de uma base de conhecimento\n')).toEqual({
      titulo: 'RAG de uma base de conhecimento',
      ancora: 'projeto-prático-rag-de-uma-base-de-conhecimento',
    });
    expect(extrairProjeto('```md\n## Projeto prático: falso\n```')).toBeNull();
    expect(extrairProjeto('## Outro\n')).toBeNull();
  });
  it('vizinhos', () => {
    expect(vizinhos(etapas, '01-fundamentos/08-embeddings').proximo?.id).toBe('02-rag/01-chunking');
    expect(vizinhos(etapas, '02-rag/01-chunking').anterior?.id).toBe('01-fundamentos/08-embeddings');
    expect(vizinhos(etapas, '01-fundamentos/01-tokens').anterior).toBeNull();
    expect(vizinhos(etapas, '02-rag/02-reranking').proximo).toBeNull();
  });
  it('urlDe', () => {
    expect(urlDe(fx[3], '/b')).toBe('/b/02-rag/');
    expect(urlDe(fx[0], '/b/')).toBe('/b/02-rag/01-chunking/');
  });
});
