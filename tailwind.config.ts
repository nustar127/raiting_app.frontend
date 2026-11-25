import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#1F2A7A", hover: "#172066", soft: "#E8EBFB" },
        app: "#F8F9FC",
        line: "#E8EAF2",
        ink: { DEFAULT: "#0F1535", soft: "#6B7194", faint: "#9AA0BD" },
        success: { bg: "#E6F7EE", fg: "#0F7A4A" },
        danger: { DEFAULT: "#C8102E", bg: "#FDECEE", fg: "#C8102E" },
        neutral: { bg: "#EEF0F5", fg: "#5B6180" },
        warning: { bg: "#FFF4E0", fg: "#B26A00" },
      },
      fontFamily: {
        sans: ['"Inter Variable"', "Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono Variable"', '"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      borderRadius: { card: "16px", ctl: "10px" },
      boxShadow: {
        card: "0 1px 3px rgba(15,21,53,0.06)",
        pop: "0 12px 32px rgba(15,21,53,0.14)",
      },
    },
  },
  plugins: [],
};
export default config;
