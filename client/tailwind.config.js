/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],

  theme: {
    extend: {

      /* ── Colors ── */
      colors: {
        primary: { DEFAULT: "#f97316", hover: "#ea580c", dim: "rgba(249,115,22,0.12)", glow: "rgba(249,115,22,0.35)" },
        secondary: "#4b5563",
        accent: { DEFAULT: "#fbbf24", dim: "rgba(251,191,36,0.12)" },

        background: "var(--color-background)",
        foreground: { DEFAULT: "var(--color-foreground)", muted: "var(--color-foreground-muted)" },
        card: "var(--color-card)",
        border: "var(--color-border)",
        overlay: "var(--color-overlay)",
        input: "var(--color-input-bg)",

        // Semantic
        success: { DEFAULT: "#16a34a", bg: "rgba(22,163,74,0.08)", border: "rgba(22,163,74,0.2)" },
        danger: { DEFAULT: "#dc2626", bg: "rgba(220,38,38,0.08)", border: "rgba(220,38,38,0.2)" },
        warning: { DEFAULT: "#d97706", bg: "rgba(217,119,6,0.08)", border: "rgba(217,119,6,0.2)" },
        info: { DEFAULT: "#2563eb", bg: "rgba(37,99,235,0.08)", border: "rgba(37,99,235,0.2)" },

        // Gantt chart
        gantt: {
          operation: "#2563eb",
          critical: "#7c3aed",
          milestone: "#d97706",
          completed: "#16a34a",
          risk: "#dc2626",
        },

        // Surface shorthands (dark-mode compatible)
        glass: "rgba(255,255,255,0.06)",
        cardBg: "rgba(30,41,59,0.7)",
        sidebar: "var(--color-sidebar)",
      },

      /* ── Typography ── */
      fontFamily: {
        sans: ["DM Sans", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        display: ["Barlow Condensed", "DM Sans", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
        // Keep legacy aliases
        inter: ["Inter", "sans-serif"],
        roboto: ["Roboto", "sans-serif"],
      },

      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "1rem" }],
        xs: ["0.75rem", { lineHeight: "1.125rem" }],
        sm: ["0.8125rem", { lineHeight: "1.25rem" }],
        base: ["0.9375rem", { lineHeight: "1.5rem" }],
        lg: ["1.0625rem", { lineHeight: "1.625rem" }],
        xl: ["1.25rem", { lineHeight: "1.75rem" }],
        "2xl": ["1.5rem", { lineHeight: "2rem" }],
        "3xl": ["1.875rem", { lineHeight: "2.25rem" }],
        "4xl": ["2.25rem", { lineHeight: "2.5rem" }],
      },

      /* ── Border Radius ── */
      borderRadius: {
        xs: "0.25rem",
        sm: "0.375rem",
        DEFAULT: "0.5rem",
        md: "0.5rem",
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.5rem",
        "3xl": "2rem",
        full: "9999px",
      },

      /* ── Box Shadow ── */
      boxShadow: {
        xs: "0 1px 3px rgba(0,0,0,0.06)",
        sm: "0 2px 8px rgba(0,0,0,0.08)",
        card: "0 4px 20px rgba(0,0,0,0.06), 0 1px 4px rgba(0,0,0,0.04)",
        hover: "0 16px 48px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.08)",
        modal: "0 24px 64px rgba(0,0,0,0.14), 0 8px 24px rgba(0,0,0,0.08)",
        glow: "0 0 24px rgba(249,115,22,0.25)",
        inset: "inset 0 1px 3px rgba(0,0,0,0.08)",
        focus: "0 0 0 3px rgba(249,115,22,0.25)",
        // Dark-mode variants (apply via dark: prefix)
        "card-dark": "0 4px 24px rgba(0,0,0,0.35), 0 1px 4px rgba(0,0,0,0.2)",
        "hover-dark": "0 16px 56px rgba(0,0,0,0.5), 0 4px 16px rgba(0,0,0,0.3)",
        "modal-dark": "0 24px 72px rgba(0,0,0,0.6), 0 8px 24px rgba(0,0,0,0.35)",
        "glow-dark": "0 0 32px rgba(249,115,22,0.3)",
      },

      /* ── Spacing extras ── */
      spacing: {
        4.5: "1.125rem",
        13: "3.25rem",
        15: "3.75rem",
        18: "4.5rem",
        22: "5.5rem",
        26: "6.5rem",
        30: "7.5rem",
        128: "32rem",
        144: "36rem",
      },

      /* ── Z-index ── */
      zIndex: {
        dropdown: "9998",
        overlay: "9999",
        toast: "10000",
      },

      /* ── Scale ── */
      scale: {
        97: "0.97",
        102: "1.02",
        105: "1.05",
      },

      /* ── Transitions ── */
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.23, 1, 0.32, 1)",
        "spring": "cubic-bezier(0.34, 1.56, 0.64, 1)",
        "in-out-smooth": "cubic-bezier(0.4, 0, 0.2, 1)",
      },
      transitionDuration: {
        fast: "150ms",
        DEFAULT: "300ms",
        slow: "500ms",
        slower: "700ms",
      },
      transitionProperty: {
        all: "all",
        colors: "color, background-color, border-color, text-decoration-color, fill, stroke",
        transform: "transform",
        opacity: "opacity",
        shadow: "box-shadow",
        card: "transform, box-shadow, border-color, background-color",
      },

      /* ── Keyframes ── */
      keyframes: {
        // Entrances
        fadeIn: { "0%": { opacity: "0", transform: "translateY(10px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        fadeUp: { "0%": { opacity: "0", transform: "translateY(20px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        slideUp: { "0%": { opacity: "0", transform: "translateY(30px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        slideDown: { "0%": { opacity: "0", transform: "translateY(-12px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        slideInLeft: { "0%": { opacity: "0", transform: "translateX(-24px)" }, "100%": { opacity: "1", transform: "translateX(0)" } },
        slideInRight: { "0%": { opacity: "0", transform: "translateX(24px)" }, "100%": { opacity: "1", transform: "translateX(0)" } },
        scaleIn: { "0%": { opacity: "0", transform: "scale(0.88)" }, "100%": { opacity: "1", transform: "scale(1)" } },
        zoomIn: { "0%": { opacity: "0", transform: "scale(0.94)" }, "100%": { opacity: "1", transform: "scale(1)" } },
        bounceIn: {
          "0%": { opacity: "0", transform: "scale(0.85)" },
          "60%": { opacity: "1", transform: "scale(1.04)" },
          "80%": { transform: "scale(0.98)" },
          "100%": { transform: "scale(1)" },
        },
        slideInBounce: {
          "0%": { opacity: "0", transform: "translateY(32px) scale(0.96)" },
          "60%": { opacity: "1", transform: "translateY(-4px) scale(1.01)" },
          "100%": { transform: "translateY(0) scale(1)" },
        },

        // Continuous
        spin: { "0%": { transform: "rotate(0deg)" }, "100%": { transform: "rotate(360deg)" } },
        spinSlow: { "0%": { transform: "rotate(0deg)" }, "100%": { transform: "rotate(360deg)" } },
        beacon: { "0%, 100%": { opacity: "1", transform: "scale(1)" }, "50%": { opacity: "0.4", transform: "scale(1.3)" } },
        floatIdle: { "0%, 100%": { transform: "translateY(0px)" }, "50%": { transform: "translateY(-6px)" } },
        shimmerSlide: { "0%": { transform: "translateX(-100%)" }, "100%": { transform: "translateX(200%)" } },
        skeletonShimmer: {
          "0%": { backgroundPosition: "-600px 0" },
          "100%": { backgroundPosition: "600px 0" },
        },
        shrinkWidth: { "from": { width: "100%" }, "to": { width: "0%" } },
        progressFill: { "from": { width: "0%" }, "to": { width: "var(--progress, 100%)" } },
        pulseRing: {
          "0%": { transform: "scale(0.95)", boxShadow: "0 0 0 0 rgba(249,115,22,0.5)" },
          "70%": { transform: "scale(1)", boxShadow: "0 0 0 10px transparent" },
          "100%": { transform: "scale(0.95)", boxShadow: "0 0 0 0 transparent" },
        },
        flashSuccess: { "0%": { backgroundColor: "rgba(22,163,74,0.15)" }, "100%": { backgroundColor: "transparent" } },
        flashDanger: { "0%": { backgroundColor: "rgba(220,38,38,0.15)" }, "100%": { backgroundColor: "transparent" } },
      },

      /* ── Animations ── */
      animation: {
        // Entrances
        fadeIn: "fadeIn 0.5s cubic-bezier(0.23,1,0.32,1) both",
        fadeUp: "fadeUp 0.6s cubic-bezier(0.23,1,0.32,1) both",
        fadeUpSlow: "fadeUp 1s cubic-bezier(0.23,1,0.32,1) both",
        slideUp: "slideUp 0.6s cubic-bezier(0.23,1,0.32,1) both",
        slideDown: "slideDown 0.4s cubic-bezier(0.23,1,0.32,1) both",
        slideInLeft: "slideInLeft 0.5s cubic-bezier(0.23,1,0.32,1) both",
        slideInRight: "slideInRight 0.5s cubic-bezier(0.23,1,0.32,1) both",
        scaleIn: "scaleIn 0.4s cubic-bezier(0.34,1.56,0.64,1) both",
        zoomIn: "zoomIn 0.4s cubic-bezier(0.34,1.56,0.64,1) both",
        bounceIn: "bounceIn 0.6s cubic-bezier(0.23,1,0.32,1) both",
        slideInBounce: "slideInBounce 0.7s cubic-bezier(0.23,1,0.32,1) both",

        // Continuous
        spin: "spin 1s linear infinite",
        spinSlow: "spinSlow 2s linear infinite",
        beacon: "beacon 2s ease-in-out infinite",
        beaconFast: "beacon 1s ease-in-out infinite",
        floatIdle: "floatIdle 6s ease-in-out infinite",
        shimmer: "shimmerSlide 2s ease infinite",
        skeleton: "skeletonShimmer 1.6s ease-in-out infinite",
        shrinkWidth: "shrinkWidth linear forwards",
        progressFill: "progressFill 1s cubic-bezier(0.23,1,0.32,1) both",
        pulseRing: "pulseRing 2s ease-in-out infinite",
        flashSuccess: "flashSuccess 1s ease forwards",
        flashDanger: "flashDanger 1s ease forwards",
      },

      /* ── Backdrop blur ── */
      backdropBlur: {
        xs: "2px",
        sm: "4px",
        md: "8px",
        lg: "12px",
        xl: "16px",
        "2xl": "20px",
      },

      /* ── Max width extras ── */
      maxWidth: {
        "8xl": "88rem",
        "9xl": "96rem",
        "10xl": "104rem",
      },

      /* ── Aspect ratio extras ── */
      aspectRatio: {
        card: "4 / 3",
        project: "16 / 9",
        square: "1 / 1",
        portrait: "3 / 4",
      },
    },
  },

  plugins: [
    require("@tailwindcss/forms"),
    require("@tailwindcss/typography"),
    require("@tailwindcss/aspect-ratio"),

    /* ── Custom plugin: animation-delay utilities ── */
    function ({ matchUtilities, theme }) {
      matchUtilities(
        { delay: (value) => ({ animationDelay: value }) },
        { values: { 75: "75ms", 100: "100ms", 150: "150ms", 200: "200ms", 300: "300ms", 400: "400ms", 500: "500ms", 600: "600ms", 700: "700ms" } }
      );
    },

    /* ── Custom plugin: stagger utilities ── */
    function ({ addUtilities }) {
      const staggerUtils = {};
      for (let i = 1; i <= 12; i++) {
        staggerUtils[`.stagger-${i}`] = { animationDelay: `${i * 60}ms` };
      }
      addUtilities(staggerUtils);
    },

    /* ── Custom plugin: progress bar ── */
    function ({ addUtilities }) {
      addUtilities({
        ".progress-track": { height: "6px", backgroundColor: "var(--color-overlay)", borderRadius: "9999px", overflow: "hidden", position: "relative" },
        ".progress-track-sm": { height: "4px" },
        ".progress-track-lg": { height: "10px" },
      });
    },
  ],

  corePlugins: { preflight: true },
};