/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./frontend/src/**/*.{ts,tsx}', './frontend/index.html'],
  theme: {
    extend: {
      colors: {
        orbit: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        },
        chrome: {
          bg: '#ffffff',
          surface: '#f8fafc',
          hover: '#f1f5f9',
          active: '#e2e8f0',
          border: '#e2e8f0',
          text: '#0f172a',
          'text-secondary': '#475569',
        }
      }
    }
  },
  plugins: []
}
