'use client';

import { useEffect, useState } from 'react';
import { formatBDT } from '@/lib/utils';

/** Two-thumb range on native inputs (keyboard + screen readers for free). Commits on release. */
export function PriceRange({
  min,
  max,
  value,
  onCommit,
  step = 500,
}: {
  min: number;
  max: number;
  value: [number, number];
  onCommit: (v: [number, number]) => void;
  step?: number;
}) {
  const [lo, setLo] = useState(value[0]);
  const [hi, setHi] = useState(value[1]);
  useEffect(() => {
    setLo(value[0]);
    setHi(value[1]);
  }, [value]);

  const span = Math.max(1, max - min);
  const pct = (v: number) => ((v - min) / span) * 100;
  const commit = () => onCommit([lo, hi]);
  const thumb =
    'pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-crimson [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-crimson [&::-webkit-slider-thumb]:shadow-[0_2px_8px_rgb(0_0_0/0.25)] focus-visible:[&::-webkit-slider-thumb]:ring-4 focus-visible:[&::-webkit-slider-thumb]:ring-crimson/25';

  return (
    <div>
      <div className="relative h-5">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-ink/10" />
        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-accent-grad" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
        <input
          type="range"
          aria-label="Minimum price"
          min={min}
          max={max}
          step={step}
          value={lo}
          onChange={(e) => setLo(Math.min(Number(e.target.value), hi - step))}
          onPointerUp={commit}
          onKeyUp={commit}
          className={thumb}
        />
        <input
          type="range"
          aria-label="Maximum price"
          min={min}
          max={max}
          step={step}
          value={hi}
          onChange={(e) => setHi(Math.max(Number(e.target.value), lo + step))}
          onPointerUp={commit}
          onKeyUp={commit}
          className={thumb}
        />
      </div>
      <div className="mt-3 flex justify-between font-heading text-sm font-semibold tabular-nums">
        <span>{formatBDT(lo)}</span>
        <span>{formatBDT(hi)}</span>
      </div>
    </div>
  );
}
