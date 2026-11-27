/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#142B4A', 50: '#eef3f9', 100: '#d8e2f0', 700: '#1b3a63', 800: '#142B4A', 900: '#0e2036' },
        brand: { DEFAULT: '#2868D7', 50: '#eef4fd', 600: '#1f56b8', 700: '#1a468f' },
        surface: '#F4F7FB',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(20,43,74,0.08), 0 4px 14px rgba(20,43,74,0.05)',
      },
    },
  },
  plugins: [],
};
