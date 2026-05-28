/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        fleet: {
          sidebar: "#0f172a",
          "sidebar-hover": "#1e293b",
          active: "#10b981",
          maintenance: "#f59e0b",
          "out-of-service": "#ef4444",
          alert: "#ef4444",
        },
      },
    },
  },
  plugins: [],
};
