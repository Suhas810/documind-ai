/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: '#000000',
        sidebar: '#181818',
        card: '#181818',
        elevated: '#272727',
        accent: '#F5F5F5',
        mint: '#A3A3A3',
        line: '#313131',
        muted: '#9B9B9B',
      },
    },
  },
  plugins: [],
}
