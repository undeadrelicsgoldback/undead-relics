import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        abyss: {
          950: "#08090c",
          900: "#0e1015",
          800: "#151820",
          700: "#1e222d",
        },
        relic: {
          gold: "#d9a441",
          goldLight: "#f2cb72",
          goldDark: "#9c6f22",
          parchment: "#e8dcc4",
          spectral: "#39ff6a",
          spectralDim: "#1f9d45",
          crimson: "#96242a",
        },
      },
      fontFamily: {
        display: ['"Cinzel"', "Georgia", "serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        gold: "0 0 28px rgba(217, 164, 65, 0.18)",
        spectral: "0 0 20px rgba(57, 255, 106, 0.22)",
      },
    },
  },
  plugins: [],
};

export default config;
