import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        surface: {
          canvas: '#FAF7F2',
          card: '#FFFFFF',
          muted: '#F4EFE6',
          subtle: '#EAE2D6',
        },
        navy: {
          DEFAULT: '#0F1B2D',
          secondary: '#415067',
          muted: '#66758B',
        },
        teal: {
          DEFAULT: '#0F766E',
          hover: '#0D5E58',
          soft: '#E6F4F1',
          border: '#B5DDD6',
        },
        saffron: {
          DEFAULT: '#D97706',
          deep: '#B45309',
          soft: '#FEF3C7',
          border: '#FDE68A',
        },
      },
      keyframes: {
        'border-beam': {
          '100%': { 'offset-distance': '100%' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(220%)' },
        },
      },
      animation: {
        'border-beam': 'border-beam 8s infinite linear',
        shimmer: 'shimmer 2.8s infinite ease-in-out',
      },
    },
  },
  plugins: [],
} satisfies Config
