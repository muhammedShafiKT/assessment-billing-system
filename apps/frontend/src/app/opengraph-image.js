import { ImageResponse } from "next/og";

export const alt = "Kabani Billing — Modern SaaS Invoicing & Customer Billing";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)",
          color: "#0f172a",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "12px",
              background: "#4f46e5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              fontSize: "28px",
              fontWeight: 700,
            }}
          >
            K
          </div>
          <span style={{ fontSize: "30px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Kabani Billing
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "900px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
            }}
          >
            Modern SaaS Invoicing &amp; Customer Billing
          </div>
          <div style={{ fontSize: "26px", color: "#475569", lineHeight: 1.4 }}>
            Precision integer-cent invoices, customer management, and real-time payment updates.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "20px", color: "#4f46e5", fontWeight: 600 }}>
          <span>Kabani Tech</span>
          <span style={{ color: "#94a3b8" }}>•</span>
          <span style={{ color: "#64748b", fontWeight: 500 }}>Mini Billing System</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
