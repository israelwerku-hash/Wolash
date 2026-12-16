"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Check,
  CloudRain,
  Coins,
  Copy,
  Flame,
  Sparkles,
  Timer,
  UserPlus,
  Users,
} from "lucide-react";
import { PetAvatar } from "@/components/pet/PetAvatar";
import { BottomNav } from "@/components/BottomNav";
import { JoinInviteForm } from "@/components/JoinInviteForm";
import { LinkGoogleBanner } from "@/components/LinkGoogleBanner";
import { PartnerPresencePill } from "@/components/PartnerPresencePill";
import { usePairPresence } from "@/hooks/usePairPresence";
import {
  buildNudgeMessage,
  OVERDUE_XP_PENALTY,
  XP_PER_LEVEL,
} from "@/lib/game-rules";
import type { PairContextData } from "@/lib/pair-state";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { convertSoloToPartnerAction } from "@/actions/onboarding";
import {
  acknowledgeForfeitAction,
  applyOverduePenaltyAction,
} from "@/actions/resolution";
import { trackEvent } from "@/lib/analytics";

function formatMmSs(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PetHomeClient({
  data,
  justJoined = false,
}: {
  data: PairContextData;
  justJoined?: boolean;
}) {
  const router = useRouter();
  const [nudgeCopied, setNudgeCopied] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [convertingSolo, setConvertingSolo] = useState(false);
  const [ackLoading, setAckLoading] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [celebratingJustJoined, setCelebratingJustJoined] =
    useState(justJoined);
  const [prevPartnerId, setPrevPartnerId] = useState(
    data.partner?.userId ?? null
  );
  const [clientNowMs, setClientNowMs] = useState<number | null>(null);

  // Detect live transition from waiting -> paired without calling setState in useEffect
  const currentPartnerId = data.partner?.userId ?? null;
  if (currentPartnerId !== prevPartnerId) {
    setPrevPartnerId(currentPartnerId);
    if (!prevPartnerId && currentPartnerId) {
      setCelebratingJustJoined(true);
    }
  }

  // Clean ?joined=1 query param after Partner #2 arrives
  useEffect(() => {
    if (justJoined) {
      window.history.replaceState(null, "", "/home");
    }
  }, [justJoined]);

  useEffect(() => {
    if (!celebratingJustJoined) return;
    const timer = setTimeout(() => setCelebratingJustJoined(false), 4500);
    return () => clearTimeout(timer);
  }, [celebratingJustJoined]);

  // 1-second live tick whenever either the 10-min depressed timer or 5-min celebration window is active
  const needsLiveClock = Boolean(
    data.depressedAtIso || data.celebrationEndsAtIso
  );
  useEffect(() => {
    if (!needsLiveClock) return;
    const initialTick = setTimeout(() => setClientNowMs(Date.now()), 0);
    const interval = setInterval(() => {
      setClientNowMs(Date.now());
    }, 1000);
    return () => {
      clearTimeout(initialTick);
      clearInterval(interval);
    };
  }, [needsLiveClock]);

  const handleBroadcastRefresh = useCallback(() => {
    router.refresh();
  }, [router]);

  const { partnerStatus } = usePairPresence({
    pairId: data.pair.id,
    userId: data.userId,
    partnerId: data.partner?.userId ?? null,
    status: data.myCompletedToday ? "completed" : "idle",
    partnerCompletedToday: data.partnerCompletedToday,
    onCheckInBroadcast: handleBroadcastRefresh,
  });

  // Real-time duo status updates via Supabase Postgres Changes
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`pair-${data.pair.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "Pair",
          filter: `id=eq.${data.pair.id}`,
        },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "PairMember",
          filter: `pairId=eq.${data.pair.id}`,
        },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "CheckIn",
          filter: `pairId=eq.${data.pair.id}`,
        },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "Forfeit",
          filter: `pairId=eq.${data.pair.id}`,
        },
        () => router.refresh()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [data.pair.id, router]);

  // Fallback refresh while waiting for partner #2 to join OR waiting on today's partner completion
  useEffect(() => {
    const waitingForJoin = !data.pair.isSoloPreview && !data.partner;
    const waitingForStudy = Boolean(data.waitingSinceIso);
    if (!waitingForJoin && !waitingForStudy) return;

    const interval = setInterval(() => {
      router.refresh();
    }, 3000);
    return () => clearInterval(interval);
  }, [data.pair.isSoloPreview, data.partner, data.waitingSinceIso, router]);

  const effectiveNowMs = clientNowMs ?? data.serverNowMs;
  const depressedRemainingMs = data.depressedAtIso
    ? Math.max(0, Date.parse(data.depressedAtIso) - effectiveNowMs)
    : null;
  const celebrationRemainingMs = data.celebrationEndsAtIso
    ? Math.max(0, Date.parse(data.celebrationEndsAtIso) - effectiveNowMs)
    : 0;

  const isCelebrationWindow = celebrationRemainingMs > 0;
  const isJumpingOrCelebrating =
    celebratingJustJoined || isCelebrationWindow;

  const liveMood =
    data.mood === "DRAMATIC" || data.mood === "HAPPY"
      ? data.mood
      : depressedRemainingMs !== null && depressedRemainingMs <= 0
      ? "DEPRESSED"
      : data.mood;

  const isDepressed = liveMood === "DEPRESSED";
  const penaltyRequestedRef = useRef(false);

  // Trigger persisted one-time -XP penalty when the 10-minute timer expires live on /home
  useEffect(() => {
    if (!isDepressed) {
      penaltyRequestedRef.current = false;
      return;
    }
    if (data.penaltyAppliedToday || penaltyRequestedRef.current) return;
    penaltyRequestedRef.current = true;
    applyOverduePenaltyAction(data.pair.id)
      .then((res) => {
        if (res.ok && res.applied) {
          router.refresh();
        }
      })
      .catch(() => {});
  }, [isDepressed, data.penaltyAppliedToday, data.pair.id, router]);

  function getDuoStatusLine(): string {
    if (data.pair.isSoloPreview) {
      return data.myCompletedToday
        ? "Solo check-in done ✅ — Ready for tomorrow!"
        : "Solo Preview • Tap below for today's 3-min study";
    }
    if (!data.partner) {
      return `Waiting for your partner to join (${data.pair.inviteCode})`;
    }
    if (data.myCompletedToday && data.partnerCompletedToday) {
      return `Both finished ✅ — ${data.pair.petName} earned +75 XP & +50 coins!`;
    }
    if (isDepressed) {
      return data.myCompletedToday
        ? `${data.pair.petName} is lonely — waiting on ${data.partner.displayName} to unfreeze XP & coins`
        : `${data.pair.petName} is lonely — finish today's study to brighten the sky!`;
    }
    if (data.myCompletedToday && !data.partnerCompletedToday) {
      return `You finished ✅ — Waiting on ${data.partner.displayName} ⏳`;
    }
    if (!data.myCompletedToday && data.partnerCompletedToday) {
      return `${data.partner.displayName} finished ✅ — Your turn to unlock XP & coins!`;
    }
    return `Waiting on you & ${data.partner.displayName} today`;
  }

  async function handleOneTapNudge() {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const msg = buildNudgeMessage(
      data.pair.petName,
      data.partner?.displayName ?? null,
      origin
    );
    await navigator.clipboard.writeText(msg);
    trackEvent("nudge_clicked", {
      pet_species: data.pair.petSpecies,
      has_partner: Boolean(data.partner),
    });
    setNudgeCopied(true);
    setTimeout(() => setNudgeCopied(false), 2600);
  }

  async function handleCopyInviteLink() {
    const url = `${window.location.origin}/?invite=${data.pair.inviteCode}`;
    await navigator.clipboard.writeText(url);
    setInviteCopied(true);
    setTimeout(() => setInviteCopied(false), 2200);
  }

  async function handleConvertSolo() {
    setConvertingSolo(true);
    const res = await convertSoloToPartnerAction(data.pair.id);
    setConvertingSolo(false);
    if (res.ok) {
      router.refresh();
    }
  }

  async function handleAcknowledgeForfeit() {
    if (!data.activeForfeit) return;
    setAckLoading(true);
    await acknowledgeForfeitAction(data.activeForfeit.id);
    setAckLoading(false);
    router.refresh();
  }

  const xpPercent = Math.min(
    100,
    Math.round((data.pair.petXp / XP_PER_LEVEL) * 100)
  );

  const moodLabel =
    liveMood === "HAPPY"
      ? isCelebrationWindow
        ? "Celebrating Together!"
        : "Happy & Nourished"
      : liveMood === "DEPRESSED"
      ? "Sleepy & Lonely"
      : liveMood === "PAIRED"
      ? "Paired & Happy"
      : liveMood === "DRAMATIC"
      ? "Dramatic Mode"
      : "Waiting Expectantly";

  return (
    <>
      <main className="flex flex-1 flex-col gap-5 px-5 pt-6 pb-8">
        {/* Top stats bar */}
        <header className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A7065]">
              {data.pair.isSoloPreview
                ? `${data.displayName} (Solo Preview)`
                : data.partner
                ? data.displayName === data.partner.displayName
                  ? `${data.displayName} (You) & ${data.partner.displayName}`
                  : `${data.displayName} & ${data.partner.displayName}`
                : `${data.displayName} • Waiting on Partner`}
            </p>
            <h1 className="font-serif text-xl font-semibold text-[#252320]">
              {data.pair.petName}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <div
              title="Shared streak"
              className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#252320] border border-[#E6DACB] shadow-2xs"
            >
              <Flame className="h-3.5 w-3.5 text-[#E06D3B]" />
              <span>{data.pair.currentStreak}d</span>
            </div>
            <div
              title="Shared coins"
              className="flex items-center gap-1 rounded-full bg-[#FFF6DF] px-3 py-1.5 text-xs font-bold text-[#9C6609] border border-[#F2DCAA]"
            >
              <Coins className="h-3.5 w-3.5 text-[#E8A838]" />
              <span>{data.pair.coins}</span>
            </div>
          </div>
        </header>

        {/* Gentle newly-paired celebration banner */}
        {celebratingJustJoined && data.partner && !isCelebrationWindow && (
          <div className="rounded-2xl border border-[#CFE0D3] bg-[#EDF7EF] px-4 py-3 text-xs text-[#2F5B3B] flex items-center gap-2.5 shadow-2xs">
            <Sparkles className="h-4 w-4 shrink-0 text-[#E8A838]" />
            <span>
              <strong>Connected!</strong> You and {data.partner.displayName} are
              now co-parenting {data.pair.petName} together.
            </span>
          </div>
        )}

        {/* 5-Minute Both-Finished Celebration Banner */}
        {isCelebrationWindow && (
          <div className="rounded-2xl border border-[#F2DCAA] bg-[#FFF8E6] px-4 py-3 text-xs text-[#7D5106] flex items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#E8A838]" />
              <span>
                <strong>Joyful Celebration!</strong> Both finished today —{" "}
                {data.pair.petName} is jumping for joy!
              </span>
            </div>
            <span className="shrink-0 font-mono text-[11px] font-bold text-[#9C6609]">
              {formatMmSs(celebrationRemainingMs)}
            </span>
          </div>
        )}

        {/* Dramatic Mode banner (missing yesterday) */}
        {data.canPickForfeit && (
          <Link
            href="/shop#resolution"
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#F0C3B8] bg-[#FFF2EE] p-3.5 text-xs"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D96B52]" />
              <div>
                <p className="font-bold text-[#9A3A24]">
                  {data.partner?.displayName} missed yesterday!
                </p>
                <p className="mt-0.5 text-[#7B483B]">
                  {data.pair.petName} is in Dramatic Mode. Pick a playful
                  forfeit to resolve it →
                </p>
              </div>
            </div>
          </Link>
        )}

        {data.activeForfeit && !data.activeForfeit.acknowledged && (
          <div className="rounded-2xl border border-[#F0C3B8] bg-[#FFF2EE] p-3.5 text-xs">
            <p className="font-bold text-[#9A3A24]">
              🎭 Playful Forfeit Active
            </p>
            <p className="mt-1 text-sm font-semibold text-[#252320]">
              “{data.activeForfeit.promptText}”
            </p>
            {data.activeForfeit.owedByUserId === data.userId ? (
              <button
                type="button"
                onClick={handleAcknowledgeForfeit}
                disabled={ackLoading}
                className="mt-2.5 rounded-xl bg-[#D96B52] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C35840] disabled:opacity-60"
              >
                {ackLoading ? "Updating..." : "Got it — I accept! Calm our pet"}
              </button>
            ) : (
              <p className="mt-1 text-[#7B483B]">
                Waiting for {data.partner?.displayName} to accept it.
              </p>
            )}
          </div>
        )}

        {/* Shared Pet Card (transitions to #0B0B0C true deep black storm theme when DEPRESSED) */}
        <section
          className={`rounded-3xl border p-4 shadow-xs transition-colors duration-500 ${
            isDepressed
              ? "border-[#2A2A2E] bg-[#0B0B0C] text-[#F7F2EA]"
              : "border-[#E6DACB] bg-white text-[#252320]"
          }`}
        >
          <PetAvatar
            species={data.pair.petSpecies}
            mood={liveMood}
            hatKey={data.equippedHatKey}
            bgKey={data.equippedBgKey}
            celebrating={isJumpingOrCelebrating}
          />

          <div className="mt-4 flex items-center justify-between gap-2 px-1">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                isDepressed ? "text-[#A7C4DF]" : "text-[#4F7A5B]"
              }`}
            >
              {isDepressed ? (
                <CloudRain className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Level {data.pair.petLevel} • {moodLabel}
            </span>
            <div className="flex items-center gap-1.5">
              {isDepressed && (
                <span className="rounded-full bg-[#2E1A18] px-2 py-0.5 text-[10px] font-bold text-[#F59E8B] border border-[#4D2A26]">
                  {data.penaltyAppliedToday
                    ? data.penaltyXpLost > 0
                      ? `-${data.penaltyXpLost} XP`
                      : "0 XP (floored)"
                    : `-${OVERDUE_XP_PENALTY} XP`}
                </span>
              )}
              <span
                className={`text-[11px] font-medium ${
                  isDepressed ? "text-[#D4CEC6]" : "text-[#7A7065]"
                }`}
              >
                {data.pair.petXp}/{XP_PER_LEVEL} XP
              </span>
            </div>
          </div>
          <div
            className={`mt-2 h-2.5 w-full overflow-hidden rounded-full ${
              isDepressed ? "bg-[#222226]" : "bg-[#EFE5D8]"
            }`}
          >
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                isDepressed ? "bg-[#6C88A3]" : "bg-[#4F7A5B]"
              }`}
              style={{ width: `${xpPercent}%` }}
            />
          </div>

          {isDepressed && (
            <p className="mt-2.5 px-1 text-[11px] font-medium text-[#D6CFC7]">
              {data.penaltyAppliedToday && data.penaltyXpLost > 0
                ? `Lost ${data.penaltyXpLost} XP after the 10-minute wait. `
                : `XP floored at 0 after the 10-minute wait. `}
              Coins &amp; growth are frozen until both finish today&apos;s study.
            </p>
          )}
        </section>

        {/* Real-time Duo Status + Live Presence + 10-Min Countdown + 1-Tap Nudge */}
        <section className="rounded-3xl border border-[#E6DACB] bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A7065]">
              Today&apos;s Duo Status
            </p>
            {depressedRemainingMs !== null && depressedRemainingMs > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF6DF] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#9C6609] border border-[#F2DCAA]">
                <Timer className="h-3 w-3" />
                {formatMmSs(depressedRemainingMs)}
              </span>
            ) : isDepressed ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-2.5 py-0.5 text-[11px] font-bold text-[#F59E8B] border border-[#34343A]">
                {data.penaltyAppliedToday && data.penaltyXpLost > 0
                  ? `-${data.penaltyXpLost} XP`
                  : `-${OVERDUE_XP_PENALTY} XP (0 floor)`}
              </span>
            ) : null}
          </div>

          <p className="text-sm font-semibold text-[#252320]">
            {getDuoStatusLine()}
          </p>

          {!data.pair.isSoloPreview && data.partner && (
            <div>
              <PartnerPresencePill
                partnerName={data.partner.displayName}
                status={partnerStatus}
              />
            </div>
          )}

          {depressedRemainingMs !== null && depressedRemainingMs > 0 && (
            <p className="text-xs text-[#7A7065]">
              Finish together within{" "}
              <strong className="font-mono text-[#252320]">
                {formatMmSs(depressedRemainingMs)}
              </strong>{" "}
              to unlock XP &amp; coins before {data.pair.petName} gets lonely.
            </p>
          )}

          <div className="pt-1 flex flex-col gap-2.5">
            <Link
              href="/study"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4F7A5B] py-3 text-sm font-semibold text-white shadow-xs hover:bg-[#43694D]"
            >
              {data.myCompletedToday
                ? data.partnerCompletedToday
                  ? "View Blind Reveal Takeaways"
                  : "View Today's Reading & Status"
                : `Start 3-Min Study (${data.reading.reference.replace(" (WEB)", "")})`}
              <ArrowRight className="h-4 w-4" />
            </Link>

            {!data.pair.isSoloPreview &&
              data.partner &&
              !data.partnerCompletedToday && (
                <button
                  type="button"
                  onClick={handleOneTapNudge}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#E6DACB] bg-[#FDF8F2] py-2.5 text-xs font-semibold text-[#252320] hover:bg-[#F5EDE2]"
                >
                  {nudgeCopied ? (
                    <>
                      <Check className="h-4 w-4 text-[#4F7A5B]" />
                      Copied playful nudge for WhatsApp / SMS!
                    </>
                  ) : (
                    <>
                      <BellRing className="h-4 w-4 text-[#E8A838]" />
                      1-Tap Nudge {data.partner.displayName}
                    </>
                  )}
                </button>
              )}
          </div>
        </section>

        {/* Pending Partner Invite or Solo Preview Upgrade */}
        {!data.pair.isSoloPreview && !data.partner && (
          <section className="rounded-3xl border border-dashed border-[#CBBBA6] bg-[#FAF4EC] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#252320]">
                  Invite Code:{" "}
                  <span className="font-mono tracking-widest text-[#4F7A5B]">
                    {data.pair.inviteCode}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#645B51]">
                  Share this link so partner #2 can join in 1 tap.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#252320] ring-1 ring-[#DFD3C3]"
              >
                {inviteCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#4F7A5B]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Link
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        {data.pair.isSoloPreview && (
          <section className="rounded-3xl border border-[#E6DACB] bg-[#FAF4EC] p-4 flex items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-bold text-[#252320]">Testing in Solo Preview</p>
              <p className="text-[#645B51]">
                Ready to co-parent with a real partner?
              </p>
            </div>
            <button
              type="button"
              onClick={handleConvertSolo}
              disabled={convertingSolo}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#252320] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {convertingSolo ? "Opening..." : "Invite Partner"}
            </button>
          </section>
        )}

        {/* Join a Friend's Pet entry point when still solo or waiting */}
        {(data.pair.isSoloPreview || !data.partner) && (
          <section>
            {!showJoinForm ? (
              <button
                type="button"
                onClick={() => setShowJoinForm(true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#DFD3C3] bg-white py-3 text-xs font-semibold text-[#252320] shadow-2xs hover:bg-[#F5EDE2]"
              >
                <Users className="h-4 w-4 text-[#4F7A5B]" />
                Join a Friend&apos;s Pet Instead
              </button>
            ) : (
              <JoinInviteForm
                defaultDisplayName={data.displayName}
                onCancel={() => setShowJoinForm(false)}
              />
            )}
          </section>
        )}

        {/* Optional Google Link Banner for Anonymous users */}
        {data.isAnonymous && <LinkGoogleBanner />}
      </main>

      <BottomNav studyBadge={!data.myCompletedToday} />
    </>
  );
}
