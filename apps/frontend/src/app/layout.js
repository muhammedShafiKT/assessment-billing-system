import { Inter } from "next/font/google";
import { AppProviders } from "@/context/AppProviders";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
};

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kabani Billing — Modern SaaS Invoicing & Customer Billing",
    template: "%s | Kabani Billing",
  },
  description:
    "Modern SaaS billing platform for managing customers, creating precision-calculated invoices, tracking payments, and receiving real-time billing updates.",
  applicationName: "Kabani Billing",
  keywords: [
    "Kabani Billing",
    "SaaS invoicing",
    "billing software",
    "customer management",
    "invoice tracking",
    "payment tracking",
  ],
  authors: [{ name: "Kabani Tech" }],
  creator: "Kabani Tech",
  publisher: "Kabani Tech",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "Kabani Billing",
    title: "Kabani Billing — Modern SaaS Invoicing & Customer Billing",
    description:
      "Manage customers, create precision-calculated invoices, and track payments in real time.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kabani Billing — Modern SaaS Invoicing & Customer Billing",
    description:
      "Manage customers, create precision-calculated invoices, and track payments in real time.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-bg font-sans text-ink antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
