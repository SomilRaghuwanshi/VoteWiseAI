/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Plus Jakarta Sans", "Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Plus Jakarta Sans", "Space Grotesk", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        // Deep modern dark + blue enterprise palette
        navy: {
          950: "#07111F",
          900: "#0B1728",
          850: "#0E1E34",
          800: "#111827",
          700: "#1E293B",
        },
        brand: {
          50: "#EFF6FF",
          100: "#DBEAFE",
          200: "#BFDBFE",
          300: "#93C5FD",
          400: "#60A5FA",
          500: "#3B82F6",
          600: "#2563EB",
          700: "#1D4ED8",
          800: "#1E40AF",
          900: "#1E3A8A",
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
        "2xl": "1.25rem",
        "3xl": "1.75rem",
        "4xl": "2rem",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        glass: "0 20px 60px -15px rgba(3, 8, 20, 0.8), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)",
        "glass-elevated": "0 30px 80px -20px rgba(3, 8, 20, 0.9), inset 0 1px 0 0 rgba(255, 255, 255, 0.12)",
        glow: "0 0 45px -10px rgba(37, 99, 235, 0.45)",
        "glow-lg": "0 0 90px -15px rgba(29, 78, 216, 0.4)",
        "glow-cyan": "0 0 60px -10px rgba(96, 165, 250, 0.45)",
        "glow-pill": "0 10px 30px -8px rgba(37, 99, 235, 0.65)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "hero-mesh":
          "radial-gradient(ellipse 90% 60% at 50% -10%, rgba(37, 99, 235, 0.25), transparent), radial-gradient(ellipse 65% 50% at 85% 15%, rgba(29, 78, 216, 0.20), transparent), radial-gradient(ellipse 55% 45% at 15% 30%, rgba(96, 165, 250, 0.15), transparent)",
        "hero-gradient": "linear-gradient(135deg, #07111F 0%, #102A43 50%, #1D4ED8 100%)",
        "blue-pill-gradient": "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
