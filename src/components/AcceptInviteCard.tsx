"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Users } from "lucide-react";
import { PetAvatar } from "@/components/pet/PetAvatar";
import {
  joinPairByInviteAction,
  type InvitePreviewData,
} from "@/actions/onboarding";
import { trackEvent } from "@/lib/analytics";
import { ensureAnonymousSession } from "@/lib/supabase/session-client";

interface AcceptInviteCardProps {
  preview: InvitePreviewData;
  defaultDisplayName?: string;
  onCancel?: () => void;
  cancelLabel?: string;
  compact?: boolean;
}

export function AcceptInviteCard({
  preview,
  defaultDisplayName = "",
  onCancel,
  cancelLabel = "Cancel",
  compact = false,
}: AcceptInviteCardProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(defaultDisplayName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alreadyJoined, setAlreadyJoined] = useState(preview.alreadyJoined);

  const speciesLabel =
    preview.petSpecies === "LAMB" ? "Little Lamb" : "Gentle Dove";

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (displayName.trim().length < 1) {
      setError("Enter your first name before accepting.");
      return;
    }

    setLoading(true);
    try {
      await ensureAnonymousSession();
      const res = await joinPairByInviteAction({
        inviteCode: preview.inviteCode,
        displayName,
      });

      if (!res.ok) {
        setError(res.error);
        setLoading(false);
        return;
      }

      if (res.alreadyMember) {
        setAlreadyJoined(true);
        setLoading(false);
        router.refresh();
        return;
      }

      trackEvent("partner_joined", {
        species: res.petSpecies,
      });

      router.replace("/home?joined=1");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not join this duo."
      );
      setLoading(false);
    }
  }

  return (
    <div className="rounded-3xl border border-[#DFD3C3] bg-white p-5 shadow-xs space-y-4 text-left">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4F7A5B]/12 px-3 py-1 text-xs font-bold text-[#3B6246]">
          <Users className="h-3.5 w-3.5" />
          Accept Invite
        </span>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-semibold text-[#7A7065] hover:text-[#252320]"
          >
            {cancelLabel}
          </button>
        )}
      </div>

      {/* Target Pet & Inviter Summary */}
      <div className="flex items-center gap-3.5 rounded-2xl bg-[#FAF4EC] p-3 border border-[#EAE0D2]">
        <PetAvatar
          species={preview.petSpecies}
          mood="WAITING"
          bgKey="meadow"
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A7065]">
            {speciesLabel} • Code {preview.inviteCode}
          </p>
          <p className="truncate font-serif text-lg font-semibold text-[#252320]">
            {preview.petName}
          </p>
          <p className="mt-0.5 text-xs text-[#645B51]">
            Invited by <strong className="text-[#252320]">{preview.creatorName}</strong>
          </p>
        </div>
      </div>

      {!compact && (
        <p className="text-xs leading-relaxed text-[#645B51]">
          Read one 3-minute Bible passage a day together, unlock blind-reveal
          takeaways, and keep {preview.petName} thriving.
        </p>
      )}

      {alreadyJoined ? (
        <div className="rounded-2xl border border-[#CFE0D3] bg-[#F2F8F3] p-3.5 text-center space-y-2.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F5B3B]">
            <CheckCircle2 className="h-4 w-4 text-[#4F7A5B]" />
            You&apos;ve already joined {preview.petName}!
          </p>
          <button
            type="button"
            onClick={() => {
              router.push("/home");
              router.refresh();
            }}
            className="w-full rounded-2xl bg-[#4F7A5B] py-3 text-xs font-semibold text-white hover:bg-[#43694D]"
          >
            Go to {preview.petName}&apos;s Home →
          </button>
        </div>
      ) : preview.isFull || preview.isSoloPreview ? (
        <div className="rounded-2xl border border-[#E6DACB] bg-[#FAF4EC] p-3.5 text-center space-y-2.5">
          <p className="text-xs font-medium text-[#252320]">
            {preview.isFull
              ? "This duo is already full (2/2 members)."
              : "This pet is still in Solo Preview mode."}
          </p>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full rounded-2xl bg-[#252320] py-2.5 text-xs font-semibold text-white"
            >
              Try Another Invite
            </button>
          )}
        </div>
      ) : (
        <form onSubmit={handleAccept} className="space-y-3">
          <div>
            <label
              htmlFor="accept-invite-display-name"
              className="block text-[11px] font-semibold uppercase tracking-wide text-[#7A7065]"
            >
              Your First Name
            </label>
            <input
              id="accept-invite-display-name"
              type="text"
              required
              autoFocus
              maxLength={30}
              placeholder="e.g. Jordan"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-[#DFD3C3] bg-[#FDF8F2] px-4 py-2.5 text-sm text-[#252320] outline-none focus:border-[#4F7A5B] focus:ring-2 focus:ring-[#4F7A5B]/20"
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

          <div className="flex gap-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="rounded-2xl border border-[#DFD3C3] bg-white px-4 py-3 text-xs font-semibold text-[#645B51] hover:bg-[#F5EDE2] disabled:opacity-60"
              >
                {cancelLabel}
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-2xl bg-[#4F7A5B] py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#43694D] disabled:opacity-60"
            >
              {loading ? "Connecting..." : "Accept Invite"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
