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
        // Nueva paleta PALVETI v2 — "Atelier & Horno"
        terracotta: {
          50: "#fdf6f3",
          100: "#faeae3",
          200: "#f5d3c5",
          300: "#ecb49d",
          400: "#df8a68",
          500: "#cc6640",
          600: "#b44a2d",
          700: "#963922",
          800: "#7a2f1e",
          900: "#64281b",
          950: "#36120b",
        },
        linen: {
          50: "#fffdf9",
          100: "#f7f3ec",
          200: "#eee7dc",
          300: "#e2d7c7",
          400: "#cbbca6",
        },
        obsidian: {
          bg: "#0e0c0b",
          surface: "#161311",
          card: "#1d1815",
          elevated: "#26201c",
          border: "#322a24",
          amber: "#e59a3c",
          terracotta: "#e06d4b",
          sage: "#4ade80",
        },
        // Tokens heredados armonizados con la paleta v2 para compatibilidad total en todos los módulos
        vinotinto: {
          50: "#fdf6f3",
          100: "#faeae3",
          200: "#f5d3c5",
          300: "#ecb49d",
          400: "#df8a68",
          500: "#cc6640",
          600: "#b44a2d",
          700: "#963922",
          800: "#7a2f1e",
          900: "#64281b",
          950: "#36120b",
        },
        cyber: {
          bg: "#0e0c0b",
          surface: "#161311",
          card: "#1d1815",
          border: "#322a24",
          pink: "#e59a3c",
          cyan: "#d9a45b",
          amber: "#f5b041",
          emerald: "#34d399",
        },
      },
      boxShadow: {
        atelier: "0 1px 2px rgba(42, 28, 18, 0.04), 0 8px 24px -12px rgba(42, 28, 18, 0.12)",
        "atelier-lg": "0 4px 12px rgba(42, 28, 18, 0.06), 0 20px 44px -18px rgba(42, 28, 18, 0.18)",
        "obsidian-card": "0 0 0 1px rgba(229, 154, 60, 0.1), 0 14px 34px -14px rgba(0, 0, 0, 0.75)",
        "neon-wine": "0 8px 26px -8px rgba(224, 109, 75, 0.35)",
        "neon-cyan": "0 8px 24px -8px rgba(229, 154, 60, 0.28)",
        "neon-card": "0 0 0 1px rgba(229, 154, 60, 0.12), 0 12px 30px -12px rgba(0, 0, 0, 0.72)",
      },
    },
  },
  plugins: [],
};

export default config;
