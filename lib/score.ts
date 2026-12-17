export type Limits = { startScore: number; dutyBelow: number; reviewBelow: number; allowAboveStart: boolean };
export type Change = { delta: number; cancelledAt: Date | null };
export type Status = "ok" | "duty" | "review";
export type Actor = { id: number; role: "admin" | "head" | "mentor"; active: boolean };

/** Сначала сумма всех записей, потом границы. */
export function score(entries: Change[], l: Limits): number {
  const raw = entries.reduce((s, e) => (e.cancelledAt ? s : s + e.delta), l.startScore);
  return Math.max(0, l.allowAboveStart ? raw : Math.min(raw, l.startScore));
}
export const statusOf = (v: number, l: Limits): Status =>
  v < l.reviewBelow ? "review" : v < l.dutyBelow ? "duty" : "ok";

export function canCancel(a: Actor, e: { authorId: number; createdAt: Date; cancelledAt: Date | null },
  quarter: "planned" | "open" | "closed", minutes: number, now = new Date()): boolean {
  if (!a.active || e.cancelledAt) return false;
  if (quarter !== "open") return a.role === "admin";
  if (a.role !== "mentor") return true;
  return e.authorId === a.id && now.getTime() - e.createdAt.getTime() <= minutes * 60_000;
}
