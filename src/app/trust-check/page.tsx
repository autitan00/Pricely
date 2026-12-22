import type { Metadata } from "next";

import { TrustCheckTool } from "@/components/trust-check-tool";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Trust Check — Verify any UAE store before you pay",
  description:
    "Paste a store URL or name to get instant links for Trustpilot reviews, Google scam searches, WHOIS domain age and Google Safe Browsing — plus a self-guided store safety checklist.",
  path: "/trust-check",
});

export default function TrustCheckPage() {
  return <TrustCheckTool />;
}
