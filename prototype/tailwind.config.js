export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ink: '#1B1A17', library: '#3A2416', olive: '#243B2E', burgundy: '#6B2A2A', navy: '#1F2E44', gold: '#B78B57', goldlight: '#E2C08A', parchment: '#DBC7A7', ivory: '#F6EFE3' },
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Noto Naskh Arabic"', 'serif'],
        type: ['"Courier Prime"', '"IBM Plex Sans Arabic"', 'monospace'],
        sans: ['Inter', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
      },
      boxShadow: { book: '0 18px 30px -10px rgba(0,0,0,.75)', page: '0 24px 60px -20px rgba(0,0,0,.7)' },
    },
  },
  plugins: [],
};
