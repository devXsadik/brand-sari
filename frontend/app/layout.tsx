import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Inter, Inter_Tight } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers/Providers';
import { PillNavbar } from '@/components/layout/PillNavbar';
import { Announcement } from '@/components/layout/Marquee';
import { Footer } from '@/components/layout/Footer';
import { CartDrawer } from '@/components/layout/CartDrawer';
import { WishlistDrawer } from '@/components/layout/WishlistDrawer';
import { CurtainIntro } from '@/components/intro/CurtainIntro';
import { INTRO_KEY } from '@/lib/constants';
import { Toaster } from '@/components/ui/Toast';
import { StoreOnly } from '@/components/layout/StoreOnly';

const heading = Inter_Tight({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-heading', display: 'swap' });
const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
// editorial serif for display type, italics and the wordmark
const serif = Cormorant_Garamond({ subsets: ['latin'], style: ['normal', 'italic'], weight: ['400', '500', '600'], variable: '--font-serif', display: 'swap' });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'RESHAM — Handwoven Sarees of Bengal', template: '%s · RESHAM' },
  description:
    'Jamdani, Rajshahi silk, Katan, Tangail, Muslin and bridal Benarasi, handwoven across Bangladesh and styled head to toe in our Dhaka atelier.',
  openGraph: { type: 'website', siteName: 'RESHAM', locale: 'en_BD' },
};

export const viewport: Viewport = {
  themeColor: '#faf7f2',
  width: 'device-width',
  initialScale: 1,
};

// Runs before paint: hide the curtain if it already played this session.
const introGate = `try{if(sessionStorage.getItem('${INTRO_KEY}'))document.documentElement.dataset.intro='seen'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introGate }} />
        {/* ৳ glyph only (text= subset, ~2KB) — Inter has no Bengali taka sign */}
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@500;600&text=%E0%A7%B3&display=swap" />
      </head>
      <body>
        <Providers>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
            Skip to content
          </a>
          <StoreOnly>
            <CurtainIntro />
            <Announcement />
            <PillNavbar />
          </StoreOnly>
          <main id="main">{children}</main>
          <StoreOnly>
            <Footer />
          </StoreOnly>
          <CartDrawer />
          <WishlistDrawer />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
