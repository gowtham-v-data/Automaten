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
          50: '#FAF9F4',
          100: '#E5F0E8',
          200: '#B7D9C1',
          300: '#8EC4A0',
          400: '#4F9A6E',
          500: '#0F5132',
          600: '#0F5132',
          700: '#0B3F26',
          800: '#082E1C',
          900: '#051F13',
        },
        chrome: {
          bg: '#FAF9F4',
          surface: '#FFFFFF',
          hover: '#F2EFE6',
          active: '#E7E3D7',
          border: '#D6D3C8',
          text: '#0F241A',
          'text-secondary': '#5A6760',
        },
      },
    },
  },
  plugins: [],
}
