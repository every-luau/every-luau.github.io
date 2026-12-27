import Link from 'next/link';

// A page that moved. The site is a static export, so the redirect is a script, which keeps the
// anchor of the address, and a meta refresh for browsers without scripts.
export function Moved({ to }: { to: string }) {
  const href = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}${to}/`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `location.replace(${JSON.stringify(href)} + location.hash)` }} />
      <noscript>
        <meta httpEquiv="refresh" content={`0;url=${href}`} />
      </noscript>
      <link rel="canonical" href={href} />
      <p className="p-8 text-fd-muted-foreground">
        This page moved to <Link href={to}>{to}</Link>
      </p>
    </>
  );
}
