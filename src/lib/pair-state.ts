import { io } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { getReadingDayNumber, getTodayDateString, getYesterdayDateString } from "@/lib/dates";
import {
  CELEBRATION_WINDOW_MS,
  computePetMood,
  WAITING_TO_DEPRESSED_MS,
  type PetMood,
} from "@/lib/game-rules";
import { applyOverduePenaltyIfNeeded } from "@/lib/overdue-penalty";
import { ensureSeedDefaults } from "@/lib/seed-defaults";

export interface PairContextData {
  userId: string;
  userEmail: string | null;
  proWaitlistEmail: string | null;
  isAnonymous: boolean;
  displayName: string;
  today: string;
  yesterday: string;
  pair: {
    id: string;
    inviteCode: string;
    petSpecies: "LAMB" | "DOVE";
    petName: string;
    petLevel: number;
    petXp: number;
    coins: number;
    currentStreak: number;
    lastCompletedDate: string | null;
    isSoloPreview: boolean;
    activeHatId: string | null;
    activeBgId: string | null;
  };
  partner: {
    userId: string;
    displayName: string;
  } | null;
  mood: PetMood;
  reading: {
    id: string;
    dayNumber: number;
    reference: string;
    title: string;
    passageText: string;
    reflectionPrompt: string;
  };
  myCompletedToday: boolean;
  myTakeawayToday: string | null;
  partnerCompletedToday: boolean;
  /** Always null until the current user also completes today's reading (Blind Reveal). */
  partnerTakeawayToday: string | null;
  /** ISO timestamp when the first partner finished today (while still waiting on the second). */
  waitingSinceIso: string | null;
  /** ISO timestamp when 10-minute waiting expires and pet enters DEPRESSED mode. */
  depressedAtIso: string | null;
  /** ISO timestamp when the 5-minute jumping celebration window ends (both finished). */
  celebrationEndsAtIso: string | null;
  /** Server render timestamp in ms for deterministic countdown hydration. */
  serverNowMs: number;
  /** Whether the 10-min overdue XP penalty has been applied for today. */
  penaltyAppliedToday: boolean;
  /** Actual XP deducted today (floored at 0). */
  penaltyXpLost: number;
  /** Dramatic Mode: partner missed yesterday while current user showed up */
  canPickForfeit: boolean;
  activeForfeit: {
    id: string;
    studyDate: string;
    promptText: string;
    issuedByUserId: string;
    owedByUserId: string;
    acknowledged: boolean;
  } | null;
  shopItems: Array<{
    id: string;
    name: string;
    category: "HAT" | "BACKGROUND";
    costCoins: number;
    isPro: boolean;
    assetKey: string;
    owned: boolean;
  }>;
  equippedHatKey: string | null;
  equippedBgKey: string | null;
}

