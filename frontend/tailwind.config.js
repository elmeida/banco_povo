/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Montserrat', 'sans-serif'],
      },
      colors: {
        // Verde principal — cor dominante da logo
        primary: {
          50:  '#edf7f0',
          100: '#d0ecda',
          200: '#a4d9b5',
          300: '#72c48e',
          400: '#42ab68',
          500: '#1e8b35',    // verde médio da logo
          600: '#187a2d',
          700: '#116624',
          800: '#0c4f1c',    // verde escuro da logo
          900: '#083315',    // sidebar
          950: '#051f0d',
        },
        // Amarelo/Ouro — destaque da logo
        gold: {
          50:  '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f5c518',    // amarelo logo
          600: '#d97706',
          700: '#b45309',
        },
        // Azul-ardósia — elemento de fundo da logo
        slate: {
          50:  '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        },
      },
    },
  },
  plugins: [],
}
