/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // Programėlė tik šviesi. „class“ (ne numatytasis „media“), nes kitaip
  // NativeWind naršyklėje meta „Cannot manually set color scheme“ klaidą
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EEF4FF",
          100: "#DCE7FE",
          200: "#B9CEFD",
          500: "#3B6FF2",
          600: "#2557D6",
          700: "#1D44AB",
          900: "#132B66",
        },
        ink: {
          DEFAULT: "#0F172A",
          muted: "#64748B",
          subtle: "#94A3B8",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#F5F7FB",
          border: "#E2E8F0",
        },
        danger: {
          50: "#FEF2F2",
          600: "#DC2626",
        },
        success: {
          50: "#ECFDF5",
          600: "#059669",
        },
      },
    },
  },
  plugins: [],
};
