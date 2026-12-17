import { describe, it, expect } from "vitest";
import { score, statusOf, canCancel } from "../lib/score";
const l = { startScore: 100, dutyBelow: 75, reviewBelow: 50, allowAboveStart: false };
const e = (delta: number, cancelled = false) => ({ delta, cancelledAt: cancelled ? new Date() : null });

describe("баллы", () => {
  it("вычитает и возвращает после отмены", () => { expect(score([e(-5)], l)).toBe(95); expect(score([e(-5, true)], l)).toBe(100); });
  it("применяет границы после суммы", () => { expect(score([e(5), e(-10)], l)).toBe(95); expect(score([e(-120)], l)).toBe(0); });
  it("строгие пороги", () => { expect([75, 74, 50, 49].map((v) => statusOf(v, l))).toEqual(["ok", "duty", "duty", "review"]); });
});
describe("права отмены", () => {
  const entry = { authorId: 1, createdAt: new Date(0), cancelledAt: null };
  const m = { id: 1, role: "mentor" as const, active: true };
  it("мураби: только своё и в пределах окна", () => {
    expect(canCancel(m, entry, "open", 15, new Date(60_000))).toBe(true);
    expect(canCancel(m, entry, "open", 15, new Date(16 * 60_000))).toBe(false);
    expect(canCancel({ ...m, id: 2 }, entry, "open", 15, new Date(0))).toBe(false);
  });
  it("закрытая четверть: только администратор", () => {
    expect(canCancel({ ...m, role: "head" }, entry, "closed", 15)).toBe(false);
    expect(canCancel({ ...m, role: "admin" }, entry, "closed", 15)).toBe(true);
  });
});
