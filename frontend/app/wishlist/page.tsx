import type { Metadata } from 'next';
import { WishGrid } from '@/components/account/WishGrid';

export const metadata: Metadata = { title: 'Your wishlist', robots: { index: false, follow: true } };

export default function WishlistPage() {
  return (
    <div className="container-x pb-32 pt-28 sm:pt-32">
      <h1 className="mb-8 font-heading text-h2 font-semibold tracking-tight">
        Saved <span className="text-accent-grad">silks.</span>
      </h1>
      <WishGrid />
    </div>
  );
}
