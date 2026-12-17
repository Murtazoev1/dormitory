import { eq } from "drizzle-orm";
import { db } from "../db";
import * as s from "../db/schema";
import { score } from "./score";
export async function load() {
  const [settings] = await db.select().from(s.settings);
  const [quarter] = await db.select().from(s.quarters).where(eq(s.quarters.status, "open"));
  const entries = quarter ? await db.select().from(s.entries).where(eq(s.entries.quarterId, quarter.id)) : [];
  const groups = await db.select().from(s.groups).orderBy(s.groups.sort);
  const students = (await db.select().from(s.students).orderBy(s.students.lastName, s.students.firstName))
    .map((x) => ({ ...x, score: score(entries.filter((e) => e.studentId === x.id), settings!) }));
  return { settings: settings!, quarter, groups, students };
}
export const when = (d: Date) => d.toLocaleString("ru-RU", { timeZone: "Asia/Dushanbe", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
