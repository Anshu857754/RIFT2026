import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        trust: {
          bg: "#060B1E",
          cyan: "#22D3EE",
          purple: "#8B5CF6",
          blue: "#1E3A8A"
        }
      },
      boxShadow: {
        neon: "0 0 32px rgba(34, 211, 238, 0.35)"
      },
      backgroundImage: {
        "hero-grid":
          "radial-gradient(circle at 10% 20%, rgba(34,211,238,0.15), transparent 35%), radial-gradient(circle at 80% 10%, rgba(139,92,246,0.18), transparent 40%), linear-gradient(180deg, #050915 0%, #060B1E 60%, #030711 100%)"
      }
    }
  },
  plugins: []
};

export default config;
