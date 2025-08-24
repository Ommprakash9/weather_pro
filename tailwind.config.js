/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./public/index.html","./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui']
      },
      backgroundImage: {
        'mesh': "radial-gradient(1200px 800px at 20% 10%, rgba(56,189,248,0.12), transparent 60%), radial-gradient(1000px 800px at 80% 20%, rgba(244,114,182,0.12), transparent 60%), radial-gradient(900px 600px at 50% 80%, rgba(167,139,250,0.12), transparent 60%)"
      },
      boxShadow: {
        'glow': '0 0 60px 10px rgba(59,130,246,0.25)',
      }
    },
  },
  plugins: [],
}
