/**
 * Consistent YYYY-MM-DD date helpers (UTC-based for deterministic V1 pairing).
 */

export function getTodayDateString(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getYesterdayDateString(now = new Date()): string {
  const yesterday = new Date(now);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  return yesterday.toISOString().slice(0, 10);
}

/**
 * Deterministic 1..7 reading day number from YYYY-MM-DD so both partners
 * always see the exact same daily WEB passage.
 */
export function getReadingDayNumber(studyDate: string): number {
  const epochDays = Math.floor(Date.parse(`${studyDate}T00:00:00Z`) / 86_400_000);
  return ((epochDays % 7) + 7) % 7 + 1;
}
