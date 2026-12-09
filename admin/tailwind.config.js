/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B1F3A', light: '#16325C' },
        accent: { DEFAULT: '#F5B301', dark: '#D99E00' },
      },
    },
  },
  plugins: [],
}