# Reusing the VirtMicro blog design

Use this as a starting point for a Markdown blog served from the root of a domain. Astro turns content, templates and styles into static files in `dist/`. Node runs during development and builds. Hosting needs only a static file server.

## Choosing between Astro and Jekyll

**Choose Astro for a new project that should look and work like this blog.** You can reuse its layouts, TypeScript helpers, validation rules and image pipeline directly. Rebuilding those pieces in Jekyll would mean translating the templates to Liquid and replacing the Astro-specific build logic.

**Choose Jekyll for a simple GitHub Pages blog** if you prefer Ruby and Liquid or want GitHub Pages to build a supported theme directly from a branch. Either option lets authors publish Markdown through Git. Switching frameworks alone saves little time per article.

The tradeoff here is maintenance. This Astro project owns its Actions workflow, Node dependencies and custom RSS implementation. The feed uses Astro's experimental container API, so check rendered feed content after Astro upgrades.

## What to reuse

| Concern | Implementation | Where to start |
| --- | --- | --- |
| Build | Node 24, npm, Astro 7.5.0 | `package.json`, `package-lock.json` |
| Markdown | Satteri 0.5.0, custom scrollable tables, Shiki with GitHub light and dark themes | `astro.config.mjs` |
| Images | Sharp 0.35.6 and constrained image layout | `astro.config.mjs`, `assets/images/posts/` |
| Content | Astro collections with Zod validation | `src/content.config.ts` |
| Site rules | URL generation, sorting, draft filtering, pagination and dates | `src/lib/site.ts` |
| Presentation | Astro layouts and components, custom CSS | `src/layouts/BlogLayout.astro`, `src/components/`, `src/styles/theme.css` |
| Routes | Home, articles, pagination, about, category and tag archives | `src/pages/`, especially `[...path].astro` |
| Discovery | Canonical URLs and Open Graph metadata in the layout, ten latest posts in RSS, XML sitemap | `src/pages/feed.xml.ts`, `src/pages/sitemap.xml.ts` |
| Deployment | GitHub Actions builds and publishes the Pages artifact | `.github/workflows/pages.yml` |

Versions describe this checkout. Copy both npm files together to reproduce the dependency tree.

## Visual design

- At 768px and wider, use a sticky, independently scrolling sidebar occupying 34% of the grid with a 280px minimum. Below 768px, switch to the compact mobile header and single-column reading layout.
- Use Space Grotesk for headings, Inter for body text and system monospace for code. The layout loads both web fonts from Google Fonts. Body text is 19.33px with 1.6 line height. Main headings scale from 37.33px to 57.33px.
- Start with navy `#0f2557` text, blue `#2f6fde` accents, mist `#edf3ff` in the sidebar and `#f6f8fc` behind the page. Change the CSS variables in `theme.css` and review the dark-mode overrides together.
- Follow system dark mode and reduced-motion preferences. Keep wide Markdown tables in focusable scrolling regions. Test code, diagrams and tables in both themes on a narrow screen.

## Start a second site

1. Copy `package.json`, `package-lock.json`, `.gitignore`, `LICENSE`, `astro.config.mjs`, `src/`, `public/`, `assets/` and the Pages workflow. Preserve the license notices. Leave behind build output, dependency folders, Git history and legacy Jekyll files.
2. Preserve all three symbolic links when copying. `public/LICENSE` points to `../LICENSE`. `public/assets` points to `../assets`. Keep the source folder alongside `public/`. `public/virtmicro-brand-kit` points to `../virtmicro-brand-kit`. Copy that folder if retaining the brand pages. Otherwise remove the link, brand routes, BrandPage component, brandKit collection and associated path and sitemap entries together.
3. Replace the package name, site URL in `astro.config.mjs`, sitemap URL in `public/robots.txt`, and title and description in `src/lib/site.ts`. Review the Toronto time zone used for RSS publication dates. Update the fallback author in `src/pages/[...path].astro`. Posts without an explicit `author` otherwise display “Manu Balasree”. In `src/layouts/BlogLayout.astro`, replace the profile links, logo paths, alt text and social preview image. Replace icons, welcome and about copy, posts and article images.
4. Remove the old domain from the new project's `public/CNAME` and any root `CNAME`. Use your own domain or omit those files for a default Pages address. For a site hosted under `/repository/`, configure Astro's base path and update root-relative links, assets, pagination, RSS and sitemap URLs before publishing.
5. With Node 24, run `npm ci`, then `npm run dev`. Stop the dev server and run `npm run build` followed by `npm run preview` to inspect production output.
6. Check an article, archive links, images, canonical URLs, `/feed.xml` and `/sitemap.xml`. Confirm drafts are absent and search the output for the old domain. Test `/page2/` when there are more than five published posts.
7. Select GitHub Actions as the new repository's Pages source. Pull requests run the build. Pushes to `main` and manual runs on `main` publish `dist/`. For another static host, use the same build command and output directory and omit the Pages workflow.

## Verify the copied site

Use the example below as a smoke test before deploying. Build once with the draft flag enabled and check that the slug is absent from the output. Then set the flag to false and rebuild. With the example among the ten newest posts, these checks should pass from the project root on macOS or Linux.

```sh
npm run build &&
  test -f dist/operations/kubernetes/check-pod-health/index.html &&
  grep -q 'check-pod-health' dist/feed.xml &&
  grep -q 'check-pod-health' dist/sitemap.xml &&
  echo "Article, RSS and sitemap checks passed"
```

Remove the sample or restore its draft flag before pushing to `main`.

## Publish an article

Create `src/content/posts/check-pod-health.md`. The loader reads Markdown files directly in that directory. Use the article title from the front matter and begin body sections at level two.

```markdown
---
title: "Check pod health"
date: 2026-12-27
categories: [operations, kubernetes]
tags: [pods, troubleshooting]
draft: true
---

## Inspect running pods

Run `kubectl get pods` to see the current status.
```

The required fields are title, date, categories and tags. Author, role and draft are optional. Use lowercase hyphenated category names. For a local image in the article, use `![Pod status](../../../assets/images/posts/pod-status.png)`.

Preview with `npm run dev`. Set `draft: false` or remove the field when ready, build and merge into `main`. **A future date does not delay publication.** Only the draft flag excludes a post from production.

This example generates `/operations/kubernetes/check-pod-health/`. Category order and the filename determine the URL. A leading `YYYY-MM-DD-` is stripped. Keep published paths stable or add redirects when changing them.
