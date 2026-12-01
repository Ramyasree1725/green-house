/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        emeraldForest: '#064e3b',
        emeraldDeep: '#022c22',
        emeraldMint: '#ecfdf5',
      },
    },
  },
  plugins: [],
};
