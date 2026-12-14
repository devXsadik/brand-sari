'use client';

import Link from 'next/link';
import { ArrowRight, Clock, LoaderCircle, MapPin, Phone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiErrorMessage, mutations } from '@/lib/api';
import { Logo } from './Logo';

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      ['Shop all', '/shop'],
      ['Looks', '/#try-the-look'],
      ['Bridal', '/#bridal'],
      ['The Weave', '/#the-weave'],
    ],
  },
  {
    title: 'Care',
    links: [
      ['Care guide', '/care'],
      ['Shipping', '/shipping'],
      ['Returns', '/returns'],
      ['Contact', '/contact'],
    ],
  },
] as const;

// brand marks (lucide no longer ships brand icons)
const SOCIALS = [
  {
    label: 'Instagram',
    href: 'https://instagram.com',
    path: 'M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2zm0 4.7a5.1 5.1 0 1 0 0 10.2 5.1 5.1 0 0 0 0-10.2zm0 8.4a3.3 3.3 0 1 1 0-6.6 3.3 3.3 0 0 1 0 6.6zm5.3-9.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z',
  },
  {
    label: 'Facebook',
    href: 'https://facebook.com',
    path: 'M13.5 21.9v-8h2.7l.4-3.1h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.6V4.5c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.3H7.6v3.1h2.7v8h3.2z',
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com',
    path: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.7 19 12 19 12 19s6.3 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z',
  },
];

export function Footer() {
  return (
    <footer className="relative mt-0 overflow-clip bg-maroon-deep text-white/75">
      <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-gold/10 blur-[100px]" />

      <div className="container-x relative grid gap-12 pb-10 pt-16 sm:pt-20 lg:grid-cols-[1.3fr_0.7fr_0.7fr_1.3fr] lg:gap-10">
        <div>
          <Logo className="!items-start" />
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed">
            RESHAM began with one Tangail loom and a grandmother&apos;s trunk of saris. Today forty-two master weavers across Bangladesh make every piece we sell, one saree at a time.
          </p>
          <div className="mt-6 flex gap-2">
            {SOCIALS.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={`RESHAM on ${s.label}`}
                className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-gold hover:text-maroon-deep"
              >
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-current" aria-hidden>
                  <path d={s.path} />
                </svg>
              </a>
            ))}
          </div>
        </div>

        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="font-heading text-xs font-semibold uppercase tracking-[0.24em] text-gold">{c.title}</p>
            <ul className="mt-5 space-y-3">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-[15px] transition hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="space-y-8">
          <Newsletter />
          <div className="space-y-2.5 text-sm">
            <p className="font-heading text-xs font-semibold uppercase tracking-[0.24em] text-gold">The store</p>
            <p className="flex gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden /> House 12, Road 7, Dhanmondi, Dhaka 1205
            </p>
            <p className="flex gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden /> Sat – Thu, 11am – 9pm · Friday from 3pm
            </p>
            <p className="flex gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden /> 01711-000000
            </p>
          </div>
        </div>
      </div>

      {/* giant wordmark */}
      <div aria-hidden className="pointer-events-none select-none px-2 text-center font-serif text-[clamp(64px,16vw,260px)] font-medium uppercase leading-[0.85] tracking-[0.06em] text-white/[0.05]">
        Resham
      </div>

      <div className="container-x relative flex flex-col gap-2 border-t border-white/10 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 RESHAM. Handwoven in Bangladesh.</p>
        <p className="font-accent italic">Silk, woven slow.</p>
      </div>
    </footer>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<{ kind: 'idle' | 'busy' | 'ok' | 'err'; msg?: string }>({ kind: 'idle' });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState({ kind: 'busy' });
    try {
      const res = await mutations.newsletter(email);
      setState({ kind: 'ok', msg: res.message });
      setEmail('');
    } catch (err) {
      setState({ kind: 'err', msg: apiErrorMessage(err) });
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="nl-email" className="font-heading text-xs font-semibold uppercase tracking-[0.24em] text-gold">
        Letters from the loom
      </label>
      <p className="mt-2 text-sm">New weaves and bridal previews, twice a month.</p>
      <div className="mt-4 flex h-12 items-center rounded-full bg-white/10 p-1 pl-5 ring-1 ring-white/15 focus-within:ring-gold/60">
        <input
          id="nl-email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/40"
        />
        <button
          type="submit"
          disabled={state.kind === 'busy'}
          aria-label="Subscribe"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold text-maroon-deep transition hover:scale-105 disabled:opacity-60"
        >
          {state.kind === 'busy' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
        </button>
      </div>
      <p role="status" className={`mt-2 min-h-[1.25rem] text-xs ${state.kind === 'err' ? 'text-[#ffb3bd]' : 'text-gold'}`}>
        {state.kind === 'ok' || state.kind === 'err' ? state.msg : ''}
      </p>
    </form>
  );
}
