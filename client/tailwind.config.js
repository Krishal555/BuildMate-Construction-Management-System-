/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}", // scan all pages & components
  ],
  theme: {
    extend: {
      colors: {
        primary: "#4F46E5", // main brand color
        secondary: "#64748B", // neutral for text/subtle elements
        accent: "#2563EB", // action buttons, highlights
        background: "#0F172A", // main page background
        foreground: "#F1F5F9", // primary text
        glass: "rgba(255, 255, 255, 0.06)", // glassmorphism layers
        cardBg: "rgba(15, 23, 42, 0.7)", // cards & modals
        borderColor: "rgba(255, 255, 255, 0.08)", // subtle borders
      },
      boxShadow: {
        card: "0 8px 32px rgba(0,0,0,0.25)", // smoother shadow for cards
        modal: "0 12px 36px rgba(0,0,0,0.3)", // for dialogs/popups
        focus: "0 0 0 3px rgba(37, 99, 235, 0.35)", // focus ring for accessibility
      },
      borderRadius: {
        xl: "14px",
        DEFAULT: "0.5rem",
        full: "9999px",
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
        slideInLeft: {
          "0%": { opacity: "0", transform: "translateX(-20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        slideInRight: {
          "0%": { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
      },
      animation: {
        fadeIn: "fadeIn 0.5s ease forwards",
        fadeUp: "fadeUp 0.5s ease forwards",
        slideUp: "slideUp 0.3s ease forwards",
        slideInLeft: "slideInLeft 0.4s ease forwards",
        slideInRight: "slideInRight 0.4s ease forwards",
      },
      transitionProperty: {
        colors: "color, background-color, border-color, text-decoration-color, fill, stroke",
        transform: "transform",
        opacity: "opacity",
        shadow: "box-shadow",
      },
      transitionTimingFunction: {
        ease: "ease",
        easeInOut: "ease-in-out",
      },
      transitionDuration: {
        DEFAULT: "300ms",
      },
    },
  },
  plugins: [
    require("@tailwindcss/forms"), // accessible form styling
    require("@tailwindcss/typography"), // better readable text
    require("@tailwindcss/aspect-ratio"), // consistent media ratios
  ],
  corePlugins: {
    preflight: true, // keep Tailwind base reset
  },
};
