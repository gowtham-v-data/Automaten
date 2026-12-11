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
          50: '#F8F8FC',
          100: '#EEECFF',
          200: '#DCD8FF',
          300: '#BEB6FF',
          400: '#8F85FF',
          500: '#635BFF',
          600: '#635BFF',
          700: '#5249F5',
          800: '#4338CA',
          900: '#312E81',
        },
        chrome: {
          bg: '#F4F4F6',
          surface: '#FFFFFF',
          hover: '#ECECF1',
          active: '#EEECFF',
          border: '#E4E4EA',
          text: '#111827',
          'text-secondary': '#6B7280',
        },
      },
    },
  },
  plugins: [],
}
