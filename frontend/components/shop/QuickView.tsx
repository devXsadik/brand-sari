'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Product } from '@/types';
import { addToBag } from '@/lib/bag';
import { typeLabel } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { Media } from '@/components/ui/Media';
import { Price } from '@/components/ui/Price';
import { Button } from '@/components/ui/Button';
import { QtyStepper } from '@/components/ui/QtyStepper';
import { WishButton } from '@/components/ui/WishButton';
import { stockNote } from './ProductCard';

export function QuickView({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setQty(1);
    setImg(0);
  }, [product?.id]);

  const p = product;
  const note = p ? stockNote(p) : null;
  return (
    <Modal open={!!p} onClose={onClose} label={p ? `Quick view: ${p.name}` : 'Quick view'}>
      {p && (
        <div className="grid sm:grid-cols-[1.05fr_1fr]">
          <div className="relative bg-[#f3eee8] sm:rounded-l-[28px]">
            <div className="relative aspect-[4/5]">
              <Media src={p.images[img] ?? p.cutoutImage ?? ''} alt={p.name} fill sizes="(min-width:640px) 400px, 100vw" className={img === 0 ? 'object-contain p-6' : 'object-cover'} />
            </div>
            {p.images.length > 1 && (
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
                {p.images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setImg(i)}
                    aria-label={`Image ${i + 1}`}
                    aria-pressed={img === i}
                    className={`relative h-12 w-12 overflow-hidden rounded-xl bg-white ring-2 transition ${img === i ? 'ring-crimson' : 'ring-transparent opacity-70 hover:opacity-100'}`}
                  >
                    <Media src={src} alt="" fill sizes="48px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-col p-6 sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-crimson">{p.fabric ?? typeLabel[p.type]}</p>
            <h2 className="mt-1 pr-10 font-heading text-3xl font-semibold tracking-tight">{p.name}</h2>
            <Price value={p.price} compare={p.comparePrice} className="mt-3 text-2xl" />
            {note && <p className="mt-2 text-sm font-medium text-crimson">{note.label}</p>}
            <p className="mt-4 line-clamp-5 text-[15px] leading-relaxed text-muted">{p.description}</p>
            <div className="mt-auto pt-6">
              <div className="flex flex-wrap items-center gap-3">
                <QtyStepper value={qty} onChange={setQty} max={Math.max(1, Math.min(10, p.stock))} />
                <Button
                  ref={btn}
                  data-autofocus
                  className="flex-1"
                  icon={<ShoppingBag className="h-4 w-4" aria-hidden />}
                  disabled={p.stock <= 0}
                  onClick={() => addToBag(p, qty, btn.current) && onClose()}
                >
                  {p.stock <= 0 ? 'Sold out' : 'Add to bag'}
                </Button>
                <WishButton product={p} />
              </div>
              <Link href={`/saree/${p.slug}`} onClick={onClose} className="mt-4 inline-block text-sm font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-crimson">
                View full details →
              </Link>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
