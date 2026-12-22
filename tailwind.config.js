/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#0B0714',
          900: '#100A1C',
          850: '#140D24',
          800: '#1A1230',
          700: '#241840',
          600: '#322455',
        },
        violet: {
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
        },
        neon: {
          amber: '#FFB020',
          orange: '#FF6B35',
          coral: '#FF4757',
          cyan: '#22D3EE',
          green: '#34D399',
          violet: '#A855F7',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        glass: 'inset 0 1px 0 0 rgba(167,139,250,0.08), 0 8px 32px rgba(0,0,0,0.45)',
        'glow-violet': '0 0 24px rgba(139,92,246,0.35)',
        'glow-amber': '0 0 24px rgba(255,176,32,0.35)',
      },
    },
  },
  plugins: [],
};
