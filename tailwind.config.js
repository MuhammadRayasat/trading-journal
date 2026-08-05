/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#08090B',
          900: '#0C0E11',
          850: '#111318',
          800: '#161922',
          700: '#1E222C',
          600: '#2A2F3B',
          500: '#3D4453',
          400: '#5B6274',
          300: '#848B9C',
          200: '#B4B9C4',
          100: '#E4E6EA',
        },
        profit: {
          DEFAULT: '#2FD675',
          dim: '#1B8A4C',
          bg: 'rgba(47,214,117,0.10)',
        },
        loss: {
          DEFAULT: '#F0495A',
          dim: '#A32E3A',
          bg: 'rgba(240,73,90,0.10)',
        },
        signal: {
          DEFAULT: '#F4C430',
          dim: '#B8901C',
          bg: 'rgba(244,196,48,0.10)',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        body: ['var(--font-body)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      boxShadow: {
        panel: '0 1px 0 0 rgba(255,255,255,0.03) inset, 0 20px 40px -20px rgba(0,0,0,0.6)',
        glow: '0 0 0 1px rgba(47,214,117,0.15), 0 0 24px -4px rgba(47,214,117,0.25)',
      },
      backgroundImage: {
        'grid-fade': 'linear-gradient(to bottom, rgba(244,196,48,0.06), transparent 60%)',
      },
    },
  },
  plugins: [],
};
