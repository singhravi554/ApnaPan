import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F3EEE4",
        ink: "#1C1917",
        leaf: "#1B4332",
        moss: "#2D6A4F",
        leafsoft: "#E7F2EC",
        clay: "#C4622D",
        claysoft: "#F8E6DC",
        line: "#E4D9C8",
      },
      fontFamily: {
        sans: ["var(--font-nunito)", "var(--font-devanagari)", "Nunito", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 10px 30px rgba(28, 25, 23, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
