/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        navy: {
          50: '#F0F4FA',
          100: '#D9E2F2',
          200: '#B4C6E6',
          300: '#84A2D5',
          400: '#537BC0',
          500: '#2E59A3',
          600: '#1B3F7B',
          700: '#142F5E',
          800: '#0E2246',
          900: '#091630',
        },
        teal: {
          50: '#ECFDFB',
          100: '#D1FAF5',
          200: '#A5F3EA',
          300: '#6AE6DA',
          400: '#2DD0C2',
          500: '#0D9488',
          600: '#0B7C73',
          700: '#0D625C',
          800: '#104E4A',
          900: '#123F3C',
        },
        ice: {
          50: '#F5FAFF',
          100: '#EBF5FF',
          200: '#D6EBFF',
          300: '#ADD6FF',
          400: '#75B8FF',
          500: '#3B95F5',
        },
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(14, 34, 70, 0.06), 0 1px 4px -1px rgba(14, 34, 70, 0.04)',
        card: '0 8px 30px -6px rgba(14, 34, 70, 0.08), 0 2px 8px -2px rgba(14, 34, 70, 0.04)',
        elevated: '0 20px 45px -12px rgba(14, 34, 70, 0.14)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
    },
  },
  plugins: [],
};
