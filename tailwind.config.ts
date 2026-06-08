import type { Config } from "tailwindcss";

/**
 * Yogakshema Sabha Tailwind config.
 * The `sabha-*` warm amber palette is the brand colour scale used across the
 * state portal, upasabha portals and member/admin panels.
 */
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sabha: {
          50: "#fef9f0",
          100: "#fef2e5",
          200: "#fde0b8",
          300: "#fbca86",
          400: "#f8a94a",
          500: "#e88a1a",
          600: "#c46e0d",
          700: "#9e5509",
          800: "#7a400a",
          900: "#5c300a",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.4s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
