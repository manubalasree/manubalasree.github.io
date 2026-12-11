import type { APIRoute } from 'astro';
import { brandKitPaths, escapeXml, getPosts, listPath, postPath, postsPerPage } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts();
  const pages = Array.from(
    { length: Math.max(1, Math.ceil(posts.length / postsPerPage)) },
    (_, index) => listPath(index + 1),
  );
  const paths = [...pages, '/about/', '/categories/', '/tags/', ...Object.values(brandKitPaths), ...posts.map(postPath)];
  const urls = paths.map((path) => `  <url><loc>${escapeXml(new URL(path, site).href)}</loc></url>`);
  return new Response([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
  ].join('\n'), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
