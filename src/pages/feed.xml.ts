import type { APIRoute } from 'astro';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { render } from 'astro:content';
import { description, escapeXml, getPosts, postPath, publishedAt, title } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts();
  const container = await AstroContainer.create();
  const items = await Promise.all(posts.slice(0, 10).map(async (post) => {
    const url = new URL(postPath(post), site);
    const { Content } = await render(post);
    const html = await container.renderToString(Content);
    const absoluteHtml = html.replace(/\b(href|src)="(\/(?!\/)[^"]*)"/g, (_, attribute, path) =>
      `${attribute}="${new URL(path, site).href}"`,
    ).replace(/\s+srcset="[^"]*"/g, '');
    return [
      '    <item>',
      `      <title>${escapeXml(post.data.title)}</title>`,
      `      <link>${escapeXml(url.href)}</link>`,
      `      <guid>${escapeXml(url.href.slice(0, -1))}</guid>`,
      `      <pubDate>${publishedAt(post.data.date).toUTCString()}</pubDate>`,
      `      <description>${escapeXml(absoluteHtml)}</description>`,
      '    </item>',
    ].join('\n');
  }));

  return new Response([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(title)}</title>`,
    `    <description>${escapeXml(description)}</description>`,
    `    <link>${escapeXml(site!.href)}</link>`,
    `    <atom:link href="${escapeXml(new URL('/feed.xml', site).href)}" rel="self" type="application/rss+xml" />`,
    ...items,
    '  </channel>',
    '</rss>',
  ].join('\n'), { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
