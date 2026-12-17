/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{js,jsx}",
    "./src/components/**/*.{js,jsx}",
    "./src/lib/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        primary: {
          DEFAULT: "var(--color-primary)",
          hover: "var(--color-primary-hover)",
          soft: "var(--color-primary-soft)",
        },
        bg: "var(--color-bg)",
        surface: {
          DEFAULT: "var(--color-surface)",
          subtle: "var(--color-surface-subtle)",
        },
        border: "var(--color-border)",
        ink: "var(--color-text)",
        muted: "var(--color-muted)",
        paid: {
          bg: "var(--color-paid-bg)",
          text: "var(--color-paid-text)",
          border: "var(--color-paid-border)",
        },
        unpaid: {
          bg: "var(--color-unpaid-bg)",
          text: "var(--color-unpaid-text)",
          border: "var(--color-unpaid-border)",
        },
        overdue: {
          bg: "var(--color-overdue-bg)",
          text: "var(--color-overdue-text)",
          border: "var(--color-overdue-border)",
        },
        draft: {
          bg: "var(--color-draft-bg)",
          text: "var(--color-draft-text)",
          border: "var(--color-draft-border)",
        },
        danger: {
          DEFAULT: "var(--color-danger)",
          hover: "var(--color-danger-hover)",
          bg: "var(--color-danger-bg)",
          text: "var(--color-danger-text)",
          border: "var(--color-danger-border)",
        },
      },
      borderRadius: {
        theme: "var(--radius-base)",
        lg: "8px",
        xl: "12px",
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.04)",
        popover: "0 10px 25px -5px rgba(15, 23, 42, 0.12), 0 8px 10px -6px rgba(15, 23, 42, 0.06)",
      },
    },
  },
  plugins: [],
};
