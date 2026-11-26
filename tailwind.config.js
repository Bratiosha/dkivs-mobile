/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // Programėlė tik šviesi. „class“ (ne numatytasis „media“), nes kitaip
  // NativeWind naršyklėje meta „Cannot manually set color scheme“ klaidą
  darkMode: "class",
  theme: {
    extend: {
      // Kelionės dokumento stilius: tamsiai mėlyna iš ikonos, popierinis
      // bilietas ant vėsaus pilko pagrindo, gintarinis švieslentės akcentas.
      colors: {
        brand: {
          50: "#EAF0F7",
          100: "#D3DFEC",
          200: "#A9BDD6",
          500: "#1E5BD8",
          600: "#0D2B4E",
          700: "#081E38",
          900: "#04101F",
        },
        // Išvykimų švieslentės gintaras — tik akcentams
        signal: {
          DEFAULT: "#FFB21A",
          50: "#FFF4DA",
          700: "#7A4E00",
        },
        ink: {
          DEFAULT: "#0E1726",
          muted: "#5A6577",
          subtle: "#8C96A5",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#ECEFF3",
          border: "#D8DDE5",
        },
        danger: {
          50: "#FDEEEC",
          600: "#C8371E",
        },
        success: {
          50: "#E5F4EC",
          600: "#11804F",
        },
      },
      letterSpacing: {
        label: "0.08em",
      },
    },
  },
  plugins: [],
};
