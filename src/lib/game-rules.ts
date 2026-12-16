export type PetMood = "HAPPY" | "PAIRED" | "WAITING" | "DRAMATIC" | "DEPRESSED";

export const XP_PER_LEVEL = 100;
export const SOLO_PREVIEW_XP = 50;
export const SOLO_PREVIEW_COINS = 25;
export const DUO_COMPLETION_XP = 75;
export const DUO_COMPLETION_COINS = 50;

export const WAITING_TO_DEPRESSED_MS = 10 * 60 * 1000; // 10 minutes
export const CELEBRATION_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
export const OVERDUE_XP_PENALTY = 15;

export function computeOverdueXpPenalty(currentXp: number): {
  xpLost: number;
  nextXp: number;
} {
  const xpLost = Math.min(Math.max(0, currentXp), OVERDUE_XP_PENALTY);
  const nextXp = Math.max(0, currentXp - OVERDUE_XP_PENALTY);
  return { xpLost, nextXp };
}

export const PRESET_FORFEITS = [
  "You owe me coffee",
  "Send a 15-sec voice note on today's verse",
  "Pick tomorrow's reading",
] as const;

export type PresetForfeit = (typeof PRESET_FORFEITS)[number];

export interface MoodInput {
  isSoloPreview: boolean;
  myCompletedToday: boolean;
  partnerCompletedToday: boolean;
  hasPartner: boolean;
  unacknowledgedForfeit: boolean;
  dramaticModePending: boolean;
  isDepressedToday: boolean;
}

export function computePetMood(input: MoodInput): PetMood {
  if (input.dramaticModePending || input.unacknowledgedForfeit) {
    return "DRAMATIC";
  }
  if (input.isSoloPreview) {
    return input.myCompletedToday ? "HAPPY" : "WAITING";
  }
  if (!input.hasPartner) {
    return "WAITING";
  }
  if (input.myCompletedToday && input.partnerCompletedToday) {
    return "HAPPY";
  }
  if (input.isDepressedToday) {
    return "DEPRESSED";
  }
  return "PAIRED";
}

export function computeNewLevelState(
  currentLevel: number,
  currentXp: number,
  addedXp: number
): { petLevel: number; petXp: number; leveledUp: boolean } {
  const combinedXp = currentXp + addedXp;
  const levelsGained = Math.floor(combinedXp / XP_PER_LEVEL);
  return {
    petLevel: currentLevel + levelsGained,
    petXp: combinedXp % XP_PER_LEVEL,
    leveledUp: levelsGained > 0,
  };
}

export function generateInviteCode(): string {
  // Unambiguous uppercase alphanumeric characters (omits 0/O, 1/I/L)
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export function extractInviteCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const queryMatch = trimmed.match(/(?:^|[?&])invite=([a-zA-Z0-9]+)/i);
  if (queryMatch?.[1]) {
    return queryMatch[1].toUpperCase().slice(0, 6);
  }

  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const parsed = new URL(trimmed);
      const param = parsed.searchParams.get("invite");
      if (param) {
        return param.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6);
      }
    }
  } catch {
    // Fall through to plain alphanumeric code normalization
  }

  return trimmed.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6);
}

export function buildNudgeMessage(petName: string, partnerName: string | null, appUrl: string): string {
  const greeting = partnerName ? `Hey ${partnerName}!` : "Hey!";
  return `${greeting} ${petName} is waiting for our 3-minute Bible study today. Hop in so our pet levels up: ${appUrl}/study`;
}
