/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', '"Inter"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      keyframes: {
        tileFlip: {
          "0%": { transform: "perspective(900px) rotateY(0deg) scale(1)" },
          "45%": { transform: "perspective(900px) rotateY(82deg) scale(0.96)" },
          "100%": { transform: "perspective(900px) rotateY(0deg) scale(1)" },
        },
        floatIn: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        levelPulse: {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(16, 185, 129, 0.55)" },
          "50%": { boxShadow: "0 0 0 12px rgba(16, 185, 129, 0)" },
        },
      },
      animation: {
        "tile-flip": "tileFlip 0.55s cubic-bezier(0.22, 1, 0.36, 1)",
        "float-in": "floatIn 0.25s ease-out both",
        "level-pulse": "levelPulse 1.2s ease-out 2",
      },
    },
  },
  plugins: [],
};
