/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', '"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
        mono: ['"JetBrains Mono Variable"', '"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      colors: {
        ink: {
          50: "#F6F7FB",
          100: "#ECEEF6",
          200: "#DADDEB",
          300: "#B7BED4",
          400: "#848CAB",
          500: "#5E6687",
          600: "#414866",
          700: "#2A304C",
          800: "#191D35",
          900: "#0D1024",
          950: "#070914",
        },
        brand: {
          50: "#F2F0FF",
          100: "#E7E3FF",
          200: "#D0C9FF",
          300: "#B0A5FF",
          400: "#8B7BFF",
          500: "#6A58F7",
          600: "#5542E4",
          700: "#4433BE",
          800: "#372B93",
          900: "#2B2270",
        },
        lime: {
          DEFAULT: "#C8F56A",
          soft: "#E5FBC0",
        },
      },
      boxShadow: {
        soft: "0 2px 6px rgba(13, 16, 36, 0.04), 0 18px 40px -22px rgba(13, 16, 36, 0.18)",
        card: "0 1px 2px rgba(13, 16, 36, 0.05), 0 24px 60px -32px rgba(45, 35, 120, 0.28)",
        glow: "0 18px 50px -14px rgba(106, 88, 247, 0.55)",
        lift: "0 30px 70px -30px rgba(13, 16, 36, 0.35)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-12px)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(18px,-24px,0) scale(1.06)" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.85)", opacity: "0.7" },
          "100%": { transform: "scale(1.8)", opacity: "0" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-slow": "float-slow 14s ease-in-out infinite",
        marquee: "marquee 28s linear infinite",
        shimmer: "shimmer 2.2s linear infinite",
        "pulse-ring": "pulse-ring 1.8s ease-out infinite",
      },
      maxWidth: {
        "8xl": "88rem",
      },
    },
  },
  plugins: [],
};
