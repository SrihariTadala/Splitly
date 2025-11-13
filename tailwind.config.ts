import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: 'class',
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#3f7f73',
          50: '#f0f7f6',
          100: '#dceeed',
          200: '#b9ddda',
          300: '#8bc4be',
          400: '#5ea49d',
          500: '#3f7f73',
          600: '#326659',
          700: '#2a5249',
          800: '#25443d',
          900: '#223a34',
        },
        secondary: {
          DEFAULT: '#d6bfa3',
          50: '#faf8f4',
          100: '#f4ede4',
          200: '#e9dbc9',
          300: '#d6bfa3',
          400: '#c7a482',
          500: '#b88a64',
          600: '#a67658',
          700: '#89604a',
          800: '#6f5040',
          900: '#5a4235',
        },
        accent: '#a49fe8',
        background: '#fafaf7',
        dark: '#111827',
      },
    },
  },
  plugins: [],
};
export default config;
