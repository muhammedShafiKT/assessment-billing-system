export default function manifest() {
  return {
    name: "Kabani Billing",
    short_name: "Kabani Billing",
    description:
      "Modern SaaS billing platform for managing customers, invoices, and real-time payment updates.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#4f46e5",
    icons: [
      {
        src: "/icon.png",
        sizes: "64x64",
        type: "image/png",
      },
      {
        src: "/logo.png",
        sizes: "256x256",
        type: "image/png",
      },
    ],
  };
}
