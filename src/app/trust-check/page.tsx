import type { Metadata } from "next";

import { TrustCheckTool } from "@/components/trust-check-tool";

export const metadata: Metadata = {
  title: "Trust Check — Verify any UAE store before you pay | Pricely",
  description:
    "Paste a store URL or name to get instant links for Trustpilot reviews, Google scam searches, WHOIS domain age and Google Safe Browsing — plus a self-guided store safety checklist.",
};

export default function TrustCheckPage() {
  return <TrustCheckTool />;
}
