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
        primary: {
          DEFAULT: "#1A3D7C",
          light: "#4A90E2",
        },
        success: "#4CAF50",
        info: "#2196F3",
        warning: "#FFC107",
        surface: "#FFFFFF",
        background: "#F5F6FA",
      },
    },
  },
  plugins: [],
};

export default config;
