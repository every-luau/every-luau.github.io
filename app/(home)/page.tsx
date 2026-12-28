import Link from 'next/link';
import { ArrowRight, Gamepad2, Library, PanelsTopLeft, Plug } from 'lucide-react';
import { gitConfig } from '@/lib/shared';

const projects = [
  {
    title: 'Libraries',
    href: '/libraries',
    icon: Library,
    description: 'Small, focused Luau libraries. Each one does a single thing and is installed on its own.',
  },
  {
    title: 'Game Framework',
    href: '/game-framework',
    icon: Gamepad2,
    description: 'The base of a Roblox game, with saved data, remotes, purchases and analytics already set up.',
  },
  {
    title: 'Studio Elements',
    href: '/studio-elements',
    icon: PanelsTopLeft,
    description: 'A UI kit for Roblox Studio plugins, from buttons to a whole Explorer or Properties panel.',
  },
  {
    title: 'Plugin Framework',
    href: '/plugin-framework',
    icon: Plug,
    description: 'The base of a Studio plugin, with windows, saved settings and undo already set up.',
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-16 px-4 py-16 md:px-6 md:py-24">
      <section className="flex flex-col items-start gap-6">
        <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">
          Every
        </h1>
        <p className="max-w-xl text-lg text-fd-muted-foreground">
          Open source tools to make Roblox games and Studio plugins in Luau: a collection of libraries, a
          framework for games, another for plugins, and a UI kit.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/libraries/getting-started"
            className="get-started inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-fd-primary-foreground"
          >
            Get started
            <ArrowRight className="size-4" />
          </Link>
          <a
            href={`https://github.com/${gitConfig.user}`}
            className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-fd-accent"
          >
            View on GitHub
          </a>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {projects.map(({ title, href, icon: Icon, description }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col gap-3 rounded-xl border bg-fd-card p-6 transition-colors hover:border-fd-primary/50 hover:bg-fd-accent/50"
          >
            <Icon className="size-6 text-fd-primary" />
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-sm text-fd-muted-foreground">{description}</p>
          </Link>
        ))}
      </section>
    </main>
  );
}
