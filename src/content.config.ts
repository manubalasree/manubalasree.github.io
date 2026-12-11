import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().min(1),
    date: z.union([z.iso.date(), z.date()]).transform((date) => new Date(date)),
    categories: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)),
    tags: z.array(z.string()),
    author: z.string().optional(),
    role: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});


const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({ title: z.string().min(1) }),
});
const brandKit = defineCollection({
  loader: glob({ pattern: '{README,BRAND-GUIDE}.md', base: './virtmicro-brand-kit' }),
});

export const collections = { posts, pages, brandKit };
