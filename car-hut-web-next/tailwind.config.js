/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Midnight + Amber palette
        bg: '#0F1012',
        surface: '#1B1C20',
        border: '#2A2C31',
        text: '#F4F4F5',
        muted: '#A1A1AA',
        accent: {
          DEFAULT: '#F5A524',
          on: '#111111',
        },
      },
    },
  },
  plugins: [],
}
