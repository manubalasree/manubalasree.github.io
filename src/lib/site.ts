import { getCollection, type CollectionEntry } from 'astro:content';

export const title = 'SRE & Linux Systems';
export const description = 'A blog on Site Reliability Engineering, Linux systems administration, infrastructure automation, and technology.';
export const postsPerPage = 5;
export const brandKitPaths = {
  readme: '/virtmicro-brand-kit/',
  'brand-guide': '/virtmicro-brand-kit/BRAND-GUIDE/',
} as const;

export type Post = CollectionEntry<'posts'>;

export function postPath(post: Post) {
  const slug = post.id.replace(/^\d{4}-\d{2}-\d{2}-/, '');
  return `/${[...post.data.categories, slug].join('/')}/`;
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en-CA', { dateStyle: 'long', timeZone: 'UTC' }).format(date);
}

const torontoOffset = new Intl.DateTimeFormat('en', {
  timeZone: 'America/Toronto',
  timeZoneName: 'longOffset',
});

export function publishedAt(date: Date) {
  const day = date.toISOString().slice(0, 10);
  // Toronto changes its clocks after midnight. The previous noon has the midnight offset.
  const previousNoon = new Date(date.getTime() - 12 * 60 * 60 * 1000);
  const offset = torontoOffset.formatToParts(previousNoon)
    .find((part) => part.type === 'timeZoneName')!.value.slice(3);
  return new Date(`${day}T00:00:00${offset}`);
}

export function listPath(page: number) {
  return page === 1 ? '/' : `/page${page}/`;
}

export async function getPosts() {
  const posts = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}

export function groupPosts(posts: Post[], field: 'categories' | 'tags') {
  const groups = new Map<string, Post[]>();
  for (const post of posts) {
    for (const value of new Set(post.data[field])) {
      const group = groups.get(value) ?? [];
      group.push(post);
      groups.set(value, group);
    }
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}

export function archiveId(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function escapeXml(value: string) {
  return value.replace(/[<>&"']/g, (character) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;',
  })[character]!);
}
