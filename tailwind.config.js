/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        brand: {
          primary: "#4C2FE5",
          hover: "#3F27C9",
          secondary: "#6D4EFF",
          accent: "#8B6CFF",
          bg: "#FAFAFF",
          surface: "#F3F0FF",
          dark: "#1A1745",
          muted: "#5F6388",
          border: "#D9D5FF",
          success: "#22C55E",
          danger: "#EF4444",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        glass: "0 10px 36px -10px rgba(76, 47, 229, 0.08), 0 2px 10px -2px rgba(26, 23, 69, 0.04)",
        "glass-elevated": "0 20px 50px -12px rgba(76, 47, 229, 0.14), 0 4px 16px -4px rgba(26, 23, 69, 0.06)",
        glow: "0 0 36px -8px rgba(76, 47, 229, 0.35)",
        "glow-lg": "0 0 70px -12px rgba(109, 78, 255, 0.35)",
        "glow-pill": "0 10px 26px -6px rgba(76, 47, 229, 0.42)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "main-glow":
          "radial-gradient(circle at bottom left, rgba(91, 52, 232, 0.34) 0%, rgba(109, 78, 255, 0.22) 18%, rgba(182, 165, 255, 0.28) 45%, rgba(232, 226, 255, 0.45) 72%, #FAFAFF 100%)",
        "primary-gradient": "linear-gradient(135deg, #4C2FE5, #6D4EFF)",
        "primary-gradient-hover": "linear-gradient(135deg, #4026CC, #5D40F0)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
