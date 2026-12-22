import type { Metadata } from "next";

import { InfoNote, InfoPage } from "@/components/info-page";
import { ReportForm } from "@/components/report-form";

export const metadata: Metadata = {
  title: "Report an Issue — Pricely",
  description:
    "Report a wrong price, broken retailer link or suspicious seller. In this prototype, reports are stored locally in your browser.",
};

export default function ReportPage() {
  return (
    <InfoPage
      eyebrow="Report an issue"
      title="Help us keep prices and sellers accurate"
      intro="Found a price that looks wrong, a link that leads elsewhere, or a seller that doesn't add up? Share the basics below. This prototype records reports on your device so you can see exactly how the flow will work."
    >
      <InfoNote tone="amber">
        <span className="font-semibold">Prototype notice:</span> reports are stored only in
        this browser&apos;s local storage and are not sent to Pricely. Once a backend inbox
        is connected, reports will be reviewed by the team and this page will explain how
        they are handled.
      </InfoNote>
      <ReportForm />
    </InfoPage>
  );
}
