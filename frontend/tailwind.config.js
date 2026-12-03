/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Mahesh Organics: sage, cream, forest, terracotta, and honey.
        brand: {
          DEFAULT: '#E7AE45',
          light: '#1E6B3E',
          dark: '#0F4A2A',
        },
        gold: {
          DEFAULT: '#E7AE45',
          light: '#F0C56E',
          dark: '#9A6A12',
        },
        accent: {
          DEFAULT: '#B07418',
          light: '#C98A2B',
          dark: '#7E4F0C',
        },
        warmgray: '#9C968C',
        cream: '#FBF6EC',
        sage: {
          DEFAULT: '#F3E9D6',
          dark: '#E7DAC0',
        },
        brown: {
          DEFAULT: '#B07418',
          light: '#C98A2B',
        },
        ink: {
          DEFAULT: '#2B2B2B',
          soft: '#34332F',
          line: '#9C968C',
        },
        luxe: {
          bg: '#FBF6EC',
          ink: '#0F4A2A',
          gold: '#B07418',
          bronze: '#0F4A2A',
          line: '#9C968C',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        tamil: ['"Noto Serif Tamil"', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0,0,0,0.18)',
        glow: '0 0 30px rgba(176,116,24,0.24)',
        luxe: '0 24px 60px -20px rgba(15,74,42,0.18)',
        'luxe-sm': '0 12px 30px -12px rgba(15,74,42,0.14)',
      },
      borderRadius: {
        luxe: '24px',
        'luxe-lg': '30px',
      },
      backgroundImage: {
        'hero-gradient': 'linear-gradient(120deg,#0F4A2A 0%,#3F8F5B 55%,#B07418 100%)',
        'gold-sheen': 'linear-gradient(120deg,#E7AE45 0%,#F0C56E 45%,#B07418 100%)',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        blob: {
          '0%,100%': { transform: 'translate(0,0) scale(1)' },
          '33%': { transform: 'translate(30px,-40px) scale(1.1)' },
          '66%': { transform: 'translate(-20px,20px) scale(0.95)' },
        },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        countUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        shimmer: 'shimmer 1.5s infinite',
        blob: 'blob 18s ease-in-out infinite',
        marquee: 'marquee 30s linear infinite',
        'fade-in-up': 'fadeInUp 0.5s ease-out both',
        'scale-in': 'scaleIn 0.4s ease-out both',
        'slide-in-right': 'slideInRight 0.4s ease-out both',
        'count-up': 'countUp 0.6s ease-out both',
      },
    },
  },
  plugins: [],
};
