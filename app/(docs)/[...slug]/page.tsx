import { Moved } from '@/components/moved';
import { DocPage, docMetadata } from '@/lib/docs-page';
import { movedSlugs, movedTo } from '@/lib/moved';
import { source } from '@/lib/source';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

// Every docs page, under its project like /libraries/clock, and the addresses the libraries had at
// the root, like /clock, which redirect.
export const dynamicParams = false;

export default async function Page(props: PageProps<'/[...slug]'>) {
  const { slug } = await props.params;
  const page = source.getPage(slug);
  if (page) return <DocPage page={page} />;

  const to = movedTo(slug);
  if (!to) notFound();

  return <Moved to={to} />;
}

export async function generateStaticParams() {
  const pages = source.getPages().map((page) => page.slugs);
  return [...pages, ...movedSlugs()].filter((slug) => slug.length > 0).map((slug) => ({ slug }));
}

export async function generateMetadata(props: PageProps<'/[...slug]'>): Promise<Metadata> {
  const { slug } = await props.params;
  const page = source.getPage(slug);
  if (page) return docMetadata(page);
  if (!movedTo(slug)) notFound();

  return { title: 'Moved', robots: { index: false } };
}
