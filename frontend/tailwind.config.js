/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        soft: "0 24px 60px rgba(15, 23, 42, 0.12)",
      },
      backgroundImage: {
        "ledger-glow":
          "radial-gradient(circle at 8% 10%, rgba(6, 182, 212, 0.2), transparent 26%), radial-gradient(circle at 95% 15%, rgba(34, 197, 94, 0.12), transparent 24%), radial-gradient(circle at 95% 90%, rgba(147, 51, 234, 0.18), transparent 30%), linear-gradient(180deg, #020617 0%, #0b1120 100%)",
      },
      colors: {
        brand: {
          50: "#ecfeff",
          100: "#cffafe",
          200: "#a5f3fc",
          300: "#67e8f9",
          400: "#22d3ee",
          500: "#06b6d4",
          600: "#0891b2",
          700: "#0e7490",
          800: "#155e75",
          900: "#164e63",
        },
      },
    },
  },
  plugins: [],
}

