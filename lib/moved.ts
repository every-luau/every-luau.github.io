import { source } from './source';

// The libraries were alone on the site, at its root, like /signal, and before that under /docs, like
// /docs/signal. The READMEs of published packages still link there, so both redirect to /libraries.
export function movedTo(slug: string[] = []): string | undefined {
  if (slug.length === 0 || (slug.length === 1 && slug[0] === 'overview')) return '/libraries';
  return source.getPage(['libraries', ...slug])?.url;
}

// The slugs that were at the root.
export function movedSlugs(): string[][] {
  const pages = source
    .getPages()
    .map((page) => page.slugs)
    .filter((slugs) => slugs[0] === 'libraries' && slugs.length > 1)
    .map((slugs) => slugs.slice(1));
  return [['overview'], ...pages];
}
