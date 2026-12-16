"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Users } from "lucide-react";
import {
  lookupInviteAction,
  type InvitePreviewData,
} from "@/actions/onboarding";
import { AcceptInviteCard } from "@/components/AcceptInviteCard";
import { extractInviteCode } from "@/lib/game-rules";

interface JoinInviteFormProps {
  defaultDisplayName?: string;
  autoFocus?: boolean;
  onCancel?: () => void;
}

export function JoinInviteForm({
  defaultDisplayName = "",
  autoFocus = true,
  onCancel,
}: JoinInviteFormProps) {
  const router = useRouter();
  const codeInputRef = useRef<HTMLInputElement>(null);

  const [inviteInput, setInviteInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<InvitePreviewData | null>(null);
  const [alreadyJoinedPet, setAlreadyJoinedPet] = useState<string | null>(null);

  useEffect(() => {
    if (autoFocus && !preview) {
      codeInputRef.current?.focus();
    }
  }, [autoFocus, preview]);

  function handleCodeChange(value: string) {
    setError(null);
    setAlreadyJoinedPet(null);
    const looksLikeLink =
      value.includes("http") || value.includes("invite=") || value.includes("?");
    if (looksLikeLink) {
      setInviteInput(extractInviteCode(value));
      return;
    }
    setInviteInput(value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6));
  }

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAlreadyJoinedPet(null);

    const code = extractInviteCode(inviteInput);
    if (code.length !== 6) {
      setError(
        "Enter a 6-character invite code or paste your friend's invite link."
      );
      codeInputRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await lookupInviteAction(code);
      setLoading(false);

      if (!res.ok) {
        if (res.alreadyJoined && res.preview) {
          setAlreadyJoinedPet(res.preview.petName);
          return;
        }
        setError(res.error);
        return;
      }

      setPreview(res.preview);
    } catch {
      setLoading(false);
      setError("Could not look up that invite code. Please try again.");
    }
  }

  if (preview) {
    return (
      <AcceptInviteCard
        preview={preview}
        defaultDisplayName={defaultDisplayName}
        compact
        cancelLabel="Back"
        onCancel={() => {
          setPreview(null);
          setError(null);
        }}
      />
    );
  }

  return (
    <form
      onSubmit={handleLookup}
      className="rounded-3xl border border-[#DFD3C3] bg-white p-4 shadow-xs space-y-3 text-left"
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3B6246]">
          <Users className="h-3.5 w-3.5" />
          Join a Friend&apos;s Pet
        </span>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-semibold text-[#7A7065] hover:text-[#252320]"
          >
            Cancel
          </button>
        )}
      </div>

      <div>
        <label
          htmlFor="friend-invite-code"
          className="block text-[11px] font-semibold uppercase tracking-wide text-[#7A7065]"
        >
          Invite Code or Full Link
        </label>
        <input
          ref={codeInputRef}
          id="friend-invite-code"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={inviteInput}
          onChange={(e) => handleCodeChange(e.target.value)}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            const extracted = extractInviteCode(pasted);
            if (extracted) {
              e.preventDefault();
              setInviteInput(extracted);
              setError(null);
              setAlreadyJoinedPet(null);
            }
          }}
          placeholder="Paste link or 6-char code"
          className="mt-1 w-full rounded-2xl border border-[#DFD3C3] bg-[#FDF8F2] px-3.5 py-2.5 text-center font-mono text-sm tracking-widest text-[#252320] placeholder:font-sans placeholder:text-xs placeholder:tracking-normal placeholder:text-[#9B9084] outline-none focus:border-[#4F7A5B] focus:ring-2 focus:ring-[#4F7A5B]/20"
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

      {alreadyJoinedPet && (
        <div className="rounded-xl bg-[#F2F8F3] border border-[#CFE0D3] px-3 py-2.5 text-xs text-[#2F5B3B] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4F7A5B]" />
            You&apos;ve already joined {alreadyJoinedPet}!
          </span>
          <button
            type="button"
            onClick={() => {
              router.push("/home");
              router.refresh();
            }}
            className="shrink-0 font-bold underline underline-offset-2"
          >
            Open Home
          </button>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#252320] py-3 text-xs font-semibold text-white hover:bg-[#3A3631] disabled:opacity-60"
      >
        {loading ? "Looking up invite..." : "Find Pet & Review Invite"}
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}
