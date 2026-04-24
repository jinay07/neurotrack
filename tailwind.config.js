/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: '#4A90D9',
        secondary: '#7EC8A0',
        accent: '#FFB347',
        background: '#F0F6FF',
        card: '#FFFFFF',
        text: '#2D3A4A',
        muted: '#8FA3B8',
        danger: '#E57373',
        success: '#81C784',
        warning: '#FFD54F',
        dysgraphia: '#A78BFA',
        dyslexia: '#60A5FA',
        asd: '#34D399',
        adhd: '#FB923C',
      },
      fontFamily: {
        sans: ['Nunito_400Regular', 'sans-serif'],
        semibold: ['Nunito_600SemiBold', 'sans-serif'],
        bold: ['Nunito_700Bold', 'sans-serif'],
        extrabold: ['Nunito_800ExtraBold', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
