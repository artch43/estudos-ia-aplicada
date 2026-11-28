import type { Root } from 'hast';
import { visit } from 'unist-util-visit';
import { sep } from 'node:path';
import { mdHrefParaUrl } from './links';

/** Reescreve `<a href="....md">` para a URL do site, usando o caminho do arquivo relativo a `conteudo/`. */
export function rehypeLinks({ base }: { base: string }) {
  return (tree: Root, file: { path?: string }) => {
    if (!file.path) return;
    const partes = file.path.split(sep);
    const i = partes.lastIndexOf('conteudo');
    if (i === -1) return;
    const arquivoOrigem = partes.slice(i + 1).join('/');

    visit(tree, 'element', (no) => {
      const href = no.properties?.href;
      if (no.tagName !== 'a' || typeof href !== 'string') return;
      const url = mdHrefParaUrl(href, arquivoOrigem, base);
      if (url) no.properties.href = url;
    });
  };
}
