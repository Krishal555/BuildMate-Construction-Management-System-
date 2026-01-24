/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#f97316",
        secondary: "#4b5563",
        accent: "#fbbf24",
        background: "#0f172a",
        foreground: "#f1f5f9",
        glass: "rgba(255, 255, 255, 0.06)",
        cardBg: "rgba(30, 41, 59, 0.7)",
        borderColor: "rgba(255, 255, 255, 0.08)",
      },
      boxShadow: {
        card: "0 8px 32px rgba(0,0,0,0.25)",
        modal: "0 12px 36px rgba(0,0,0,0.3)",
        focus: "0 0 0 3px rgba(37, 99, 235, 0.35)",
      },
      borderRadius: {
        xl: "14px",
        DEFAULT: "0.5rem",
        full: "9999px",
      },
      fontFamily: {
        sans: [
          "Helvetica Neue",
          "Helvetica",
          "Calibri",
          "Open Sans",
          "Arial",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        inter: ["Inter", "sans-serif"],
        roboto: ["Roboto", "sans-serif"],
      },

      keyframes: {
        fadeIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        fadeUp: { "0%": { opacity: "0", transform: "translateY(10px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        slideUp: { "0%": { opacity: "0", transform: "translateY(20px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        slideInLeft: { "0%": { opacity: "0", transform: "translateX(-20px)" }, "100%": { opacity: "1", transform: "translateX(0)" } },
        slideInRight: { "0%": { opacity: "0", transform: "translateX(20px)" }, "100%": { opacity: "1", transform: "translateX(0)" } },
        spinSlow: { "0%": { transform: "rotate(0deg)" }, "100%": { transform: "rotate(360deg)" } },
      },
      animation: {
        fadeIn: "fadeIn 0.5s ease forwards",
        fadeUp: "fadeUp 0.5s ease forwards",
        slideUp: "slideUp 0.3s ease forwards",
        slideInLeft: "slideInLeft 0.4s ease forwards",
        slideInRight: "slideInRight 0.4s ease forwards",
        spinSlow: "spinSlow 2s linear infinite",
      },
      zIndex: {
        overlay: 9999,
        dropdown: 9998,
      },
      scale: {
        102: "1.02",
        105: "1.05",
      },
      ringColor: {
        accent: "rgba(37, 99, 235, 0.35)",
      },
      transitionProperty: {
        all: "all",
        colors: "color, background-color, border-color, text-decoration-color, fill, stroke",
        transform: "transform",
        opacity: "opacity",
        shadow: "box-shadow",
      },
      transitionTimingFunction: {
        DEFAULT: "ease-in-out",
      },
      transitionDuration: {
        fast: "150ms",
        DEFAULT: "300ms",
        slow: "500ms",
      },
      animationDelay: {
        75: "75ms",
        150: "150ms",
        300: "300ms",
      },
    },
  },
  plugins: [
    require("@tailwindcss/forms"),
    require("@tailwindcss/typography"),
    require("@tailwindcss/aspect-ratio"),
  ],
  corePlugins: { preflight: true },
};
