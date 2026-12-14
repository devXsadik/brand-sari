import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ChevronRight } from 'lucide-react';
import { apiStatus, fetchers } from '@/lib/api';
import { Media } from '@/components/ui/Media';
import { LookPiecesPanel } from '@/components/sections/LookPiecesPanel';

export const revalidate = 60;

const getLook = cache(async (slug: string) => {
  try {
    return await fetchers.look(slug);
  } catch (err) {
    if (apiStatus(err) === 404 || apiStatus(err) === 400) return null;
    throw err;
  }
});

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const look = await getLook(params.slug);
  if (!look) return { title: 'Not found' };
  return {
    title: `${look.name} — the full look`,
    description: look.description ?? `Saree, blouse and jewellery styled together as ${look.name}.`,
    alternates: { canonical: `/look/${look.slug}` },
  };
}

export default async function LookPage({ params }: { params: { slug: string } }) {
  const look = await getLook(params.slug);
  if (!look) notFound();

  return (
    <div className="container-x pb-32 pt-24 sm:pt-28">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1 text-[13px] text-muted">
        <Link href="/" className="hover:text-ink">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <Link href="/#try-the-look" className="hover:text-ink">Looks</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <span aria-current="page" className="text-ink">{look.name}</span>
      </nav>
      <div className="grid gap-8 lg:grid-cols-[1fr_440px]">
        <div className="relative min-h-[520px] overflow-hidden rounded-card-lg bg-[radial-gradient(90%_70%_at_50%_30%,#fbe9d0,#f3eee8_70%)] lg:min-h-[720px]">
          <p className="absolute left-6 top-6 z-10 font-accent text-lg italic text-crimson">The look</p>
          <h1 className="absolute left-6 top-12 z-10 font-serif text-[clamp(56px,8vw,120px)] font-medium italic leading-none text-maroon/90">{look.name}</h1>
          <Media src={look.modelImage} alt={`Model wearing ${look.name}`} fill priority sizes="(min-width:1024px) 60vw, 100vw" className="object-contain object-bottom pt-24" />
        </div>
        <div className="lg:sticky lg:top-28 lg:self-start">
          {look.description && <p className="mb-5 text-[15px] leading-relaxed text-muted">{look.description}</p>}
          <LookPiecesPanel look={look} />
        </div>
      </div>
    </div>
  );
}
