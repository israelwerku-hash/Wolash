"use server";

import { refresh, revalidatePath } from "next/cache";
import { PetSpecies } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { extractInviteCode, generateInviteCode } from "@/lib/game-rules";

export type ActionResult<T = Record<string, unknown>> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export interface InvitePreviewData {
  pairId: string;
  inviteCode: string;
  petSpecies: "LAMB" | "DOVE";
  petName: string;
  creatorName: string;
  isFull: boolean;
  isSoloPreview: boolean;
  alreadyJoined: boolean;
}

export async function getInvitePreview(
  inviteCode: string,
  currentUserId?: string | null
): Promise<InvitePreviewData | null> {
  const cleanCode = extractInviteCode(inviteCode);
  if (!/^[A-Z0-9]{6}$/.test(cleanCode)) {
    return null;
  }

  const pair = await prisma.pair.findUnique({
    where: { inviteCode: cleanCode },
    include: {
      members: {
        include: { user: { select: { displayName: true } } },
        orderBy: { joinedAt: "asc" },
      },
    },
  });

  if (!pair) return null;

  const creator =
    pair.members.find((m) => m.role === "CREATOR") ?? pair.members[0];

  return {
    pairId: pair.id,
    inviteCode: pair.inviteCode,
    petSpecies: pair.petSpecies,
    petName: pair.petName,
    creatorName: creator?.user.displayName ?? "Your partner",
    isFull: pair.members.length >= 2,
    isSoloPreview: pair.isSoloPreview,
    alreadyJoined: Boolean(
      currentUserId && pair.members.some((m) => m.userId === currentUserId)
    ),
  };
}

export async function lookupInviteAction(rawInput: string): Promise<
  | { ok: true; preview: InvitePreviewData }
  | {
      ok: false;
      error: string;
      alreadyJoined?: boolean;
      preview?: InvitePreviewData;
    }
> {
  const cleanCode = extractInviteCode(rawInput);
  if (!/^[A-Z0-9]{6}$/.test(cleanCode)) {
    return {
      ok: false,
      error: "Enter a 6-character invite code or paste your friend's invite link.",
    };
  }

  const user = await getAuthenticatedUser().catch(() => null);
  const preview = await getInvitePreview(cleanCode, user?.id ?? null);

  if (!preview) {
    return {
      ok: false,
      error: `No pet found for code "${cleanCode}". Check the code or link and try again.`,
    };
  }

  if (preview.alreadyJoined) {
    return {
      ok: false,
      alreadyJoined: true,
      preview,
      error: `You've already joined ${preview.petName}!`,
    };
  }

  if (preview.isSoloPreview) {
    return {
      ok: false,
      error:
        "This pet is still in Solo Preview mode. Ask your friend to tap Invite Partner first.",
    };
  }

  if (preview.isFull) {
    return {
      ok: false,
      error: "This duo is already full (2/2 members).",
    };
  }

  return { ok: true, preview };
}

export async function createPairAction(input: {
  displayName: string;
  petName: string;
  petSpecies: "LAMB" | "DOVE";
  isSoloPreview?: boolean;
}): Promise<ActionResult<{ pairId: string; inviteCode: string }>> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Could not verify your session. Please try again." };
  }

  const displayName = input.displayName.trim();
  const petName = input.petName.trim();
  if (displayName.length < 1 || displayName.length > 30) {
    return { ok: false, error: "Enter a display name (1–30 characters)." };
  }
  if (petName.length < 1 || petName.length > 24) {
    return { ok: false, error: "Give your pet a name (1–24 characters)." };
  }

  const species =
    input.petSpecies === "DOVE" ? PetSpecies.DOVE : PetSpecies.LAMB;
  const isSoloPreview = Boolean(input.isSoloPreview);

  for (let attempt = 0; attempt < 5; attempt++) {
    const inviteCode = generateInviteCode();
    try {
      const pair = await prisma.$transaction(async (tx) => {
        await tx.profile.upsert({
          where: { id: user.id },
          update: {
            displayName,
            isAnonymous: Boolean(user.is_anonymous),
          },
          create: {
            id: user.id,
            displayName,
            isAnonymous: Boolean(user.is_anonymous),
          },
        });

        // Clean up any prior solo-preview membership so the user gets a fresh pair
        const existingMemberships = await tx.pairMember.findMany({
          where: { userId: user.id },
          include: { pair: true },
        });
        for (const m of existingMemberships) {
          if (m.pair.isSoloPreview) {
            await tx.pair.delete({ where: { id: m.pairId } });
          }
        }

        const createdPair = await tx.pair.create({
          data: {
            inviteCode,
            petSpecies: species,
            petName,
            isSoloPreview,
            members: {
              create: {
                userId: user.id,
                role: "CREATOR",
              },
            },
          },
        });

        return createdPair;
      });

      revalidatePath("/");
      revalidatePath("/home");
      return { ok: true, pairId: pair.id, inviteCode: pair.inviteCode };
    } catch (err) {
      if (attempt === 4) {
        console.error("createPairAction error:", err);
        return { ok: false, error: "Could not create your pet pair. Please try again." };
      }
    }
  }

  return { ok: false, error: "Could not generate an invite code. Please try again." };
}

