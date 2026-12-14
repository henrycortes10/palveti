import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        vinotinto: {
          50: "#fdf2f4",
          100: "#fce7eb",
          200: "#f9d0d9",
          300: "#f4a9ba",
          400: "#ec7793",
          500: "#df486f",
          600: "#c42854",
          700: "#9e1c42",
          800: "#7a1c33",
          900: "#63182c",
          950: "#390916",
        },
        cyber: {
          bg: "#070912",
          surface: "#0d111d",
          card: "#121829",
          border: "#232e4a",
          pink: "#ff2e88",
          cyan: "#00f0ff",
          amber: "#ffb800",
          emerald: "#00e599",
        },
      },
      boxShadow: {
        "neon-wine": "0 0 20px rgba(255, 46, 136, 0.25), 0 0 40px rgba(122, 28, 51, 0.2)",
        "neon-cyan": "0 0 20px rgba(0, 240, 255, 0.22)",
        "neon-card": "0 0 0 1px rgba(255, 46, 136, 0.16), 0 10px 30px -10px rgba(0, 0, 0, 0.7)",
      },
    },
  },
  plugins: [],
};

export default config;
