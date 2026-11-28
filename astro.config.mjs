import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://artch43.github.io',
  base: '/estudos-ia-aplicada',
  trailingSlash: 'always',
  markdown: {
    shikiConfig: { theme: 'github-dark-dimmed' },
  },
});
