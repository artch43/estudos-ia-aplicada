import { describe, expect, it } from 'vitest';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { rehypeBlocos, rehypeTabelas } from '../src/lib/rehype-blocos';

async function render(md: string) {
  return String(
    await unified().use(remarkParse).use(remarkRehype).use(rehypeBlocos).use(rehypeStringify).process(md),
  );
}

describe('rehypeBlocos', () => {
  it('agrupa por h2 sem tratar ## dentro de código como seção', async () => {
    const html = await render('## A\n\ntexto\n\n```md\n## Falso\n```\n\n## B\n\nmais');
    expect(html.match(/<section class="bloco"/g)).toHaveLength(2);
    const [primeiro, segundo] = html.split('</section>');
    expect(primeiro).toContain('<pre>');
    expect(primeiro).toContain('## Falso');
    expect(segundo).toMatch(/^\s*<section class="bloco"[^>]*>\s*<h2>B<\/h2>/);
  });
  it('conteúdo antes do primeiro h2 vira bloco sem título', async () => {
    const html = await render('intro\n\n## A\n\nx');
    expect(html.match(/<section class="bloco"/g)).toHaveLength(2);
    expect(html.startsWith('<section class="bloco"><p>intro</p>')).toBe(true);
  });
  it('usa o id do h2 em aria-labelledby quando existe', async () => {
    const html = String(
      await unified().use(remarkParse).use(remarkRehype)
        .use(() => (t: any) => { t.children.find((n: any) => n.tagName === 'h2').properties.id = 'a'; })
        .use(rehypeBlocos).use(rehypeStringify).process('## A\n\nx'),
    );
    expect(html).toContain('aria-labelledby="a"');
  });
  it('ignora comentários como espaço (não cria bloco vazio)', async () => {
    const html = await render('<!-- nota -->\n\n## A\n\nx');
    expect(html.match(/<section class="bloco"/g)).toHaveLength(1);
  });
  it('envolve tabelas no wrapper rolável e focável', async () => {
    const html = String(
      await unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeBlocos).use(rehypeTabelas).use(rehypeStringify)
        .process('## A\n\n| a | b |\n|---|---|\n| 1 | 2 |'),
    );
    expect(html).toMatch(/<div class="tabela-wrapper"[^>]*tabindex="0"[^>]*role="region"[^>]*><table>/);
    expect(html).toContain('</table></div>');
  });
});
