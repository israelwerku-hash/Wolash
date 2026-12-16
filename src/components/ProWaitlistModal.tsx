"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Crown, Sparkles, X } from "lucide-react";
import { joinProWaitlistAction } from "@/actions/waitlist";
import { trackEvent } from "@/lib/analytics";

interface ProWaitlistModalProps {
  open: boolean;
  itemName?: string;
  pairId: string;
  defaultEmail: string | null;
  waitlistEmail: string | null;
  onWaitlistSuccess: (email: string) => void;
  onClose: () => void;
}

export function ProWaitlistModal({
  open,
  itemName,
  pairId,
  defaultEmail,
  waitlistEmail,
  onWaitlistSuccess,
  onClose,
}: ProWaitlistModalProps) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await joinProWaitlistAction({ email, pairId });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    trackEvent("pro_waitlist_joined", {
      source: itemName ? "shop_item_modal" : "shop_modal",
      item_name: itemName ?? null,
      pair_id: pairId,
    });

    onWaitlistSuccess(res.email);
    router.refresh();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-waitlist-title"
    >
      <div className="w-full max-w-sm rounded-3xl border border-[#E6DACB] bg-[#FFFDF9] p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF2D6] px-3 py-1 text-xs font-bold text-[#A56D0B]">
            <Crown className="h-3.5 w-3.5" />
            Selah Duo Pro • $9.99/mo for both
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1 text-[#7A7065] hover:bg-[#F5EDE2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="pro-waitlist-title"
          className="mt-4 font-serif text-xl font-semibold text-[#252320]"
        >
          {waitlistEmail
            ? "You're on the Selah Duo Pro waitlist! ✓"
            : "Unlock Selah Duo Pro"}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-[#645B51]">
          {itemName ? `You tapped "${itemName}". ` : ""}
          One $9.99/mo plan unlocks rare seasonal outfits, cathedral
          backgrounds, and curated 30-day duo Bible plans for{" "}
          <strong>both partners</strong>.
        </p>

        <div className="mt-4 rounded-2xl bg-[#F5EDE2]/80 p-3.5 text-xs text-[#595047] flex items-center gap-2.5">
          <Sparkles className="h-4 w-4 shrink-0 text-[#E8A838]" />
          <span>
            Early waitlist pairs get their first month gifted when Pro opens.
          </span>
        </div>

        {waitlistEmail ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-[#CFE0D3] bg-[#EDF7EF] px-4 py-3 text-xs text-[#2F5B3B] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4F7A5B]" />
              <span>
                You&apos;re on the Selah Duo Pro waitlist! ✓ (
                <strong>{waitlistEmail}</strong>)
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl bg-[#4F7A5B] py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#43694D]"
            >
              Awesome, back to our pet
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="modal-waitlist-email"
                className="block text-[11px] font-semibold uppercase tracking-wide text-[#7A7065]"
              >
                Your Email Address
              </label>
              <input
                id="modal-waitlist-email"
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-2xl border border-[#DFD3C3] bg-white px-4 py-2.5 text-sm text-[#252320] outline-none focus:border-[#4F7A5B] focus:ring-2 focus:ring-[#4F7A5B]/20"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[#D96B52]/10 px-3 py-2 text-xs font-medium text-[#B84A32]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-[#4F7A5B] py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#43694D] disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Join Pro Waitlist"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
