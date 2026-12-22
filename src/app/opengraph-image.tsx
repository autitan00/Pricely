import { ImageResponse } from "next/og";

import { SITE_NAME, SITE_TAGLINE } from "@/lib/site-config";

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          overflow: "hidden",
          padding: "76px 84px",
          background:
            "linear-gradient(135deg, #0F172A 0%, #101E3D 58%, #172554 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -190,
            right: -140,
            width: 620,
            height: 620,
            borderRadius: 310,
            background:
              "radial-gradient(circle, rgba(37,99,235,0.55) 0%, rgba(37,99,235,0) 70%)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 86,
            top: 96,
            width: 14,
            height: 438,
            borderRadius: 7,
            background: "#2563EB",
            transform: "rotate(24deg)",
            display: "flex",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", position: "relative" }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              background: "#2563EB",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginRight: 22,
            }}
          >
            <div
              style={{
                fontSize: 46,
                fontWeight: 800,
                lineHeight: 1,
                color: "#FFFFFF",
                display: "flex",
              }}
            >
              P
            </div>
          </div>
          <div
            style={{
              fontSize: 46,
              fontWeight: 700,
              letterSpacing: "-0.02em",
              display: "flex",
            }}
          >
            {SITE_NAME}
          </div>
          <div
            style={{
              marginLeft: 24,
              padding: "8px 16px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.22)",
              background: "rgba(255,255,255,0.08)",
              fontSize: 20,
              fontWeight: 600,
              color: "#BFDBFE",
              display: "flex",
            }}
          >
            UAE · AED
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            position: "relative",
            maxWidth: 900,
          }}
        >
          <div
            style={{
              fontSize: 84,
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: "-0.04em",
              display: "flex",
            }}
          >
            Find better prices.
          </div>
          <div
            style={{
              fontSize: 84,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.04em",
              color: "#60A5FA",
              marginTop: 8,
              display: "flex",
            }}
          >
            Shop with confidence.
          </div>
          <div
            style={{
              marginTop: 26,
              fontSize: 27,
              lineHeight: 1.4,
              color: "#CBD5E1",
              maxWidth: 760,
              display: "flex",
            }}
          >
            Compare total landed prices from UAE electronics retailers — shipping
            included, seller trust checked.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "12px 20px",
              borderRadius: 14,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.16)",
              fontSize: 20,
              fontWeight: 600,
              color: "#E2E8F0",
              marginRight: 14,
            }}
          >
            Shipping included
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "12px 20px",
              borderRadius: 14,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.16)",
              fontSize: 20,
              fontWeight: 600,
              color: "#E2E8F0",
              marginRight: 14,
            }}
          >
            Seller trust checks
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "12px 20px",
              borderRadius: 14,
              background: "#2563EB",
              fontSize: 20,
              fontWeight: 700,
              color: "#FFFFFF",
            }}
          >
            pricely
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
