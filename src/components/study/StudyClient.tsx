"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BellRing,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { PartnerPresencePill } from "@/components/PartnerPresencePill";
import { PetAvatar } from "@/components/pet/PetAvatar";
import { usePairPresence } from "@/hooks/usePairPresence";
import type { PairContextData } from "@/lib/pair-state";
import { submitCheckInAction } from "@/actions/study";
import { buildNudgeMessage } from "@/lib/game-rules";
import { trackEvent } from "@/lib/analytics";

export function StudyClient({ data }: { data: PairContextData }) {
  const router = useRouter();
  const [takeaway, setTakeaway] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nudgeCopied, setNudgeCopied] = useState(false);
  const [rewardBanner, setRewardBanner] = useState<{
    xpEarned: number;
    coinsEarned: number;
    leveledUp: boolean;
    newLevel: number;
    bothCompletedNow: boolean;
  } | null>(null);

  const handlePartnerCheckIn = useCallback(() => {
    router.refresh();
  }, [router]);

  const myStatus = data.myCompletedToday
    ? "completed"
    : isTyping
    ? "typing"
    : "reading";

  const { partnerStatus, broadcastCheckIn } = usePairPresence({
    pairId: data.pair.id,
    userId: data.userId,
    partnerId: data.partner?.userId ?? null,
    status: myStatus,
    partnerCompletedToday: data.partnerCompletedToday,
    onCheckInBroadcast: handlePartnerCheckIn,
  });

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  // Fallback refresh if user finished and is waiting on Partner #2's Blind Reveal
  useEffect(() => {
    if (
      data.pair.isSoloPreview ||
      !data.partner ||
      !data.myCompletedToday ||
      data.partnerCompletedToday
    ) {
      return;
    }
    const interval = setInterval(() => {
      router.refresh();
    }, 3000);
    return () => clearInterval(interval);
  }, [
    data.pair.isSoloPreview,
    data.partner,
    data.myCompletedToday,
    data.partnerCompletedToday,
    router,
  ]);

  function handleTakeawayChange(value: string) {
    setTakeaway(value);
    if (value.trim().length > 0) {
      setIsTyping(true);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        setIsTyping(false);
      }, 2500);
    } else {
      setIsTyping(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setIsTyping(false);

    const res = await submitCheckInAction({
      pairId: data.pair.id,
      readingId: data.reading.id,
      takeaway,
    });

    setLoading(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    trackEvent("study_completed", {
      day_number: data.reading.dayNumber,
      both_completed: res.bothCompletedNow,
      leveled_up: res.leveledUp,
      solo_preview: data.pair.isSoloPreview,
    });

    setRewardBanner({
      xpEarned: res.xpEarned,
      coinsEarned: res.coinsEarned,
      leveledUp: res.leveledUp,
      newLevel: res.newLevel,
      bothCompletedNow: res.bothCompletedNow,
    });

    await broadcastCheckIn();
    router.refresh();
  }

  async function handleNudge() {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const msg = buildNudgeMessage(
      data.pair.petName,
      data.partner?.displayName ?? null,
      origin
    );
    await navigator.clipboard.writeText(msg);
    trackEvent("nudge_clicked", { source: "study_blind_reveal" });
    setNudgeCopied(true);
    setTimeout(() => setNudgeCopied(false), 2400);
  }

  const partnerActiveOnStudy =
    partnerStatus === "reading" || partnerStatus === "typing";

  return (
    <>
      <main className="flex flex-1 flex-col gap-5 px-5 pt-6 pb-8">
        <header className="space-y-3">
          <div>
            <Link
              href="/home"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#645B51] hover:text-[#252320]"
            >
              ← Back to Pet Home
            </Link>
          </div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4F7A5B]/12 px-2.5 py-1 text-[11px] font-bold text-[#3B6246]">
                  <BookOpen className="h-3 w-3" />
                  Day {data.reading.dayNumber} of 7
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-medium text-[#7A7065] border border-[#E6DACB]">
                  <Clock className="h-3 w-3" />
                  ~3m
                </span>
              </div>
              <h1 className="mt-2 font-serif text-2xl font-semibold text-[#252320]">
                {data.reading.title}
              </h1>
              <p className="text-xs font-semibold text-[#7A7065]">
                {data.reading.reference}
              </p>
            </div>

            {/* Compact animated mini-avatar */}
            <div className="shrink-0 flex flex-col items-center gap-1">
              <PetAvatar
                species={data.pair.petSpecies}
                mood={data.mood}
                hatKey={data.equippedHatKey}
                bgKey={data.equippedBgKey}
                size="mini"
                perkedUp={partnerActiveOnStudy}
              />
              {partnerActiveOnStudy && (
                <span className="text-[10px] font-bold text-[#4F7A5B]">
                  Reading together
                </span>
              )}
            </div>
          </div>

          {/* Live Partner Co-Reading Presence Pill */}
          {!data.pair.isSoloPreview && data.partner && (
            <div>
              <PartnerPresencePill
                partnerName={data.partner.displayName}
                status={partnerStatus}
              />
            </div>
          )}
        </header>

        {/* Scripture Passage Card */}
        <article className="rounded-3xl border border-[#E6DACB] bg-white p-5 shadow-xs">
          <p className="font-serif text-[16px] leading-relaxed text-[#252320]">
            “{data.reading.passageText}”
          </p>
          <div className="mt-4 rounded-2xl bg-[#FAF4EC] p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A7065]">
              Today&apos;s Reflection Prompt
            </p>
            <p className="mt-1 text-sm font-medium text-[#252320]">
              {data.reading.reflectionPrompt}
            </p>
          </div>
        </article>

        {/* Reward celebration banner immediately after check-in */}
        {rewardBanner && (
          <div
            className={`rounded-2xl border p-4 text-sm ${
              rewardBanner.bothCompletedNow
                ? "border-[#CBE0D0] bg-[#EDF7EF]"
                : "border-[#E6DACB] bg-[#FAF4EC]"
            }`}
          >
            <p className="flex items-center gap-1.5 font-bold text-[#2F5B3B]">
              <Sparkles className="h-4 w-4 text-[#E8A838]" />
              {rewardBanner.leveledUp
                ? `${data.pair.petName} leveled up to Level ${rewardBanner.newLevel}!`
                : rewardBanner.bothCompletedNow
                ? `Both finished! ${data.pair.petName} is celebrating!`
                : `Takeaway saved! Waiting on ${data.partner?.displayName ?? "your partner"}.`}
            </p>
            <p className="mt-1 text-xs text-[#43684E]">
              {rewardBanner.bothCompletedNow
                ? `+${rewardBanner.xpEarned} XP & +${rewardBanner.coinsEarned} coins awarded!`
                : "XP & coins unlock as soon as both of you finish today (10:00 timer started)."}
            </p>
            <Link
              href="/home"
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#4F7A5B] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#43694D]"
            >
              {rewardBanner.bothCompletedNow
                ? `← Back to Pet Home & Celebrate`
                : `← Back to Pet Home`}
            </Link>
          </div>
        )}

        {/* Check-In Form vs Blind Reveal */}
        {!data.myCompletedToday ? (
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-[#E6DACB] bg-white p-4 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <label
                htmlFor="takeaway-input"
                className="text-xs font-bold uppercase tracking-wider text-[#7A7065]"
              >
                Your 1-Sentence Takeaway
              </label>
              <span className="text-[11px] text-[#7A7065]">
                {takeaway.length}/280
              </span>
            </div>

            {data.partnerCompletedToday && data.partner && (
              <p className="rounded-xl bg-[#FFF6DF] px-3 py-2 text-xs font-medium text-[#9C6609]">
                ✨ {data.partner.displayName} already finished! Submit yours to
                unlock Blind Reveal, XP &amp; coins.
              </p>
            )}

            <textarea
              id="takeaway-input"
              required
              rows={3}
              maxLength={280}
              value={takeaway}
              onChange={(e) => handleTakeawayChange(e.target.value)}
              placeholder="Write 1 sentence on what stood out to you..."
              className="w-full resize-none rounded-2xl border border-[#DFD3C3] bg-[#FDF8F2] p-3.5 text-sm outline-none focus:border-[#4F7A5B] focus:ring-2 focus:ring-[#4F7A5B]/20"
            />

            {error && (
              <p className="rounded-xl bg-[#D96B52]/10 px-3 py-2 text-xs font-medium text-[#B84A32]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4F7A5B] py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#43694D] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {loading ? "Saving..." : "Finish Today's Reading"}
            </button>
          </form>
        ) : (
          <section className="space-y-3">
            {/* My takeaway */}
            <div className="rounded-2xl border border-[#CFE0D3] bg-[#F2F8F3] p-4 space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#3B6246]">
                    Your Takeaway ({data.displayName})
                  </span>
                  <span className="text-[11px] font-semibold text-[#4F7A5B]">
                    Done ✅
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-[#252320]">
                  {data.myTakeawayToday}
                </p>
              </div>
              {data.pair.isSoloPreview && (
                <Link
                  href="/home"
                  className="flex w-full items-center justify-center rounded-xl bg-[#4F7A5B] py-2.5 text-xs font-bold text-white hover:bg-[#43694D]"
                >
                  ← Back to Pet Home
                </Link>
              )}
            </div>

            {/* Partner Blind Reveal */}
            {!data.pair.isSoloPreview && (
              <div className="rounded-2xl border border-[#E6DACB] bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#252320]">
                    {data.partner
                      ? `${data.partner.displayName}'s Takeaway`
                      : "Partner's Takeaway"}
                  </span>
                  <span className="text-[11px] font-semibold text-[#7A7065]">
                    {data.partnerCompletedToday
                      ? "Blind Reveal Unlocked 🎉"
                      : "Locked 🔒"}
                  </span>
                </div>

                {data.partnerCompletedToday && data.partnerTakeawayToday ? (
                  <>
                    <p className="mt-2 rounded-xl bg-[#FAF4EC] p-3 text-sm text-[#252320]">
                      {data.partnerTakeawayToday}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Link
                        href="/home"
                        className="flex items-center justify-center rounded-xl bg-[#4F7A5B] py-2.5 text-xs font-bold text-white hover:bg-[#43694D]"
                      >
                        ← Back to Pet Home
                      </Link>
                      <Link
                        href="/shop"
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-[#E8A838] py-2.5 text-xs font-bold text-white hover:bg-[#D49529]"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Pet Shop
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="mt-2.5 space-y-2.5">
                    <div className="flex items-center gap-2.5 rounded-xl bg-[#F5EDE2] p-3 text-xs text-[#645B51]">
                      <Lock className="h-4 w-4 shrink-0 text-[#7A7065]" />
                      <span>
                        {data.partner
                          ? `${data.partner.displayName}'s note stays hidden until they finish today's 3-minute reading.`
                          : "Once your partner joins, their note will unlock here after you both read."}
                      </span>
                    </div>

                    <Link
                      href="/home"
                      className="flex w-full items-center justify-center rounded-xl bg-[#4F7A5B] py-2.5 text-xs font-bold text-white hover:bg-[#43694D]"
                    >
                      ← Back to Pet Home
                    </Link>

                    {data.partner && (
                      <button
                        type="button"
                        onClick={handleNudge}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#DFD3C3] bg-[#FDF8F2] py-2.5 text-xs font-semibold text-[#252320]"
                      >
                        {nudgeCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#4F7A5B]" />
                            Nudge copied!
                          </>
                        ) : (
                          <>
                            <BellRing className="h-3.5 w-3.5 text-[#E8A838]" />
                            Nudge {data.partner.displayName} to Reveal
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>

      <BottomNav />
    </>
  );
}
