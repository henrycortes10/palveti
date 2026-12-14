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
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        // Paleta oficial PALVETI — Vinotinto Noble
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
        // Alias mapeado al mismo Vinotinto para mantener consistencia total sin alterar componentes
        terracotta: {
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
        // Superficies claras neutras con sutil matiz marfil/vino (sin tonos café)
        linen: {
          50: "#fffdfd",
          100: "#faf6f7",
          200: "#f3eaec",
          300: "#e6d8dc",
          400: "#cfb9bf",
        },
        // Modo oscuro elegante en vino profundo / pizarra borgoña
        obsidian: {
          bg: "#0c090b",
          surface: "#140e12",
          card: "#1b1318",
          elevated: "#261a21",
          border: "#382530",
          amber: "#f06a8f",
          terracotta: "#df486f",
          sage: "#34d399",
        },
        // Alias heredados armonizados en borgoña oscuro
        cyber: {
          bg: "#0c090b",
          surface: "#140e12",
          card: "#1b1318",
          border: "#382530",
          pink: "#f06a8f",
          cyan: "#f4a9ba",
          amber: "#f59e0b",
          emerald: "#34d399",
        },
      },
      boxShadow: {
        atelier: "0 1px 2px rgba(57, 9, 22, 0.04), 0 8px 24px -12px rgba(57, 9, 22, 0.12)",
        "atelier-lg": "0 4px 12px rgba(57, 9, 22, 0.06), 0 20px 44px -18px rgba(57, 9, 22, 0.18)",
        "obsidian-card": "0 0 0 1px rgba(223, 72, 111, 0.14), 0 14px 34px -14px rgba(0, 0, 0, 0.78)",
        "neon-wine": "0 8px 26px -8px rgba(196, 40, 84, 0.42)",
        "neon-cyan": "0 8px 24px -8px rgba(240, 106, 143, 0.3)",
        "neon-card": "0 0 0 1px rgba(223, 72, 111, 0.16), 0 12px 30px -12px rgba(0, 0, 0, 0.76)",
      },
    },
  },
  plugins: [],
};

export default config;
