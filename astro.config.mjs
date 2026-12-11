import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://blog.virtmicro.com',
  trailingSlash: 'always',
  image: { layout: 'constrained' },
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
    },
  },
});
