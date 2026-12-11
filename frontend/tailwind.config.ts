import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: {
          DEFAULT: '#F3F1EC',
          card: '#FCFBF8',
          muted: '#E9E6DF',
          subtle: '#DAD6CC',
        },
        obsidian: {
          DEFAULT: '#1E293B',
          raised: '#283548',
          muted: '#334155',
        },
        ink: {
          DEFAULT: '#111827',
          secondary: '#4B5563',
          muted: '#6B7280',
        },
        // Primary Signal Accent (Selective Vermilion Red)
        cobalt: {
          DEFAULT: '#DC3E26',
          hover: '#BF311B',
          soft: '#FDECE9',
          border: '#F7C4BC',
        },
        // Neutral Slate Secondary Accent (keeps red selective rather than everywhere)
        telemetry: {
          DEFAULT: '#334155',
          soft: '#F1F5F9',
          border: '#CBD5E1',
        },
        signal: {
          emerald: '#0E7C5B',
          'emerald-soft': '#E7F5F0',
          'emerald-border': '#A7DEC9',
          ochre: '#B45309',
          'ochre-soft': '#FEF4E6',
          'ochre-border': '#F7D7A8',
          crimson: '#B91C1C',
          'crimson-soft': '#FEECEC',
          'crimson-border': '#F9C4C4',
        },
      },
      keyframes: {
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(calc(-100% - var(--gap)))' },
        },
        'orbit-spin': {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        'orbit-counter': {
          from: { transform: 'rotate(360deg)' },
          to: { transform: 'rotate(0deg)' },
        },
      },
      animation: {
        marquee: 'marquee var(--duration, 34s) linear infinite',
        'orbit-spin': 'orbit-spin var(--orbit-duration, 24s) linear infinite',
        'orbit-counter': 'orbit-counter var(--orbit-duration, 24s) linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
