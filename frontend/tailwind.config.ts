import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './hooks/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--c-bg) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        maroon: {
          DEFAULT: 'rgb(var(--c-maroon) / <alpha-value>)',
          2: 'rgb(var(--c-maroon-2) / <alpha-value>)',
          deep: 'rgb(var(--c-maroon-deep) / <alpha-value>)',
        },
        gold: 'rgb(var(--c-gold) / <alpha-value>)',
        crimson: 'rgb(var(--c-crimson) / <alpha-value>)',
      },
      fontFamily: {
        heading: ['var(--font-heading)', '"Noto Sans Bengali"', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', '"Noto Sans Bengali"', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        accent: ['var(--font-serif)', 'Georgia', 'serif'],
        display: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      fontSize: {
        h1: ['clamp(54px, 7.2vw, 116px)', { lineHeight: '0.94', letterSpacing: '-0.02em' }],
        h2: ['clamp(44px, 5.4vw, 84px)', { lineHeight: '0.98', letterSpacing: '-0.015em' }],
      },
      borderRadius: { card: '14px', 'card-lg': '18px' },
      boxShadow: {
        soft: '0 24px 48px -28px rgb(40 22 16 / 0.22), 0 2px 6px -2px rgb(40 22 16 / 0.06)',
        lift: '0 40px 80px -36px rgb(58 6 14 / 0.35)',
        glass: '0 18px 40px -24px rgb(40 22 16 / 0.28), inset 0 1px 0 rgb(255 255 255 / 0.7)',
      },
      backgroundImage: {
        'maroon-grad': 'linear-gradient(120deg, rgb(var(--c-maroon)) 0%, rgb(var(--c-maroon-2)) 100%)',
        'accent-grad': 'linear-gradient(100deg, rgb(var(--c-maroon)) 10%, rgb(var(--c-maroon-2)) 95%)',
      },
      transitionTimingFunction: { silk: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        shimmer: { from: { backgroundPosition: '200% 0' }, to: { backgroundPosition: '-200% 0' } },
      },
      animation: {
        marquee: 'marquee var(--marquee-duration, 40s) linear infinite',
        shimmer: 'shimmer 2.4s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
