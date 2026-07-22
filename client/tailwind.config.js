/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#0F1115",
        surface: "#171A21",
        primary: "#22C55E",
        secondary: "#F59E0B",
        accent: "#3B82F6",
        error: "#EF4444",
        "text-primary": "#F5F7FA",
        "text-secondary": "#B8C1CC",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      borderRadius: {
        card: "20px",
      },
      boxShadow: {
        soft: "0 8px 30px rgba(0, 0, 0, 0.35)",
      },
      transitionDuration: {
        150: "150ms",
        250: "250ms",
      },
    },
  },
  plugins: [],
};
