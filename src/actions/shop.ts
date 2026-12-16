"use server";

import { revalidatePath } from "next/cache";
import { ItemCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import type { ActionResult } from "@/actions/onboarding";

export async function buyOrEquipItemAction(input: {
  pairId: string;
  itemId: string;
}): Promise<ActionResult<{ equipped: boolean; unlockedNow: boolean }>> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Please sign in again." };
  }

  const item = await prisma.shopItem.findUnique({
    where: { id: input.itemId },
  });

  if (!item) {
    return { ok: false, error: "Item not found." };
  }

  if (item.isPro) {
    return { ok: false, error: "PRO_LOCKED" };
  }

  const txResult = await prisma
    .$transaction(async (tx) => {
      const member = await tx.pairMember.findUnique({
        where: { pairId_userId: { pairId: input.pairId, userId: user.id } },
        include: { pair: true },
      });

      if (!member) {
        throw new Error("PAIR_NOT_FOUND");
      }

      const existingInventory = await tx.pairInventory.findUnique({
        where: {
          pairId_itemId: { pairId: input.pairId, itemId: item.id },
        },
      });

      let unlockedNow = false;
      if (!existingInventory) {
        if (member.pair.coins < item.costCoins) {
          throw new Error("NOT_ENOUGH_COINS");
        }

        await tx.pair.update({
          where: { id: input.pairId },
          data: { coins: { decrement: item.costCoins } },
        });

        await tx.pairInventory.create({
          data: {
            pairId: input.pairId,
            itemId: item.id,
          },
        });

        unlockedNow = true;
      }

      const isHat = item.category === ItemCategory.HAT;
      const currentlyEquipped = isHat
        ? member.pair.activeHatId === item.id
        : member.pair.activeBgId === item.id;

      const nextEquipped = unlockedNow ? true : !currentlyEquipped;

      await tx.pair.update({
        where: { id: input.pairId },
        data: isHat
          ? { activeHatId: nextEquipped ? item.id : null }
          : { activeBgId: nextEquipped ? item.id : null },
      });

      return { equipped: nextEquipped, unlockedNow };
    })
    .catch((err: Error) => {
      if (err.message === "PAIR_NOT_FOUND") {
        return { ok: false as const, error: "Pair not found." };
      }
      if (err.message === "NOT_ENOUGH_COINS") {
        return {
          ok: false as const,
          error: "Not enough coins yet. Finish today's reading together!",
        };
      }
      console.error("buyOrEquipItemAction error:", err);
      return { ok: false as const, error: "Could not update Pet Shop item." };
    });

  if ("ok" in txResult && !txResult.ok) {
    return txResult;
  }

  revalidatePath("/home");
  revalidatePath("/shop");
  return { ok: true, ...(txResult as Exclude<typeof txResult, { ok: false }>) };
}
