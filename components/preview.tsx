import Image from 'next/image';

// These dim the panel behind them, so their preview fills its frame.
const dimmed = new Set(['Command', 'Dialog', 'Drawer', 'Sheet']);

// How a Studio Elements component looks in both themes of Studio. The images come from
// scripts/previews, whatever the theme of the site is.
export function Preview({ name, width, height }: { name: string; width: number; height: number }) {
  return (
    <div className="not-prose my-6 grid gap-4 sm:grid-cols-2">
      {(['Dark', 'Light'] as const).map((theme) => (
        <figure key={theme} className="flex flex-col overflow-hidden rounded-xl border bg-fd-card">
          <div className={`flex flex-1 items-center justify-center ${theme === 'Dark' ? 'bg-[#191b1f]' : 'bg-[#eef0f4]'}`}>
            <Image
              src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/previews/studio-elements/${name}-${theme.toLowerCase()}.webp`}
              alt={`${name} in the ${theme.toLowerCase()} theme`}
              width={width}
              height={height}
              loading="eager"
              className={dimmed.has(name) ? 'w-full' : undefined}
            />
          </div>
          <figcaption className="border-t px-3 py-1.5 text-xs text-fd-muted-foreground">{theme}</figcaption>
        </figure>
      ))}
    </div>
  );
}
