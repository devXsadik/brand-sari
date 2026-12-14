'use client';

/* eslint-disable @next/next/no-img-element -- admin previews show any URL (uploads, Cloudinary, generated SVG) as-is */
import { Reorder } from 'framer-motion';
import { AlertTriangle, GripVertical, ImagePlus, Link2, Loader2, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { adminApi } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';
import { checkMedia, MEDIA_SPECS, type MediaSpecKey } from '@/lib/media-spec';
import { cn } from '@/lib/utils';

const isVideo = (url: string) => /\.(mp4|webm|mov)(\?|$)/i.test(url) || url.includes('/video/upload/');

export function Preview({ url, className }: { url: string; className?: string }) {
  if (!url) return null;
  return isVideo(url) ? (
    <video src={url} muted playsInline loop autoPlay className={cn('h-full w-full object-cover', className)} />
  ) : (
    <img src={url} alt="" className={cn('h-full w-full object-contain', className)} />
  );
}

function Warnings({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <ul role="status" className="mt-2 space-y-1 rounded-[3px] border border-amber-300/70 bg-amber-50 px-2.5 py-2 text-xs text-amber-900">
      {items.map((w) => (
        <li key={w} className="flex gap-1.5">
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{w}</span>
        </li>
      ))}
    </ul>
  );
}

function useUpload(onDone: (url: string, type: 'IMAGE' | 'VIDEO') => void, spec?: MediaSpecKey) {
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const run = async (file: File) => {
    setErr('');
    setWarnings(spec ? await checkMedia(file, MEDIA_SPECS[spec]) : []);
    setPct(0);
    try {
      const out = await adminApi.upload(file, setPct);
      onDone(out.url, out.type);
    } catch (e) {
      setErr(apiErrorMessage(e, 'Upload failed'));
    } finally {
      setPct(null);
    }
  };
  return { pct, err, warnings, clearWarnings: () => setWarnings([]), run };
}

/** One image or video: upload, or paste a URL. */
export function MediaField({
  label,
  value,
  onChange,
  accept = 'image/*',
  hint,
  error,
  onType,
  aspect = 'aspect-square',
  checker,
  spec,
}: {
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
  accept?: string;
  hint?: string;
  error?: string;
  onType?: (t: 'IMAGE' | 'VIDEO') => void;
  aspect?: string;
  /** show a checkerboard behind transparent PNG cut-outs */
  checker?: boolean;
  /** what this slot expects; uploads are checked against it */
  spec?: MediaSpecKey;
}) {
  const id = useId();
  const file = useRef<HTMLInputElement>(null);
  const [showUrl, setShowUrl] = useState(false);
  const { pct, err, warnings, clearWarnings, run } = useUpload((url, t) => {
    onChange(url);
    onType?.(t);
  }, spec);
  const note = hint ?? (spec ? MEDIA_SPECS[spec].note : undefined);

  return (
    <div>
      <p id={`${id}-l`} className="mb-1.5 text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
        {label}
      </p>
      <div className="flex gap-3">
        <div
          className={cn(
            'relative w-28 shrink-0 overflow-hidden rounded-[4px] border border-ink/12',
            aspect,
            checker ? 'bg-[conic-gradient(#eee_25%,#fff_0_50%,#eee_0_75%,#fff_0)] [background-size:16px_16px]' : 'bg-ink/[0.04]',
          )}
        >
          {value ? <Preview url={value} /> : <ImagePlus className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 text-ink/25" aria-hidden />}
          {pct !== null && (
            <div className="absolute inset-0 grid place-items-center bg-white/80 text-xs font-medium text-ink">
              <Loader2 className="mb-1 h-4 w-4 animate-spin" />
              {pct}%
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => file.current?.click()}
              className="rounded-[3px] border border-ink/20 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] hover:border-ink/50"
              aria-describedby={`${id}-l`}
            >
              {value ? 'Replace' : 'Upload'}
            </button>
            <button type="button" onClick={() => setShowUrl((s) => !s)} className="inline-flex items-center gap-1 px-2 text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink">
              <Link2 className="h-3.5 w-3.5" /> URL
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  clearWarnings();
                }}
                className="px-2 text-[11px] uppercase tracking-[0.14em] text-crimson/80 hover:text-crimson"
              >
                Remove
              </button>
            )}
          </div>
          {showUrl && (
            <input
              aria-label={`${label} URL`}
              defaultValue={value ?? ''}
              placeholder="https://… or /media/…"
              onBlur={(e) => onChange(e.target.value.trim() || null)}
              className="w-full rounded-[3px] border border-ink/15 bg-white px-2.5 py-1.5 text-xs"
            />
          )}
          {value && !showUrl && <p className="truncate text-[11px] text-muted">{value}</p>}
          {(err || error) && (
            <p role="alert" className="text-xs text-crimson">
              {err || error}
            </p>
          )}
          {note && !err && !error && <p className="text-xs text-muted">{note}</p>}
        </div>
      </div>
      <Warnings items={warnings} />
      <input
        ref={file}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void run(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}

/** A gallery: drag to reorder, the first image is the cover. */
export function MediaListField({ label, value, onChange, error }: { label: string; value: string[]; onChange: (v: string[]) => void; error?: string }) {
  const file = useRef<HTMLInputElement>(null);
  const { pct, err, warnings, run } = useUpload((url) => onChange([...value, url]), 'gallery');
  return (
    <div>
      <p className="mb-1.5 text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">{label}</p>
      <Reorder.Group axis="x" values={value} onReorder={onChange} className="flex flex-wrap gap-3">
        {value.map((url, i) => (
          <Reorder.Item key={url} value={url} className="group relative h-28 w-24 cursor-grab overflow-hidden rounded-[4px] border border-ink/12 bg-ink/[0.04] active:cursor-grabbing">
            <Preview url={url} className="pointer-events-none" />
            {i === 0 && <span className="absolute left-1 top-1 rounded-[2px] bg-maroon px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-white">Cover</span>}
            <GripVertical className="absolute bottom-1 left-1 h-4 w-4 text-ink/40" aria-hidden />
            <button
              type="button"
              onClick={() => onChange(value.filter((u) => u !== url))}
              aria-label={`Remove image ${i + 1}`}
              className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </Reorder.Item>
        ))}
        <li className="list-none">
          <button
            type="button"
            onClick={() => file.current?.click()}
            className="grid h-28 w-24 place-items-center rounded-[4px] border border-dashed border-ink/25 text-ink/50 transition hover:border-maroon hover:text-maroon"
          >
            {pct !== null ? <span className="text-xs">{pct}%</span> : <ImagePlus className="h-5 w-5" aria-label="Add image" />}
          </button>
        </li>
      </Reorder.Group>
      <p className="mt-1.5 text-xs text-muted">Drag to reorder. The first image is the cover; the second shows on hover in the shop. {MEDIA_SPECS.gallery.note}</p>
      <Warnings items={warnings} />
      {(err || error) && (
        <p role="alert" className="mt-1 text-xs text-crimson">
          {err || error}
        </p>
      )}
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void run(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}
