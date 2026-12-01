import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const conteudo = defineCollection({
  loader: glob({ base: './conteudo', pattern: '{[0-9]*/[0-9]*.md,system-design/[0-9]*/[0-9]*.md}' }),
  schema: z.object({
    titulo: z.string(),
    etapa: z.string(),
    ordem: z.number(),
    resumo: z.string(),
    tempo_leitura: z.string().optional(),
    /** Vídeo do tópico, relativo a `public/` (ex.: `videos/01-fundamentos/tokens.mp4`); o pôster é o mesmo nome em .jpg. */
    video: z.string().optional(),
    atualizado_em: z.union([z.string(), z.date()]).transform((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v)).optional(),
  }),
});

export const collections = { conteudo };
