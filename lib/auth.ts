import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { sessions, users } from "../db/schema";
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const later = () => new Date(Date.now() + 14 * 864e5);
export async function startSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  await db.insert(sessions).values({ tokenHash: hash(token), userId, expiresAt: later() });
  (await cookies()).set("sid", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 90 * 86400 });
}
export async function endSession() {
  const jar = await cookies();
  await db.delete(sessions).where(eq(sessions.tokenHash, hash(jar.get("sid")?.value ?? "")));
  jar.delete("sid");
}
export async function requireUser(roles?: ("admin" | "head" | "mentor")[], temporary = false) {
  const key = hash((await cookies()).get("sid")?.value ?? "");
  const [row] = await db.select().from(sessions).innerJoin(users, eq(users.id, sessions.userId)).where(eq(sessions.tokenHash, key));
  if (!row || !row.users.active || row.sessions.expiresAt < new Date()) redirect("/login");
  await db.update(sessions).set({ expiresAt: later() }).where(eq(sessions.tokenHash, key));
  if (row.users.mustChangePassword && !temporary) redirect("/password");
  if (roles && !roles.includes(row.users.role)) redirect(`/?e=${encodeURIComponent("Нет прав на это действие")}`);
  return row.users;
}
