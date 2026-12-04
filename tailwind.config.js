/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#F0F7F2',
          100: '#DCEEE2',
          200: '#B9DCC6',
          300: '#8CC2A2',
          400: '#5CA37A',
          500: '#3E8A5E',
          600: '#2E7049',
          700: '#27593C',
          800: '#1F4731',
          900: '#1B3A2A',
          950: '#0E2118',
        },
        secondary: {
          50: '#F4F9EC',
          100: '#E4F1D3',
          200: '#C9E3A8',
          300: '#A8CF75',
          400: '#8BBB4E',
          500: '#6FA03A',
          600: '#557F2C',
          700: '#426324',
          800: '#364F20',
          900: '#2E431D',
        },
        earth: {
          50: '#FAF9F5',
          100: '#F3EEE4',
          200: '#E5DBC8',
          300: '#D3C2A4',
          400: '#BFA984',
          500: '#A98F68',
          600: '#8C7350',
          700: '#6F5B40',
          800: '#544634',
          900: '#3D3428',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(27, 58, 42, 0.04), 0 4px 12px rgba(27, 58, 42, 0.06)',
        lifted: '0 2px 4px rgba(27, 58, 42, 0.06), 0 12px 28px rgba(27, 58, 42, 0.12)',
      },
      animation: {
        'fade-up': 'fadeUp 0.5s ease-out both',
        'fade-in': 'fadeIn 0.4s ease-out both',
      },
      keyframes: {
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
