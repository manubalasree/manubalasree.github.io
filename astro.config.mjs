import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';

const scrollableTables = {
  name: 'scrollable-tables',
  element: {
    filter: ['table'],
    visit(node, context) {
      context.wrapNode(node, {
        type: 'element',
        tagName: 'div',
        properties: {
          className: ['table-scroll'],
          tabIndex: 0,
          role: 'region',
          ariaLabel: 'Scrollable table',
        },
        children: [],
      });
    },
  },
};

export default defineConfig({
  site: 'https://blog.virtmicro.com',
  trailingSlash: 'always',
  image: { layout: 'constrained' },
  markdown: {
    processor: satteri({ hastPlugins: [scrollableTables] }),
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
    },
  },
});
