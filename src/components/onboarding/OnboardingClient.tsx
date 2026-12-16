"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookHeart,
  Check,
  Copy,
  Share2,
  Sparkles,
  Users,
} from "lucide-react";
import { PetAvatar } from "@/components/pet/PetAvatar";
import { AcceptInviteCard } from "@/components/AcceptInviteCard";
import { JoinInviteForm } from "@/components/JoinInviteForm";
import { ensureAnonymousSession } from "@/lib/supabase/session-client";
import {
  createPairAction,
  type InvitePreviewData,
} from "@/actions/onboarding";
import { trackEvent } from "@/lib/analytics";

interface OnboardingClientProps {
  invitePreview: InvitePreviewData | null;
  invalidInviteCode: string | null;
  alreadyPaired: boolean;
}

type FlowStep = "HERO" | "STEP_1" | "STEP_2" | "JOIN_INVITE";

export function OnboardingClient({
  invitePreview,
  invalidInviteCode,
  alreadyPaired,
}: OnboardingClientProps) {
  const router = useRouter();
  const [step, setStep] = useState<FlowStep>(
    invitePreview ? "JOIN_INVITE" : "HERO"
  );
  const [soloMode, setSoloMode] = useState(false);

  // Step 1 form state
  const [species, setSpecies] = useState<"LAMB" | "DOVE">("LAMB");
  const [petName, setPetName] = useState("Barnabas");
  const [displayName, setDisplayName] = useState("");

  // Step 2 invite state
  const [inviteCode, setInviteCode] = useState<string>("");
  const [copied, setCopied] = useState(false);

  // Manual join form toggle on Hero
  const [showJoinForm, setShowJoinForm] = useState(Boolean(invalidInviteCode));

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    invalidInviteCode
      ? `Invite code "${invalidInviteCode}" wasn't found. Paste another link or start your own pet.`
      : null
  );

  async function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await ensureAnonymousSession();
      const res = await createPairAction({
        displayName,
        petName,
        petSpecies: species,
        isSoloPreview: soloMode,
      });

      if (!res.ok) {
        setError(res.error);
        setLoading(false);
        return;
      }

      trackEvent("pair_created", {
        species,
        solo_preview: soloMode,
      });

      if (soloMode) {
        router.push("/home");
        router.refresh();
        return;
      }

      setInviteCode(res.inviteCode);
      setStep("STEP_2");
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  function getInviteUrl() {
    if (typeof window === "undefined") return `?invite=${inviteCode}`;
    return `${window.location.origin}/?invite=${inviteCode}`;
  }

  async function handleCopyInvite() {
    const url = getInviteUrl();
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleShareInvite() {
    const url = getInviteUrl();
    const text = `Want to co-parent ${petName} with me? Our 3-minute daily Bible pet is ready: ${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `Join ${petName} on Selah Duo`, text, url });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Screen 1A: Partner 2 Invite Landing (?invite=CODE)
  if (step === "JOIN_INVITE" && invitePreview) {
    return (
      <main className="flex flex-1 flex-col justify-center p-6">
        <AcceptInviteCard
          preview={invitePreview}
          cancelLabel="Cancel"
          onCancel={() => {
            setStep("HERO");
            router.replace("/");
          }}
        />
      </main>
    );
  }

  // Screen 1B: Step 2 - Share Invite Code
  if (step === "STEP_2") {
    return (
      <main className="flex flex-1 flex-col justify-between p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4F7A5B]/12 px-3 py-1 text-xs font-bold text-[#3B6246]">
            Step 2 of 2 • Invite Your Partner
          </span>

          <h1 className="mt-4 font-serif text-2xl font-semibold">
            {petName} is waiting for co-parent #2!
          </h1>
          <p className="mt-2 text-sm text-[#645B51]">
            Send this 1-tap link to your spouse, friend, or study buddy. They
            can join in seconds with no sign-up friction.
          </p>

          <div className="mt-5">
            <PetAvatar species={species} mood="WAITING" bgKey="sunrise" />
          </div>

          <div className="mt-5 rounded-2xl border border-[#E6DACB] bg-white p-4 text-center shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#7A7065]">
              6-Character Invite Code
            </p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-[0.2em] text-[#252320]">
              {inviteCode}
            </p>
            <p className="mt-2 truncate rounded-xl bg-[#F5EDE2] px-3 py-1.5 text-xs text-[#645B51]">
              {getInviteUrl()}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFD3C3] bg-[#FDF8F2] py-2.5 text-xs font-semibold text-[#252320] hover:bg-[#F5EDE2]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#4F7A5B]" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Link
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleShareInvite}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#E8A838] py-2.5 text-xs font-semibold text-white hover:bg-[#D49529]"
              >
                <Share2 className="h-3.5 w-3.5" />
                Send Invite
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            router.push("/home");
            router.refresh();
          }}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4F7A5B] py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#43694D]"
        >
          Go to Our Pet Home
          <ArrowRight className="h-4 w-4" />
        </button>
      </main>
    );
  }

  // Screen 1C: Step 1 - Pick Pet + Name Pet + Display Name
  if (step === "STEP_1") {
    return (
      <main className="flex flex-1 flex-col justify-between p-6">
        <form onSubmit={handleStep1Submit} className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4F7A5B]/12 px-3 py-1 text-xs font-bold text-[#3B6246]">
                {soloMode ? "Solo Preview Setup" : "Step 1 of 2 • Adopt Together"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep("HERO");
                  setError(null);
                }}
                className="text-xs font-semibold text-[#7A7065] hover:text-[#252320]"
              >
                Back
              </button>
            </div>

            <h1 className="mt-4 font-serif text-2xl font-semibold">
              Pick your shared Bible pet
            </h1>

            {/* Species selector */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              {(["LAMB", "DOVE"] as const).map((option) => {
                const active = species === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setSpecies(option);
                      if (petName === "Barnabas" || petName === "Selah") {
                        setPetName(option === "LAMB" ? "Barnabas" : "Selah");
                      }
                    }}
                    className={`flex flex-col items-center rounded-2xl border-2 p-3 transition ${
                      active
                        ? "border-[#4F7A5B] bg-[#F2F8F3]"
                        : "border-[#E6DACB] bg-white hover:bg-[#FAF6F0]"
                    }`}
                  >
                    <PetAvatar species={option} mood="HAPPY" size="sm" />
                    <span className="mt-2 text-sm font-bold text-[#252320]">
                      {option === "LAMB" ? "Little Lamb" : "Gentle Dove"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="pet-name"
                  className="block text-xs font-semibold uppercase tracking-wide text-[#7A7065]"
                >
                  Pet Name
                </label>
                <input
                  id="pet-name"
                  type="text"
                  required
                  maxLength={24}
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  placeholder="e.g. Barnabas"
                  className="mt-1.5 w-full rounded-2xl border border-[#DFD3C3] bg-white px-4 py-3 text-sm outline-none focus:border-[#4F7A5B] focus:ring-2 focus:ring-[#4F7A5B]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="creator-name"
                  className="block text-xs font-semibold uppercase tracking-wide text-[#7A7065]"
                >
                  Your Display Name
                </label>
                <input
                  id="creator-name"
                  type="text"
                  required
                  maxLength={30}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Hannah"
                  className="mt-1.5 w-full rounded-2xl border border-[#DFD3C3] bg-white px-4 py-3 text-sm outline-none focus:border-[#4F7A5B] focus:ring-2 focus:ring-[#4F7A5B]/20"
                />
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-xl bg-[#D96B52]/10 px-3 py-2 text-xs font-medium text-[#B84A32]">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4F7A5B] py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#43694D] disabled:opacity-60"
          >
            {loading
              ? "Creating your pet..."
              : soloMode
              ? "Enter Solo Preview"
              : "Create Pet & Get Invite Code"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </main>
    );
  }

  // Screen 1D: Hero Pitch
  return (
    <main className="flex flex-1 flex-col justify-between p-6">
      <div>
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#4F7A5B]/12 px-3 py-1 text-xs font-bold text-[#3B6246]">
            <BookHeart className="h-3.5 w-3.5" />
            Selah Duo
          </div>
          {alreadyPaired && (
            <button
              type="button"
              onClick={() => router.push("/home")}
              className="text-xs font-semibold text-[#4F7A5B] underline underline-offset-2"
            >
              Return to Pet Home →
            </button>
          )}
        </div>

        <h1 className="mt-5 font-serif text-3xl font-semibold leading-tight text-[#252320]">
          Raise one Bible pet together in 3 minutes a day.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#645B51]">
          Pair with a friend or partner. Read today&apos;s short passage, share
          a blind-reveal takeaway, and keep your shared Lamb or Dove happy—or
          dramatically dramatic if someone skips.
        </p>

        <div className="mt-5">
          <PetAvatar species="LAMB" mood="HAPPY" hatKey="sprout" bgKey="meadow" />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] font-medium text-[#645B51]">
          <div className="rounded-2xl bg-white p-2.5 border border-[#EAE0D2]">
            <span className="block text-base">📖</span>
            3-Min WEB Read
          </div>
          <div className="rounded-2xl bg-white p-2.5 border border-[#EAE0D2]">
            <span className="block text-base">🫣</span>
            Blind Reveal
          </div>
          <div className="rounded-2xl bg-white p-2.5 border border-[#EAE0D2]">
            <span className="block text-base">🐑</span>
            1 Shared Pet
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-[#D96B52]/10 px-3 py-2 text-xs font-medium text-[#B84A32]">
            {error}
          </p>
        )}
      </div>

      <div className="mt-6 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            setSoloMode(false);
            setStep("STEP_1");
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4F7A5B] py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#43694D]"
        >
          Start With a Partner
          <ArrowRight className="h-4 w-4" />
        </button>

        {!showJoinForm ? (
          <button
            type="button"
            onClick={() => {
              setShowJoinForm(true);
              setError(null);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#DFD3C3] bg-white py-3 text-sm font-semibold text-[#252320] hover:bg-[#F5EDE2]"
          >
            <Users className="h-4 w-4 text-[#4F7A5B]" />
            Join a Friend&apos;s Pet
          </button>
        ) : (
          <JoinInviteForm onCancel={() => setShowJoinForm(false)} />
        )}

        <button
          type="button"
          onClick={() => {
            setSoloMode(true);
            setStep("STEP_1");
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-semibold text-[#645B51] hover:bg-[#F5EDE2]/70 hover:text-[#252320]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#E8A838]" />
          Preview Solo
        </button>
      </div>
    </main>
  );
}
