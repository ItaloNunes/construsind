import type { Config } from 'tailwindcss';

// Paleta tirada do material oficial da Construsind 2027.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        marinho: { DEFAULT: '#0B1F55', 950: '#050E2B', 900: '#081640', 800: '#0B1F55', 700: '#13307A', 600: '#1C44A3' },
        laranja: { DEFAULT: '#FF7A00', 600: '#E86A00', 400: '#FF9A3D', 200: '#FFD2A6' },
        celeste: '#1565C0',
        creme: '#F5F2EC',
        tinta: '#0E1A33',
      },
      fontFamily: {
        display: ['"Outfit Variable"', 'Outfit', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
      },
      maxWidth: { conteudo: '1240px' },
      transitionTimingFunction: { suave: 'cubic-bezier(.22,1,.36,1)' },
    },
  },
  plugins: [],
} satisfies Config;
