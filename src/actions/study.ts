"use server";

import { refresh, revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { getTodayDateString, getYesterdayDateString } from "@/lib/dates";
import {
  computeNewLevelState,
  DUO_COMPLETION_COINS,
  DUO_COMPLETION_XP,
  SOLO_PREVIEW_COINS,
  SOLO_PREVIEW_XP,
} from "@/lib/game-rules";
import type { ActionResult } from "@/actions/onboarding";

export async function submitCheckInAction(input: {
  pairId: string;
  readingId: string;
  takeaway: string;
}): Promise<
  ActionResult<{
    bothCompletedNow: boolean;
    leveledUp: boolean;
    newLevel: number;
    newXp: number;
    xpEarned: number;
    coinsEarned: number;
    newStreak: number;
  }>
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Please sign in again." };
  }

  const takeaway = input.takeaway.trim();
  if (takeaway.length < 3 || takeaway.length > 280) {
    return {
      ok: false,
      error: "Write a 1-sentence takeaway (3–280 characters).",
    };
  }

  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();

  const result = await prisma
    .$transaction(async (tx) => {
      const member = await tx.pairMember.findUnique({
        where: { pairId_userId: { pairId: input.pairId, userId: user.id } },
        include: {
          pair: { include: { members: true } },
        },
      });

      if (!member) {
        throw new Error("PAIR_NOT_FOUND");
      }

      const existing = await tx.checkIn.findUnique({
        where: {
          pairId_userId_studyDate: {
            pairId: input.pairId,
            userId: user.id,
            studyDate: today,
          },
        },
      });

      if (existing) {
        throw new Error("ALREADY_COMPLETED");
      }

      await tx.checkIn.create({
        data: {
          pairId: input.pairId,
          userId: user.id,
          readingId: input.readingId,
          studyDate: today,
          takeaway,
        },
      });

      const partnerMember = member.pair.members.find(
        (m) => m.userId !== user.id
      );
      const partnerCompletedToday = partnerMember
        ? Boolean(
            await tx.checkIn.findUnique({
              where: {
                pairId_userId_studyDate: {
                  pairId: input.pairId,
                  userId: partnerMember.userId,
                  studyDate: today,
                },
              },
            })
          )
        : false;

      const isSolo = member.pair.isSoloPreview;
      const bothCompletedNow = isSolo || partnerCompletedToday;

      // In duo mode, freeze XP, level, and coin rewards until BOTH partners complete today's reading
      const xpEarned = isSolo
        ? SOLO_PREVIEW_XP
        : bothCompletedNow
        ? DUO_COMPLETION_XP
        : 0;
      const coinsEarned = isSolo
        ? SOLO_PREVIEW_COINS
        : bothCompletedNow
        ? DUO_COMPLETION_COINS
        : 0;

      const { petLevel, petXp, leveledUp } = computeNewLevelState(
        member.pair.petLevel,
        member.pair.petXp,
        xpEarned
      );

      let newStreak = member.pair.currentStreak;
      let lastCompletedDate = member.pair.lastCompletedDate;

      if (bothCompletedNow) {
        if (member.pair.lastCompletedDate === yesterday) {
          newStreak = member.pair.currentStreak + 1;
        } else if (member.pair.lastCompletedDate !== today) {
          newStreak = 1;
        }
        lastCompletedDate = today;
      }

      if (xpEarned > 0 || coinsEarned > 0 || bothCompletedNow) {
        await tx.pair.update({
          where: { id: input.pairId },
          data: {
            petLevel,
            petXp,
            coins: { increment: coinsEarned },
            currentStreak: newStreak,
            lastCompletedDate,
            ...(bothCompletedNow
              ? { lastPenaltyDate: null, lastPenaltyXp: 0 }
              : {}),
          },
        });
      }

      return {
        bothCompletedNow,
        leveledUp,
        newLevel: petLevel,
        newXp: petXp,
        xpEarned,
        coinsEarned,
        newStreak,
      };
    })
    .catch((err: Error) => {
      if (err.message === "PAIR_NOT_FOUND") {
        return {
          ok: false as const,
          error: "You are not a member of this pair.",
        };
      }
      if (err.message === "ALREADY_COMPLETED") {
        return {
          ok: false as const,
          error: "You already completed today's check-in.",
        };
      }
      console.error("submitCheckInAction error:", err);
      return { ok: false as const, error: "Could not save your takeaway." };
    });

  if ("ok" in result && !result.ok) {
    return result;
  }

  revalidatePath("/home");
  revalidatePath("/study");
  revalidatePath("/shop");
  refresh();

  return { ok: true, ...(result as Exclude<typeof result, { ok: false }>) };
}
