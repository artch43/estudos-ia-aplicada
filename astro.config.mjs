import { defineConfig } from 'astro/config';
import { unified, rehypeHeadingIds } from '@astrojs/markdown-remark';
import { rehypeBlocos } from './src/lib/rehype-blocos.ts';
import { rehypeLinks } from './src/lib/rehype-links.ts';

const base = '/estudos-ia-aplicada';

export default defineConfig({
  site: 'https://artch43.github.io',
  base,
  trailingSlash: 'always',
  markdown: {
    shikiConfig: { theme: 'github-dark-dimmed' },
    // rehypeHeadingIds explícito: o Astro só injeta os ids DEPOIS dos plugins do usuário.
    processor: unified({
      rehypePlugins: [rehypeHeadingIds, rehypeBlocos, [rehypeLinks, { base }]],
    }),
  },
});
