# VirtMicro blog

The blog is a static Astro site for `https://blog.virtmicro.com/`. Use Node 24 and run `npm ci`, `npm run dev`, or `npm run build` locally. The build output is in `dist/`.

## Publish a post

Add a Markdown file to `src/content/posts/`. Use lowercase, hyphenated category names. The category order and filename slug form the public path, so keep them stable after publication. A leading date in the filename is optional and does not appear in the URL.

```yaml
---
title: "Post title"
date: 2026-12-11
categories: [sre, tooling]
tags: [linux]
draft: true
---
```

That example generates `/sre/tooling/post-title/` if the filename is `post-title.md`. Set `draft: false` or remove the field to publish. Drafts appear in local development and are excluded from the production build. To optimize a local image in a post, place it in `assets/images/posts/` and use a Markdown path such as `../../../assets/images/posts/example.png`. The original also remains available under `/assets/images/posts/`.

Pull requests run the build. Once cutover is approved and complete, a push to `main` publishes through GitHub Actions.

## Cutover

1. Review the migration branch and successful pull request build. In Settings → Pages, record the current publishing source, branch and folder if applicable, and the last successful Jekyll revision. Keep that branch or a backup branch at that revision available for rollback.
2. After approval to merge and deploy, select **GitHub Actions** as the Pages publishing source if needed. Keep the custom domain set to `blog.virtmicro.com` and Enforce HTTPS enabled. The workflow targets the existing site, so no DNS change is planned.
3. Merge the branch into `main` after approval. The push triggers the deployment. If needed, run **Astro and GitHub Pages** on `main` from the Actions tab.
4. Verify the home page, all existing post URLs, `/feed.xml`, `/sitemap.xml`, and original image URLs over HTTPS. Check that HTTP redirects to HTTPS and that the sitemap lists the custom domain. The feed switches from Atom to RSS at the existing path and carries forward the ten entry identifiers and publication timestamps.

## Rollback

If the first Astro release needs to be rolled back, stop any pending Astro deployment and restore the previous Pages publishing source. For branch-based Jekyll hosting, select the recorded branch and folder at the last working Jekyll revision. If the recorded branch has already moved to Astro, use the backup branch at the Jekyll revision. If the previous source was a workflow, rerun it against the recorded Jekyll revision. Confirm the custom domain and Enforce HTTPS, then verify the home page, an article, and the feed. DNS stays pointed at GitHub Pages.
