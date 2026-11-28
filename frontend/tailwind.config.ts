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
          canvas: '#FAF9F6',
          card: '#FFFFFF',
          muted: '#F3F1EC',
          subtle: '#EAE7DF',
        },
        navy: {
          DEFAULT: '#0F1B2D',
          secondary: '#425269',
          muted: '#66758B',
        },
        teal: {
          DEFAULT: '#0F766E',
          hover: '#0D625B',
          soft: '#E6F3F1',
          border: '#B8DDD8',
        },
      },
    },
  },
  plugins: [],
} satisfies Config
