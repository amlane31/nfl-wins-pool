/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        pool: {
          bg: '#0b1120',
          bg2: '#0f172a',
          card: '#111d32',
          accent: '#06d6a0',
          'accent-dim': 'rgba(6,214,160,0.12)',
          gold: '#fbbf24',
          orange: '#f97316',
          text: '#e8ecf4',
          'text-mid': '#8b9dc3',
          'text-dim': '#4a5e80',
          border: '#1c2d4a',
        }
      },
      fontFamily: {
        display: ['Bebas Neue', 'Oswald', 'sans-serif'],
        body: ['DM Sans', 'Segoe UI', 'sans-serif'],
        mono: ['IBM Plex Mono', 'Consolas', 'monospace'],
      }
    },
  },
  plugins: [],
};
