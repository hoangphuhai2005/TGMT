/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      keyframes: {
        laserScan: {
          '0%': { top: '4%', opacity: '0.9' },
          '50%': { top: '92%', opacity: '1' },
          '100%': { top: '4%', opacity: '0.9' },
        },
      },
      animation: {
        'laser-scan': 'laserScan 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
