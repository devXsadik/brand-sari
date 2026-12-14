import { cn } from '@/lib/utils';
import type { ElementType, ReactNode } from 'react';

/** Two-tone heading: lead words in ink, last words in crimson→gold gradient. */
export function SectionHeading({
  lead,
  accent,
  as: Tag = 'h2',
  className,
  overline,
  id,
}: {
  lead: ReactNode;
  accent: ReactNode;
  as?: ElementType;
  className?: string;
  overline?: string;
  id?: string;
}) {
  return (
    <div className={className}>
      {overline && <p className="overline mb-4">{overline}</p>}
      <Tag id={id} className="text-h2 font-semibold text-ink/85">
        {lead} <span className="text-accent-grad">{accent}</span>
      </Tag>
    </div>
  );
}
