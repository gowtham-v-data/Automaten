/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./frontend/src/**/*.{ts,tsx}', './frontend/index.html'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        orbit: {
          50: '#FDFBF8',
          100: '#FAF5EC',
          200: '#EFE3D0',
          300: '#DEC6A4',
          400: '#C49B6C',
          500: '#9C7448',
          600: '#9C7448',
          700: '#856038',
          800: '#6B4C2B',
          900: '#4F371E',
        },
        chrome: {
          bg: '#FFFFFF',
          surface: '#FAF6F0',
          hover: '#F2EAE0',
          active: '#E8DDD0',
          border: '#E5DACB',
          text: '#1F1A14',
          'text-secondary': '#6B5E50',
        },
      },
    },
  },
  plugins: [],
}
