/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./cloudflare-pages/public/**/*.html",
  ],
  theme: {
    extend: {
      colors: {
        ink:    '#0A0A0C',
        accent: '#10B981',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"',    'ui-monospace',  'monospace'],
      },
    },
  },
  plugins: [],
};
