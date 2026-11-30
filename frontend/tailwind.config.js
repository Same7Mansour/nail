/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f1fbfa",
          100: "#d7f4f1",
          200: "#afe7df",
          300: "#80d3ca",
          400: "#54b9b0",
          500: "#379d95",
          600: "#2d8079",
          700: "#286762",
          800: "#255450",
          900: "#214743",
        },
        surface: "#f7fbfb",
        sand: "#f4efe8",
        ink: "#20313a",
        line: "#dbe7e8",
      },
      boxShadow: {
        soft: "0 18px 50px rgba(32, 49, 58, 0.08)",
      },
      fontFamily: {
        sans: ['"Outfit"', '"Segoe UI"', "sans-serif"],
      },
    },
  },
  plugins: [],
};
