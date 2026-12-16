"use server";

import { refresh, revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { getTodayDateString, getYesterdayDateString } from "@/lib/dates";
import { PRESET_FORFEITS } from "@/lib/game-rules";
import { applyOverduePenaltyIfNeeded } from "@/lib/overdue-penalty";
import type { ActionResult } from "@/actions/onboarding";

export async function applyOverduePenaltyAction(
  pairId: string
): Promise<ActionResult<{ applied: boolean; petXp: number; xpLost: number }>> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Please sign in again." };
  }

  const member = await prisma.pairMember.findUnique({
    where: { pairId_userId: { pairId, userId: user.id } },
  });
  if (!member) {
    return { ok: false, error: "Pair not found." };
  }

  const today = getTodayDateString();
  const outcome = await applyOverduePenaltyIfNeeded(pairId, today);

  if (outcome.applied) {
    revalidatePath("/home");
    revalidatePath("/study");
    revalidatePath("/shop");
    refresh();
  }

  return { ok: true, ...outcome };
}

export async function issueForfeitAction(input: {
  pairId: string;
  promptText: string;
}): Promise<ActionResult<{ forfeitId: string }>> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Please sign in again." };
  }

  if (!PRESET_FORFEITS.includes(input.promptText as (typeof PRESET_FORFEITS)[number])) {
    return { ok: false, error: "Please choose one of the preset playful forfeits." };
  }

  const yesterday = getYesterdayDateString();

  const pair = await prisma.pair.findUnique({
    where: { id: input.pairId },
    include: { members: true },
  });

  if (!pair || pair.isSoloPreview) {
    return { ok: false, error: "Pair not found." };
  }

  const me = pair.members.find((m) => m.userId === user.id);
  const partner = pair.members.find((m) => m.userId !== user.id);
  if (!me || !partner) {
    return { ok: false, error: "Both partners must be paired first." };
  }

  const [myYesterday, partnerYesterday] = await Promise.all([
    prisma.checkIn.findUnique({
      where: {
        pairId_userId_studyDate: {
          pairId: pair.id,
          userId: user.id,
          studyDate: yesterday,
        },
      },
    }),
    prisma.checkIn.findUnique({
      where: {
        pairId_userId_studyDate: {
          pairId: pair.id,
          userId: partner.userId,
          studyDate: yesterday,
        },
      },
    }),
  ]);

  if (!myYesterday || partnerYesterday) {
    return {
      ok: false,
      error: "Dramatic Mode only triggers when you showed up yesterday and your partner missed.",
    };
  }

  const forfeit = await prisma.forfeit.upsert({
    where: {
      pairId_studyDate: {
        pairId: pair.id,
        studyDate: yesterday,
      },
    },
    update: {},
    create: {
      pairId: pair.id,
      studyDate: yesterday,
      issuedByUserId: user.id,
      owedByUserId: partner.userId,
      promptText: input.promptText,
    },
  });

  revalidatePath("/home");
  revalidatePath("/shop");
  return { ok: true, forfeitId: forfeit.id };
}

export async function acknowledgeForfeitAction(
  forfeitId: string
): Promise<ActionResult> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Please sign in again." };
  }

  const forfeit = await prisma.forfeit.findUnique({
    where: { id: forfeitId },
  });

  if (!forfeit || forfeit.owedByUserId !== user.id) {
    return { ok: false, error: "Only the partner who missed can accept this forfeit." };
  }

  await prisma.forfeit.update({
    where: { id: forfeitId },
    data: { acknowledged: true },
  });

  revalidatePath("/home");
  revalidatePath("/shop");
  return { ok: true };
}
