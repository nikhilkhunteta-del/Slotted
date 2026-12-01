import type { Config } from "tailwindcss";

// Design tokens copied from the Stitch reference screens (stitch-reference/*.html)
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#0F6E68",
        "on-primary": "#FFFFFF",
        "primary-container": "#E8F3F1",
        "on-primary-container": "#0F6E68",
        surface: "#F7F7F5",
        "surface-container-lowest": "#FFFFFF",
        "surface-container-low": "#F1F0EC",
        "on-surface": "#121826",
        "on-surface-variant": "#6B6F76",
        outline: "#6B6F76",
        "outline-variant": "#E6E5E1",
        amber: "#C77700",
        "amber-text": "#8A5100",
        "neutral-muted": "#585E6F",
        "warning-container": "#FFEEE0",
        "on-warning-container": "#693C00",
        error: "#B4453C",
        "error-container": "#FFEDEA",
        "on-error-container": "#85231D",
      },
      borderRadius: { sm: "8px", DEFAULT: "12px", md: "12px", lg: "16px" },
      spacing: { xs: "4px", sm: "8px", md: "12px", lg: "16px", xl: "24px", "2xl": "32px" },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      fontSize: {
        "headline-lg": ["24px", { lineHeight: "30px", letterSpacing: "-0.3px", fontWeight: "600" }],
        "title-md": ["16px", { lineHeight: "22px", letterSpacing: "-0.1px", fontWeight: "600" }],
        "body-lg": ["16px", { lineHeight: "22px", fontWeight: "400" }],
        "body-sm": ["13px", { lineHeight: "18px", fontWeight: "400" }],
        "label-lg": ["16px", { lineHeight: "20px", fontWeight: "600" }],
        "label-md": ["13px", { lineHeight: "16px", fontWeight: "500" }],
        "label-sm": ["12px", { lineHeight: "16px", fontWeight: "600" }],
      },
    },
  },
  plugins: [],
};
export default config;
