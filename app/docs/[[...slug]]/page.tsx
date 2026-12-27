import { Moved } from '@/components/moved';
import { movedSlugs, movedTo } from '@/lib/moved';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

// The oldest addresses of the libraries, like /docs/signal (see lib/moved.ts).
export const dynamicParams = false;

export const metadata: Metadata = { title: 'Moved', robots: { index: false } };

export default async function Page(props: PageProps<'/docs/[[...slug]]'>) {
  const to = movedTo((await props.params).slug);
  if (!to) notFound();

  return <Moved to={to} />;
}

export async function generateStaticParams() {
  return [[], ...movedSlugs()].map((slug) => ({ slug }));
}
