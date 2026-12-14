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
        accent: ['var(--font-accent)', 'Georgia', 'serif'],
        display: ['var(--font-display)', 'Impact', 'sans-serif'],
      },
      fontSize: {
        h1: ['clamp(44px, 6.4vw, 96px)', { lineHeight: '0.98', letterSpacing: '-0.035em' }],
        h2: ['clamp(40px, 5vw, 72px)', { lineHeight: '1', letterSpacing: '-0.03em' }],
      },
      borderRadius: { card: '24px', 'card-lg': '28px' },
      boxShadow: {
        soft: '0 30px 60px -20px rgb(43 43 53 / 0.18), 0 12px 24px -12px rgb(43 43 53 / 0.12)',
        lift: '0 50px 90px -30px rgb(107 15 26 / 0.35)',
        glass: '0 20px 50px -20px rgb(43 43 53 / 0.25), inset 0 1px 0 rgb(255 255 255 / 0.6)',
      },
      backgroundImage: {
        'maroon-grad': 'linear-gradient(120deg, rgb(var(--c-maroon)) 0%, rgb(var(--c-maroon-2)) 100%)',
        'accent-grad': 'linear-gradient(100deg, rgb(var(--c-crimson)) 10%, rgb(var(--c-gold)) 95%)',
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