export async function getCurrentPairContext(): Promise<PairContextData | null> {
  await io();
  const user = await getAuthenticatedUser();
  if (!user) return null;

  await ensureSeedDefaults();

  const membership = await prisma.pairMember.findFirst({
    where: { userId: user.id },
    orderBy: { joinedAt: "desc" },
    include: {
      user: true,
      pair: {
        include: {
          members: {
            include: { user: true },
            orderBy: { joinedAt: "asc" },
          },
          inventory: true,
        },
      },
    },
  });

  if (!membership) return null;

  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();
  const dayNumber = getReadingDayNumber(today);

  const [reading, recentCheckIns, yesterdayForfeit, shopItems, waitlistEntry] =
    await Promise.all([
      prisma.dailyReading.findUniqueOrThrow({ where: { dayNumber } }),
      prisma.checkIn.findMany({
        where: {
          pairId: membership.pair.id,
          studyDate: { in: [today, yesterday] },
        },
      }),
      prisma.forfeit.findUnique({
        where: {
          pairId_studyDate: {
            pairId: membership.pair.id,
            studyDate: yesterday,
          },
        },
      }),
      prisma.shopItem.findMany({
        orderBy: [{ isPro: "asc" }, { costCoins: "asc" }],
      }),
      prisma.proWaitlist.findFirst({
        where: {
          OR: [
            { userId: user.id },
            { pairId: membership.pair.id },
            ...(user.email ? [{ email: user.email.toLowerCase() }] : []),
          ],
        },
        orderBy: { createdAt: "desc" },
        select: { email: true },
      }),
    ]);

  const partnerMember =
    membership.pair.members.find((m) => m.userId !== user.id) ?? null;

  const myToday = recentCheckIns.find(
    (c) => c.userId === user.id && c.studyDate === today
  );
  const partnerToday = partnerMember
    ? recentCheckIns.find(
        (c) => c.userId === partnerMember.userId && c.studyDate === today
      )
    : undefined;

  const myYesterday = recentCheckIns.find(
    (c) => c.userId === user.id && c.studyDate === yesterday
  );
  const partnerYesterday = partnerMember
    ? recentCheckIns.find(
        (c) => c.userId === partnerMember.userId && c.studyDate === yesterday
      )
    : undefined;

  const dramaticModePending = Boolean(
    !membership.pair.isSoloPreview &&
      partnerMember &&
      myYesterday &&
      !partnerYesterday &&
      !yesterdayForfeit
  );

  const unacknowledgedForfeit = Boolean(
    yesterdayForfeit && !yesterdayForfeit.acknowledged
  );

  const nowMs = Date.now();
  const bothFinishedDuo = Boolean(
    !membership.pair.isSoloPreview &&
      partnerMember &&
      myToday &&
      partnerToday
  );
  const exactlyOneFinishedDuo = Boolean(
    !membership.pair.isSoloPreview &&
      partnerMember &&
      Boolean(myToday) !== Boolean(partnerToday)
  );

  const firstCompletedAt = exactlyOneFinishedDuo
    ? (myToday ?? partnerToday)!.completedAt
    : null;
  const waitingSinceIso = firstCompletedAt
    ? firstCompletedAt.toISOString()
    : null;
  const depressedAtMs = firstCompletedAt
    ? firstCompletedAt.getTime() + WAITING_TO_DEPRESSED_MS
    : null;
  const depressedAtIso = depressedAtMs
    ? new Date(depressedAtMs).toISOString()
    : null;
  const isDepressedToday = Boolean(depressedAtMs && nowMs >= depressedAtMs);

  let effectivePetXp = membership.pair.petXp;
  let penaltyAppliedToday = Boolean(
    !bothFinishedDuo && membership.pair.lastPenaltyDate === today
  );
  let penaltyXpLost = penaltyAppliedToday ? membership.pair.lastPenaltyXp : 0;

  if (isDepressedToday && membership.pair.lastPenaltyDate !== today) {
    const penaltyOutcome = await applyOverduePenaltyIfNeeded(
      membership.pair.id,
      today
    );
    effectivePetXp = penaltyOutcome.petXp;
    penaltyAppliedToday = true;
    penaltyXpLost = penaltyOutcome.xpLost;
  }

  let celebrationEndsAtIso: string | null = null;
  if (bothFinishedDuo && myToday && partnerToday) {
    const secondCompletedMs = Math.max(
      myToday.completedAt.getTime(),
      partnerToday.completedAt.getTime()
    );
    celebrationEndsAtIso = new Date(
      secondCompletedMs + CELEBRATION_WINDOW_MS
    ).toISOString();
  } else if (membership.pair.isSoloPreview && myToday) {
    celebrationEndsAtIso = new Date(
      myToday.completedAt.getTime() + CELEBRATION_WINDOW_MS
    ).toISOString();
  }

  const mood = computePetMood({
    isSoloPreview: membership.pair.isSoloPreview,
    myCompletedToday: Boolean(myToday),
    partnerCompletedToday: Boolean(partnerToday),
    hasPartner: Boolean(partnerMember),
    dramaticModePending,
    unacknowledgedForfeit,
    isDepressedToday,
  });

  const ownedIds = new Set(membership.pair.inventory.map((i) => i.itemId));
  const itemById = new Map(shopItems.map((i) => [i.id, i]));

  return {
    userId: user.id,
    userEmail: user.email ?? null,
    proWaitlistEmail: waitlistEntry?.email ?? null,
    isAnonymous: Boolean(user.is_anonymous),
    displayName: membership.user.displayName,
    today,
    yesterday,
    pair: {
      id: membership.pair.id,
      inviteCode: membership.pair.inviteCode,
      petSpecies: membership.pair.petSpecies,
      petName: membership.pair.petName,
      petLevel: membership.pair.petLevel,
      petXp: effectivePetXp,
      coins: membership.pair.coins,
      currentStreak: membership.pair.currentStreak,
      lastCompletedDate: membership.pair.lastCompletedDate,
      isSoloPreview: membership.pair.isSoloPreview,
      activeHatId: membership.pair.activeHatId,
      activeBgId: membership.pair.activeBgId,
    },
    partner: partnerMember
      ? {
          userId: partnerMember.userId,
          displayName: partnerMember.user.displayName,
        }
      : null,
    mood,
    reading: {
      id: reading.id,
      dayNumber: reading.dayNumber,
      reference: reading.reference,
      title: reading.title,
      passageText: reading.passageText,
      reflectionPrompt: reading.reflectionPrompt,
    },
    myCompletedToday: Boolean(myToday),
    myTakeawayToday: myToday?.takeaway ?? null,
    partnerCompletedToday: Boolean(partnerToday),
    // Blind Reveal: only expose partner's takeaway once current user has completed today
    partnerTakeawayToday: myToday && partnerToday ? partnerToday.takeaway : null,
    waitingSinceIso,
    depressedAtIso,
    celebrationEndsAtIso,
    serverNowMs: nowMs,
    penaltyAppliedToday,
    penaltyXpLost,
    canPickForfeit: dramaticModePending,
    activeForfeit: yesterdayForfeit
      ? {
          id: yesterdayForfeit.id,
          studyDate: yesterdayForfeit.studyDate,
          promptText: yesterdayForfeit.promptText,
          issuedByUserId: yesterdayForfeit.issuedByUserId,
          owedByUserId: yesterdayForfeit.owedByUserId,
          acknowledged: yesterdayForfeit.acknowledged,
        }
      : null,
    shopItems: shopItems.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      costCoins: item.costCoins,
      isPro: item.isPro,
      assetKey: item.assetKey,
      owned: ownedIds.has(item.id),
    })),
    equippedHatKey: membership.pair.activeHatId
      ? itemById.get(membership.pair.activeHatId)?.assetKey ?? null
      : null,
    equippedBgKey: membership.pair.activeBgId
      ? itemById.get(membership.pair.activeBgId)?.assetKey ?? null
      : null,
  };
}
