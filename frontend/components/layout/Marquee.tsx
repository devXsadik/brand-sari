'use client';

import { useMarquee } from '@/lib/queries';
import type { MarqueeItem } from '@/types';

const FALLBACK: MarqueeItem[] = [
  { id: '1', label: 'PURE ZARI', text: 'Silver-core zari woven into every border' },
  { id: '2', label: 'THE RACK', text: 'Browse the full rail of silks' },
  { id: '3', label: 'BRIDAL', text: 'Heirloom silks for the day that matters' },
  { id: '4', label: 'THE LOOMS', text: 'Handwoven in Tangail, one saree at a time' },
  { id: '5', label: 'TRY THE LOOK', text: 'Eight looks, styled head to toe' },
];

function Row({ items, hidden }: { items: MarqueeItem[]; hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((m) => (
        <li key={m.id} className="flex items-center gap-3 whitespace-nowrap pr-10 text-[12.5px]">
          <span className="text-[9px] text-gold" aria-hidden>◆</span>
          <span className="font-heading font-bold tracking-[0.18em] text-gold">{m.label}</span>
          <span className="text-white/85">{m.text}</span>
        </li>
      ))}
    </ul>
  );
}

export function Marquee() {
  const { data } = useMarquee();
  const items = data?.length ? data : FALLBACK;
  // repeat so a single row is always wider than the viewport, then duplicate for a seamless -50% loop
  const row = [...items, ...items].map((m, i) => ({ ...m, id: `${m.id}-${i}` }));

  return (
    <div
      role="region"
      aria-label="Announcements"
      className="group fixed inset-x-0 bottom-0 z-[55] h-[var(--marquee-h)] overflow-hidden bg-maroon-grad shadow-[0_-10px_30px_-12px_rgb(58_6_14/0.5)]"
    >
      <div className="flex h-full w-max animate-marquee items-center [--marquee-duration:60s] group-hover:[animation-play-state:paused]">
        <Row items={row} />
        <Row items={row} hidden />
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-maroon to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-maroon-2 to-transparent" />
    </div>
  );
}
