/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}", // scans all components/pages
  ],
  theme: {
    extend: {
      colors: {
        primary: "#4F46E5",
        secondary: "#64748B",
        accent: "#2563EB",
        background: "#0F172A",
        foreground: "#F1F5F9",
        glass: "rgba(255, 255, 255, 0.06)",
        cardBg: "rgba(15, 23, 42, 0.7)",
        borderColor: "rgba(255, 255, 255, 0.08)",
      },
      boxShadow: {
        card: "0 8px 32px rgba(0,0,0,0.3)",
      },
      borderRadius: {
        xl: "14px",
        DEFAULT: "0.5rem",
      },
      fontFamily: {
        inter: ["Inter", "sans-serif"],
        roboto: ["Roboto", "sans-serif"],
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        fadeIn: "fadeIn 0.5s ease forwards",
        fadeUp: "fadeUp 0.5s ease forwards",
        slideUp: "slideUp 0.3s ease forwards",
        "slide-in": "slide-in 0.4s ease forwards",
      },
    },
  },
  plugins: [
    require("@tailwindcss/forms"),
    require("@tailwindcss/typography"),
    require("@tailwindcss/aspect-ratio"),
  ],
};
