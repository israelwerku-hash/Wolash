import { prisma } from "@/lib/prisma";
import {
  computeOverdueXpPenalty,
  WAITING_TO_DEPRESSED_MS,
} from "@/lib/game-rules";

export async function applyOverduePenaltyIfNeeded(
  pairId: string,
  today: string
): Promise<{ applied: boolean; petXp: number; xpLost: number }> {
  return prisma.$transaction(async (tx) => {
    const pair = await tx.pair.findUnique({
      where: { id: pairId },
      include: {
        members: true,
        checkIns: {
          where: { studyDate: today },
        },
      },
    });

    if (!pair || pair.isSoloPreview || pair.members.length < 2) {
      return { applied: false, petXp: pair?.petXp ?? 0, xpLost: 0 };
    }

    if (pair.lastCompletedDate === today) {
      return { applied: false, petXp: pair.petXp, xpLost: 0 };
    }

    if (pair.lastPenaltyDate === today) {
      return {
        applied: false,
        petXp: pair.petXp,
        xpLost: pair.lastPenaltyXp,
      };
    }

    if (pair.checkIns.length !== 1) {
      return { applied: false, petXp: pair.petXp, xpLost: 0 };
    }

    const firstCheckIn = pair.checkIns[0];
    if (Date.now() < firstCheckIn.completedAt.getTime() + WAITING_TO_DEPRESSED_MS) {
      return { applied: false, petXp: pair.petXp, xpLost: 0 };
    }

    const { xpLost, nextXp } = computeOverdueXpPenalty(pair.petXp);

    // Conditional update prevents double-deduction across concurrent requests
    const updated = await tx.pair.updateMany({
      where: {
        id: pair.id,
        OR: [{ lastPenaltyDate: null }, { lastPenaltyDate: { not: today } }],
      },
      data: {
        petXp: nextXp,
        lastPenaltyDate: today,
        lastPenaltyXp: xpLost,
      },
    });

    return {
      applied: updated.count > 0,
      petXp: nextXp,
      xpLost,
    };
  });
}
