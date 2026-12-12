"use client";

import { useState } from "react";
import { CheckCircle2, Flag, Info } from "lucide-react";
import { toast } from "sonner";

import { StoreLogo } from "@/components/store-logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { formatAED, type OfferWithStore } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const reasons = [
  "Price is incorrect",
  "Shipping cost is wrong",
  "Item is out of stock",
  "Seller details look wrong",
  "Other issue",
] as const;

export function ReportIssueDialog({
  offer,
  productName,
  open,
  onOpenChange,
}: {
  offer: OfferWithStore | null;
  productName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [reason, setReason] = useState<string>(reasons[0]);
  const [details, setDetails] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!offer) return null;

  const reset = () => {
    setReason(reasons[0]);
    setDetails("");
    setSubmitted(false);
  };

  const handleOpenChange = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      window.setTimeout(reset, 200);
    }
  };

  const submit = () => {
    setSubmitted(true);
    toast.success("Report submitted — thank you", {
      description: "Our team reviews price and seller reports within 24 hours.",
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="border-b border-line px-6 pb-4 pt-6 text-left">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-amber-600">
            <Flag className="size-3.5" />
            Report wrong price or issue
          </div>
          <DialogTitle className="mt-1 text-xl tracking-tight text-navy">
            {submitted ? "Thanks — report received" : "Help us keep Pricely accurate"}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-slate-500">
            {submitted
              ? "In a live build this report would be queued for review. Nothing was sent in this prototype."
              : "Tell us what looks wrong with this offer. Verified reports help every UAE shopper."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <div className="flex items-center gap-3 rounded-lg border border-line bg-mist/60 p-3">
            <StoreLogo store={offer.store} className="size-9 text-xs" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-navy">
                {offer.store.name} · {formatAED(offer.basePriceAed + offer.shippingAed)}
              </p>
              <p className="truncate text-[11px] text-slate-500">{productName}</p>
            </div>
            {offer.inStock ? null : (
              <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                Out of stock
              </span>
            )}
          </div>

          {submitted ? (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-800">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <span>
                <span className="font-semibold">Report logged.</span> Reported issue:{" "}
                {reason}. This is a front-end prototype, so no data left your browser.
              </span>
            </div>
          ) : (
            <>
              <fieldset>
                <legend className="text-xs font-semibold text-navy">
                  What&apos;s the issue?
                </legend>
                <div className="mt-2 grid gap-1.5">
                  {reasons.map((option) => (
                    <label
                      key={option}
                      className={cn(
                        "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors",
                        reason === option
                          ? "border-electric/40 bg-electric-soft text-navy"
                          : "border-line bg-white text-slate-600 hover:bg-mist",
                      )}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        value={option}
                        checked={reason === option}
                        onChange={() => setReason(option)}
                        className="size-3.5 accent-electric"
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="report-details"
                  className="text-xs font-semibold text-navy"
                >
                  Details <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <Textarea
                  id="report-details"
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  placeholder="e.g. The store now shows AED 3,299 instead of AED 3,199."
                  className="mt-1.5 min-h-[76px] border-line text-xs"
                  maxLength={500}
                />
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-blue-100 bg-electric-soft p-3 text-[11px] leading-relaxed text-navy-muted">
                <Info className="mt-0.5 size-3.5 shrink-0 text-electric" />
                <span>
                  <span className="font-semibold text-navy">Prototype:</span> reports are
                  simulated locally and are not stored or sent anywhere.
                </span>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="border-t border-line bg-mist/50 px-6 py-4 sm:justify-end">
          {submitted ? (
            <Button
              className="bg-electric text-white hover:bg-electric-dark"
              onClick={() => handleOpenChange(false)}
            >
              Done
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                className="text-slate-600 hover:bg-white hover:text-navy"
                onClick={() => handleOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={submit}
                className="gap-1.5 bg-electric text-white hover:bg-electric-dark"
              >
                <Flag className="size-3.5" />
                Submit report
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
