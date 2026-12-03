/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: '#0B0D12',
        sidebar: '#10131B',
        card: '#151923',
        elevated: '#1B2030',
        accent: '#8B7CFF',
        mint: '#5CE1C6',
        line: '#252B38',
        muted: '#9299AA',
      },
    },
  },
  plugins: [],
}
