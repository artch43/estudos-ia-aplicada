import { defineConfig } from 'astro/config';
import { unified, rehypeHeadingIds } from '@astrojs/markdown-remark';
import { base } from './site.config.mjs';
import { rehypeBlocos, rehypeTabelas } from './src/lib/rehype-blocos.ts';
import { rehypeLinks } from './src/lib/rehype-links.ts';


export default defineConfig({
  site: 'https://artch43.github.io',
  base,
  trailingSlash: 'always',
  markdown: {
    shikiConfig: { theme: 'github-dark-dimmed' },
    // rehypeHeadingIds explícito: o Astro só injeta os ids DEPOIS dos plugins do usuário.
    processor: unified({
      rehypePlugins: [rehypeHeadingIds, rehypeBlocos, rehypeTabelas, [rehypeLinks, { base }]],
    }),
  },
});
