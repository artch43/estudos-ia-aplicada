import type { Element, ElementContent, Root } from 'hast';

function bloco(filhos: ElementContent[], idTitulo?: string): Element {
  return {
    type: 'element',
    tagName: 'section',
    properties: {
      className: ['bloco'],
      ...(idTitulo ? { 'aria-labelledby': idTitulo } : {}),
    },
    children: filhos,
  };
}

const soEspaco = (n: ElementContent) => n.type === 'text' && n.value.trim() === '';

/** Agrupa os filhos de topo da raiz em `<section class="bloco">`, começando em cada `<h2>`. */
export function rehypeBlocos() {
  return (tree: Root) => {
    const grupos: { id?: string; filhos: ElementContent[] }[] = [];
    let atual: { id?: string; filhos: ElementContent[] } | null = null;

    for (const no of tree.children as ElementContent[]) {
      if (no.type === 'element' && no.tagName === 'h2') {
        const id = no.properties?.id;
        atual = { id: typeof id === 'string' ? id : undefined, filhos: [no] };
        grupos.push(atual);
      } else if (atual) {
        atual.filhos.push(no);
      } else if (!soEspaco(no)) {
        atual = { filhos: [no] };
        grupos.push(atual);
      }
    }

    tree.children = grupos.map((g) => bloco(g.filhos, g.id));
  };
}
