import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          50:  '#fdf8ec',
          100: '#f9edcc',
          200: '#f3d995',
          300: '#ecc15a',
          400: '#e8a93a',
          500: '#C9A84C',
          600: '#b08030',
          700: '#8a6228',
          800: '#6e4e27',
          900: '#5c4124',
        },
        silver: {
          50:  '#ffffff',
          100: '#f8f9fa',
          200: '#f1f3f5',
          300: '#e9ecef',
          400: '#dee2e6',
          500: '#ced4da',
          600: '#A8B5C1',
          700: '#8d9ba8',
          800: '#6c7a87',
          900: '#4a5568',
        },
        dark: {
          50:  '#2a2a2a',
          100: '#222222',
          200: '#1a1a1a',
          300: '#141414',
          400: '#0e0e0e',
          500: '#0a0a0a',
          600: '#080808',
          700: '#050505',
          800: '#030303',
          900: '#000000',
        },
        // New redesign tokens
        midnight: {
          DEFAULT: '#0F1628',
          light: '#1C2E5E',
        },
        ivory: '#FAFAF8',
        charcoal: '#2D2D2D',
        grey: '#9CA3AF',
        'grey-light': '#F3F4F6',
        ruby: '#EF4444',
        emerald: '#059669',
        amber: '#F59E0B',
        sapphire: '#3B82F6',
        'gold-cadran': '#D4AF37',
        'gold-light': '#F0E6C8',
        'gold-pale': '#FEF9EC',
        'border-cadran': '#E8E2D5',
      },
      fontFamily: {
        serif: ['var(--font-poppins)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-poppins)', 'system-ui', 'sans-serif'],
        body: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        playfair: ['var(--font-poppins)', 'system-ui', 'sans-serif'],
        dm: ['var(--font-dm)', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #C9A84C 0%, #E8C97A 50%, #C9A84C 100%)',
        'dark-gradient': 'linear-gradient(180deg, #0e0e0e 0%, #1a1a1a 100%)',
      },
      animation: {
        'shimmer': 'shimmer 2s linear infinite',
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'fade-up': 'fadeUp 0.6s ease both',
        'fade-left': 'fadeLeft 0.7s ease both',
        'shimmer-bar': 'shimmerBar 3s infinite',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeLeft: {
          from: { opacity: '0', transform: 'translateX(30px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        shimmerBar: {
          '0%, 100%': { opacity: '0' },
          '50%': { opacity: '1' },
        },
      },
      borderRadius: {
        'cadran-sm': '4px',
        'cadran-md': '6px',
        'cadran-lg': '10px',
      },
    },
  },
  plugins: [],
}

export default config
