import { getPageImageUrl, getPageMarkdownUrl, source, type DocsPageType } from '@/lib/source';
import {
  DocsBody,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  PageLastUpdate,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { buttonVariants } from 'fumadocs-ui/components/ui/button';
import { GitHubIcon, KindIcon, Member, Tag, type MemberKind } from '@/components/api';
import { Heading } from 'fumadocs-ui/components/heading';
import { getMDXComponents } from '@/components/mdx';
import { cn } from '@/lib/cn';
import type { Metadata } from 'next';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { isValidElement, type ComponentProps, type ReactNode } from 'react';
import type { TOCItemType } from 'fumadocs-core/toc';

// A docs page, served at the root by app/(docs)/[...slug]/page.tsx.
// The sections scripts/api.mjs writes, and what kind of member each heading under them is.
const sectionKinds: Record<string, MemberKind> = {
  Types: 'type',
  Properties: 'property',
  Constants: 'property',
  Enums: 'type',
  Events: 'event',
  Functions: 'function',
  Methods: 'method',
};

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

// The kind of each member of an API page, by the id of its heading: headings right under one of
// the sections above, or under a section named after a builder, like `Builder` or `TagBuilder`,
// where `:build` is a method and `.build` would be a function.
function memberKinds(toc: TOCItemType[]): Map<string, MemberKind> {
  const kinds = new Map<string, MemberKind>();
  toc.forEach((item, i) => {
    let parent: TOCItemType | undefined;
    for (let j = i - 1; j >= 0; j--) {
      if (toc[j].depth < item.depth) {
        parent = toc[j];
        break;
      }
    }
    if (!parent || parent.depth !== item.depth - 1) return;
    const title = textOf(item.title);
    const called = title.startsWith(':') ? 'method' : title.startsWith('.') ? 'function' : undefined;
    const kind = sectionKinds[textOf(parent.title)] ?? called;
    if (kind) kinds.set(item.url.slice(1), kind);
  });
  return kinds;
}

const memberName = (item: TOCItemType) => textOf(item.title).replace(/^[.:]/, '');

type MemberTags = Record<string, { label: string; variant?: string }[]>;

// Members are shown with the icon of their kind, their name in code and their badges, like Server
// or Yields, in the table of contents like in their heading, so the sidebar reads as an index.
function decorateToc(toc: TOCItemType[], kinds: Map<string, MemberKind>, tags: MemberTags = {}): TOCItemType[] {
  return toc.map((item) => {
    const id = item.url.slice(1);
    const kind = kinds.get(id);
    if (!kind) return item;

    const name = memberName(item);
    const badges = tags[id] ?? [];
    // A name too long for the column breaks anywhere, and its last letters stay with the badges,
    // so a badge never ends up alone on a line.
    const end = badges.length > 0 ? Math.max(name.length - 6, 0) : name.length;
    return {
      ...item,
      title: (
        <span key={item.url} className="flex items-start gap-1.5">
          <KindIcon kind={kind} className="mt-[3px]" />
          <span className="min-w-0 font-mono text-[0.8125rem] break-all">
            {name.slice(0, end)}
            <span className="whitespace-nowrap">
              {name.slice(end)}
              {badges.map((tag) => (
                <span key={tag.label} className="ms-1.5">
                  <Tag label={tag.label} variant={tag.variant} compact />
                </span>
              ))}
            </span>
          </span>
        </span>
      ),
    };
  });
}

// Whether a member and its badges are longer than a line of the default table of contents.
function hasLongMember(toc: TOCItemType[], kinds: Map<string, MemberKind>, tags: MemberTags = {}): boolean {
  return toc.some((item) => {
    const id = item.url.slice(1);
    const badges = (tags[id] ?? []).reduce((length, tag) => length + tag.label.length + 2, 0);
    return kinds.has(id) && memberName(item).length + badges > 25;
  });
}

// Headings of members get the same icon, before their name in code.
function memberHeading(as: 'h3' | 'h4' | 'h5', kinds: Map<string, MemberKind>) {
  return function MemberHeading({ id, children, ...props }: ComponentProps<'h3'>) {
    const kind = id ? kinds.get(id) : undefined;
    return (
      <Heading as={as} id={id} {...props}>
        {kind ? <Member kind={kind}>{children}</Member> : children}
      </Heading>
    );
  };
}

export async function DocPage({ page }: { page: DocsPageType }) {
  const MDX = page.data.body;
  const markdownUrl = getPageMarkdownUrl(page).url;
  // Library pages link to their repository and show when their source last changed instead of
  // the previous/next page.
  const { repository, lastModified } = page.data;
  const kinds = repository ? memberKinds(page.data.toc) : new Map<string, MemberKind>();

  return (
    <DocsPage
      toc={decorateToc(page.data.toc, kinds, page.data.memberTags)}
      // The table of contents takes the free space on its right, up to the longest members on one
      // line. On a smaller screen its column gets wider, only on the pages that need it.
      tableOfContent={{
        container: {
          className: cn(
            'w-full max-w-112 contain-inline-size',
            hasLongMember(page.data.toc, kinds, page.data.memberTags) && 'min-[88rem]:layout:[--fd-toc-width:23rem]',
          ),
        },
      }}
      full={page.data.full}
      footer={{ enabled: !repository }}
    >
      {/* The title, with a link to its source on the right when there is one, then the buttons. */}
      <div className="flex flex-row items-center gap-2">
        <DocsTitle>{page.data.title}</DocsTitle>
        {page.data.source && (
          <a
            href={page.data.source}
            title="View source"
            className="ms-auto rounded-md px-1.5 py-0.5 font-mono text-xs text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-foreground"
          >
            {'</>'}
          </a>
        )}
      </div>
      <div className="flex flex-row flex-wrap items-center gap-2 border-b pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl} />
        <ViewOptionsPopover markdownUrl={markdownUrl} />
        {repository && (
          <a
            href={repository}
            className={buttonVariants({
              color: 'secondary',
              size: 'sm',
              className: 'gap-2 [&_svg]:size-3.5 [&_svg]:text-fd-muted-foreground',
            })}
          >
            <GitHubIcon />
            View on GitHub
          </a>
        )}
      </div>
      <DocsBody>
        {/* The description reads like the text under it. */}
        {page.data.description && <p>{page.data.description}</p>}
        <MDX
          components={getMDXComponents({
            // this allows you to link to other pages with relative file paths
            a: createRelativeLink(source, page),
            h3: memberHeading('h3', kinds),
            h4: memberHeading('h4', kinds),
            h5: memberHeading('h5', kinds),
          })}
        />
      </DocsBody>
      {lastModified && <PageLastUpdate date={new Date(lastModified)} />}
    </DocsPage>
  );
}

export function docMetadata(page: DocsPageType): Metadata {
  return {
    title: page.data.title,
    description: page.data.description,
    openGraph: {
      images: getPageImageUrl(page).url,
    },
  };
}
