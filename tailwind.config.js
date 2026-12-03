/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./frontend/src/**/*.{ts,tsx}', './frontend/index.html'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        orbit: {
          50: '#f0f4ff',
          100: '#dbe4ff',
          200: '#bac8ff',
          300: '#91a7ff',
          400: '#748ffc',
          500: '#5c7cfa',
          600: '#4c6ef5',
          700: '#4263eb',
          800: '#3b5bdb',
          900: '#364fc7',
        },
        chrome: {
          bg: '#202124',
          surface: '#292a2d',
          hover: '#35363a',
          active: '#44454a',
          border: '#3c4043',
          text: '#e8eaed',
          'text-secondary': '#9aa0a6',
        }
      }
    }
  },
  plugins: []
}
