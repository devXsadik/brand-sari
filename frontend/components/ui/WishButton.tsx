'use client';

import { Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Product } from '@/types';
import { useWishlist } from '@/store/wishlist';
import { useMounted } from '@/hooks/useMounted';
import { toast } from '@/store/toast';
import { cn } from '@/lib/utils';

export function WishButton({
  product,
  className,
  withLabel,
}: {
  product: Pick<Product, 'id' | 'slug' | 'name' | 'price' | 'images'> & { cutoutImage?: string | null };
  className?: string;
  withLabel?: boolean;
}) {
  const mounted = useMounted();
  const wished = useWishlist((s) => s.items.some((i) => i.productId === product.id)) && mounted;
  const toggle = useWishlist((s) => s.toggle);

  return (
    <button
      type="button"
      aria-pressed={wished}
      aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const now = toggle(product);
        toast({ title: now ? 'Saved to your wishlist' : 'Removed from wishlist', body: product.name, image: product.images[0] });
      }}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full transition active:scale-90',
        withLabel ? 'h-12 border border-ink/15 bg-white/60 px-5 font-heading text-sm font-semibold hover:border-ink/30' : 'h-10 w-10 bg-white/85 shadow-sm backdrop-blur hover:bg-white',
        className,
      )}
    >
      <motion.span key={String(wished)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
        <Heart className={cn('h-[18px] w-[18px]', wished ? 'fill-crimson text-crimson' : 'text-ink')} strokeWidth={1.8} />
      </motion.span>
      {withLabel && (wished ? 'Saved' : 'Wishlist')}
    </button>
  );
}
