"use server";

import { refresh, revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import type { ActionResult } from "@/actions/onboarding";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function joinProWaitlistAction(input: {
  email: string;
  pairId?: string | null;
}): Promise<ActionResult<{ email: string; alreadySignedUp: boolean }>> {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return {
      ok: false,
      error: "Please enter a valid email address.",
    };
  }

  const user = await getAuthenticatedUser().catch(() => null);

  let verifiedPairId: string | null = null;
  if (user && input.pairId) {
    const member = await prisma.pairMember.findUnique({
      where: { pairId_userId: { pairId: input.pairId, userId: user.id } },
      select: { pairId: true },
    });
    verifiedPairId = member?.pairId ?? null;
  }

  try {
    const existing = await prisma.proWaitlist.findUnique({
      where: { email },
    });

    if (existing) {
      if (
        (user?.id && !existing.userId) ||
        (verifiedPairId && !existing.pairId)
      ) {
        await prisma.proWaitlist.update({
          where: { email },
          data: {
            userId: existing.userId ?? user?.id ?? null,
            pairId: existing.pairId ?? verifiedPairId,
          },
        });
      }

      revalidatePath("/shop");
      refresh();
      return { ok: true, email, alreadySignedUp: true };
    }

    await prisma.proWaitlist.create({
      data: {
        email,
        userId: user?.id ?? null,
        pairId: verifiedPairId,
      },
    });

    revalidatePath("/shop");
    refresh();
    return { ok: true, email, alreadySignedUp: false };
  } catch (err) {
    console.error("joinProWaitlistAction error:", err);
    return {
      ok: false,
      error: "Could not save your waitlist email right now. Please try again.",
    };
  }
}