export async function joinPairByInviteAction(input: {
  inviteCode: string;
  displayName: string;
}): Promise<
  ActionResult<{
    pairId: string;
    petName: string;
    petSpecies: "LAMB" | "DOVE";
    alreadyMember: boolean;
  }>
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Could not verify your session. Please try again." };
  }

  const cleanCode = extractInviteCode(input.inviteCode);
  const displayName = input.displayName.trim();

  if (!/^[A-Z0-9]{6}$/.test(cleanCode)) {
    return {
      ok: false,
      error: "Enter a valid 6-character invite code or paste an invite link.",
    };
  }
  if (displayName.length < 1 || displayName.length > 30) {
    return { ok: false, error: "Enter your display name (1–30 characters)." };
  }

  const txOutcome = await prisma
    .$transaction(async (tx) => {
      const pair = await tx.pair.findUnique({
        where: { inviteCode: cleanCode },
        include: { members: true },
      });

      if (!pair) {
        return {
          ok: false as const,
          error: `No pet found for code "${cleanCode}". Check the code or link and try again.`,
        };
      }

      const existing = pair.members.find((m) => m.userId === user.id);
      if (existing) {
        await tx.profile.update({
          where: { id: user.id },
          data: { displayName },
        });
        return {
          ok: true as const,
          pairId: pair.id,
          petName: pair.petName,
          petSpecies: pair.petSpecies,
          alreadyMember: true,
        };
      }

      if (pair.isSoloPreview) {
        return {
          ok: false as const,
          error:
            "This pet is still in Solo Preview mode. Ask your friend to tap Invite Partner first.",
        };
      }

      if (pair.members.length >= 2) {
        return {
          ok: false as const,
          error: "This duo is already full (2/2 members).",
        };
      }

      await tx.profile.upsert({
        where: { id: user.id },
        update: {
          displayName,
          isAnonymous: Boolean(user.is_anonymous),
        },
        create: {
          id: user.id,
          displayName,
          isAnonymous: Boolean(user.is_anonymous),
        },
      });

      // Clean up any solo-preview pair created before joining a friend's pet
      const priorMemberships = await tx.pairMember.findMany({
        where: { userId: user.id },
        include: { pair: true },
      });
      for (const m of priorMemberships) {
        if (m.pair.isSoloPreview) {
          await tx.pair.delete({ where: { id: m.pairId } });
        }
      }

      await tx.pairMember.create({
        data: {
          pairId: pair.id,
          userId: user.id,
          role: "PARTNER",
        },
      });

      return {
        ok: true as const,
        pairId: pair.id,
        petName: pair.petName,
        petSpecies: pair.petSpecies,
        alreadyMember: false,
      };
    })
    .catch((err) => {
      console.error("joinPairByInviteAction error:", err);
      return {
        ok: false as const,
        error: "Could not join this duo right now. Please try again.",
      };
    });

  if (!txOutcome.ok) {
    return txOutcome;
  }

  revalidatePath("/");
  revalidatePath("/home");
  revalidatePath("/study");
  revalidatePath("/shop");
  refresh();
  return txOutcome;
}

export async function convertSoloToPartnerAction(
  pairId: string
): Promise<ActionResult<{ inviteCode: string }>> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Not signed in." };
  }

  const member = await prisma.pairMember.findUnique({
    where: { pairId_userId: { pairId, userId: user.id } },
    include: { pair: true },
  });

  if (!member) {
    return { ok: false, error: "Pair not found." };
  }

  const updated = await prisma.pair.update({
    where: { id: pairId },
    data: { isSoloPreview: false },
  });

  revalidatePath("/home");
  return { ok: true, inviteCode: updated.inviteCode };
}
