/** @type {import('tailwindcss').Config} */
export default {
  content: ['../src/**/*.{js,jsx,ts,tsx}', '../index.html'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
      },
      colors: {
        // Brand primaries
        teal: {
          DEFAULT: '#0d9488',
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
        },
        coral: {
          DEFAULT: '#e63946',
          light: '#f87171',
          dark: '#c52d3a',
        },
        passport: {
          dark: '#1a1a2e',
        },
        paper: {
          DEFAULT: '#faf9f6',
        },
        gold: {
          DEFAULT: '#f59e0b',
        },
        border: {
          DEFAULT: '#eeeeee',
        },
      },
      borderRadius: {
        card: '14px',
        modal: '20px',
        tooltip: '10px',
      },
      boxShadow: {
        glow: '0 0 40px rgba(13,148,136,0.2)',
      },
      animation: {
        float: 'float 3s ease-in-out infinite',
        'stamp-in': 'stampIn 0.15s ease-out',
        'shake': 'shake 0.2s ease-in-out',
        'score-float': 'scoreFloat 1s ease-out forwards',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        stampIn: {
          '0%': { transform: 'scale(1.5)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-4px)' },
          '75%': { transform: 'translateX(4px)' },
        },
        scoreFloat: {
          '0%': { transform: 'translateY(0)', opacity: '1' },
          '100%': { transform: 'translateY(-30px)', opacity: '0' },
        },
      },
    },
  },
  plugins: [],
};
