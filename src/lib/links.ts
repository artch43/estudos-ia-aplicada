import { posix } from 'node:path';

/**
 * Converte um href relativo para um arquivo `.md` de `conteudo/` na URL do site.
 * `arquivoOrigem` é relativo a `conteudo/` (ex.: `02-rag/01-chunking.md`).
 * Devolve `null` quando o link não deve ser reescrito.
 */
export function mdHrefParaUrl(href: string, arquivoOrigem: string, base: string): string | null {
  if (href.startsWith('#') || href.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(href)) return null;

  const corte = href.search(/[#?]/);
  const caminho = corte === -1 ? href : href.slice(0, corte);
  const resto = corte === -1 ? '' : href.slice(corte);
  if (!caminho.endsWith('.md')) return null;

  const alvo = posix.normalize(posix.join(posix.dirname(arquivoOrigem), caminho));
  if (alvo.startsWith('..')) return null;

  return urlDeId(alvo.slice(0, -'.md'.length), base) + resto;
}

/** URL de uma página a partir do id `<pasta>/<arquivo-sem-.md>`. */
export function urlDeId(id: string, base: string): string {
  const pasta = posix.dirname(id);
  const nome = posix.basename(id);
  const raiz = base.replace(/\/+$/, '');
  return nome === '00-visao-geral' ? `${raiz}/${pasta}/` : `${raiz}/${id}/`;
}
