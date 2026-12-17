"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "../db";
import * as s from "../db/schema";
import { startSession, endSession, requireUser } from "../lib/auth";
import { load } from "../lib/data";
import { canCancel, score } from "../lib/score";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(str(f, k));
const go = (path: string, error?: string): never => redirect(error ? `${path}?e=${encodeURIComponent(error)}` : path);
const log = (userId: number, action: string, details: object) => db.insert(s.auditLog).values({ userId, action, details });

export async function login(f: FormData) {
  const [u] = await db.select().from(s.users).where(eq(s.users.login, str(f, "login").toLowerCase()));
  const bad = "Неверный логин или пароль. После пяти ошибок вход закрыт на 10 минут";
  if (!u || !u.active || (u.lockedUntil && u.lockedUntil > new Date())) go("/login", bad);
  const ok = await bcrypt.compare(str(f, "password"), u!.passwordHash);
  const n = ok ? 0 : u!.failedLogins + 1;
  await db.update(s.users).set({ failedLogins: n % 5, lockedUntil: n >= 5 ? new Date(Date.now() + 6e5) : null }).where(eq(s.users.id, u!.id));
  if (!ok) go("/login", bad);
  await startSession(u!.id);
  go("/");
}
export async function logout() { await endSession(); go("/login"); }
export async function changePassword(f: FormData) {
  const u = await requireUser(undefined, true);
  const p = str(f, "password");
  if (p.length < 8 || p !== str(f, "repeat") || (await bcrypt.compare(p, u.passwordHash))) go("/password", "Нужен новый пароль от 8 символов, одинаковый в обоих полях");
  await db.update(s.users).set({ passwordHash: await bcrypt.hash(p, 12), mustChangePassword: false }).where(eq(s.users.id, u.id));
  go("/");
}

export async function addEntry(f: FormData) {
  const u = await requireUser();
  const { quarter, settings, students } = await load();
  const st = students.find((x) => x.id === num(f, "student"));
  if (!st || st.status !== "active") go("/", "Ученик недоступен");
  const path = `/s/${st!.id}`;
  if (!quarter) go(path, "Четверть ещё не открыта. Обратитесь к администратору");
  const [rule] = await db.select().from(s.rules).where(and(eq(s.rules.id, num(f, "rule")), eq(s.rules.active, true)));
  const comment = str(f, "comment");
  if (!rule) go(path, "Эта причина недоступна. Выберите другую из списка");
  const delta = rule!.value;
  if ( !f.get("force")) {
    const same = await db.select().from(s.entries).where(and(eq(s.entries.studentId, st!.id), eq(s.entries.ruleId, rule!.id),
      isNull(s.entries.cancelledAt), gt(s.entries.createdAt, new Date(Date.now() - 6e5))));
    if (same.some((e) => e.requestKey !== str(f, "key"))) redirect(`${path}?dup=${rule!.id}`);
  }
  const [saved] = await db.insert(s.entries).values({ studentId: st!.id, quarterId: quarter!.id, groupId: st!.groupId, ruleId: rule!.id,
    ruleName: rule!.nameRu, delta, comment, authorId: u.id, requestKey: str(f, "key") }).onConflictDoNothing().returning();
  const all = await db.select().from(s.entries).where(and(eq(s.entries.studentId, st!.id), eq(s.entries.quarterId, quarter!.id)));
  if (score(all, settings) < settings.reviewBelow)
    await db.insert(s.reviews).values({ studentId: st!.id, quarterId: quarter!.id }).onConflictDoNothing();
  redirect(saved ? `${path}?ok=${saved.id}` : path);
}
export async function cancelEntry(f: FormData) {
  const u = await requireUser();
  const [e] = await db.select().from(s.entries).where(eq(s.entries.id, num(f, "entry")));
  if (!e) go("/");
  const path = `/s/${e!.studentId}`;
  const [q] = await db.select().from(s.quarters).where(eq(s.quarters.id, e!.quarterId));
  const { settings } = await load();
  if (!canCancel(u, e!, q!.status, settings.cancelMinutes)) go(path, "Эту запись может отменить только главный мураби");
  const fresh = e!.authorId === u.id && Date.now() - e!.createdAt.getTime() <= settings.cancelMinutes * 6e4;
  const reason = str(f, "reason");
  if (!fresh && reason.length < 3) go(path, "Напишите причину отмены");
  await db.update(s.entries).set({ cancelledAt: new Date(), cancelledBy: u.id, cancelReason: reason || "Ошибка ввода" }).where(eq(s.entries.id, e!.id));
  await log(u.id, "отмена записи", { entry: e!.id });
  go(path);
}

export async function saveStudent(f: FormData) {
  const u = await requireUser(["admin"]);
  const id = num(f, "id");
  const v = { lastName: str(f, "lastName"), firstName: str(f, "firstName"), groupId: num(f, "group"), room: str(f, "room"),
    status: (str(f, "status") || "active") as "active" | "left" | "excluded" };
  if (!v.lastName || !v.firstName || !v.groupId) go("/admin", "Нужны фамилия, имя и класс");
  if (id) await db.update(s.students).set(v).where(eq(s.students.id, id));
  else await db.insert(s.students).values(v);
  await log(u.id, "ученик", { id, ...v });
  go(id ? `/s/${id}` : "/admin", id ? undefined : "Ученик добавлен");
}
export async function removeStudent(f: FormData) {
  const u = await requireUser(["admin"]);
  const id = num(f, "id");
  const [st] = await db.select().from(s.students).where(eq(s.students.id, id));
  const [used] = await db.select().from(s.entries).where(eq(s.entries.studentId, id)).limit(1);
  if (!st || used || str(f, "confirm") !== st.lastName) go(`/s/${id}`, "Удалить можно только ученика без записей, введя его фамилию");
  await db.delete(s.students).where(eq(s.students.id, id));
  await log(u.id, "удаление ученика", { id });
  go("/");
}
export async function saveSettings(f: FormData) {
  const u = await requireUser(["admin"]);
  const v = { startScore: num(f, "start"), dutyBelow: num(f, "duty"), reviewBelow: num(f, "review"), cancelMinutes: num(f, "minutes") };
  if (!Object.values(v).every(Number.isInteger) || v.reviewBelow < 1 || v.reviewBelow >= v.dutyBelow || v.dutyBelow >= v.startScore || v.cancelMinutes < 0)
    go("/admin", "Нужно: рассмотрение < дежурство < старт");
  await db.update(s.settings).set(v);
  const { quarter, students } = await load();
  const low = students.filter((x) => x.status === "active" && x.score < v.reviewBelow);
  if (quarter && low.length) await db.insert(s.reviews).values(low.map((x) => ({ studentId: x.id, quarterId: quarter.id }))).onConflictDoNothing();
  await log(u.id, "настройки", v);
  go("/admin", "Пороги сохранены");
}
export async function saveUser(f: FormData) {
  const u = await requireUser(["admin"]);
  const id = num(f, "id"), op = str(f, "op"), password = str(f, "password");
  const role = str(f, "role") as "admin" | "head" | "mentor";
  if (id === u.id) go("/admin", "Свой аккаунт здесь менять нельзя");
  if (op === "new" || op === "reset") if (password.length < 4) go("/admin", "Временный пароль: минимум 4 символа");
  if (op === "new") {
    const login = str(f, "login").toLowerCase(), name = str(f, "name");
    if (!login || !name) go("/admin", "Нужны имя и логин");
    const made = await db.insert(s.users).values({ login, name, role, passwordHash: await bcrypt.hash(password, 12) }).onConflictDoNothing().returning();
    if (!made.length) go("/admin", "Такой логин уже есть");
  } else {
    const v = op === "reset" ? { passwordHash: await bcrypt.hash(password, 12), mustChangePassword: true, failedLogins: 0, lockedUntil: null }
      : op === "toggle" ? { active: !f.get("active") } : { role };
    await db.update(s.users).set(v).where(eq(s.users.id, id));
    if (op !== "role") await db.delete(s.sessions).where(eq(s.sessions.userId, id));
  }
  await log(u.id, "аккаунт", { id, op, role });
  go("/admin", "Сохранено");
}
export async function saveRule(f: FormData) {
  const u = await requireUser(["admin"]);
  const id = num(f, "id"), name = str(f, "name"), value = Math.abs(num(f, "value")) * (str(f, "sign") === "plus" ? 1 : -1);
  if (!name || !Number.isInteger(value) || !value) go("/admin", "Нужны название и число, не равное нулю");
  const v = { nameRu: name, nameTg: str(f, "nameTg"), value, category: str(f, "category") || "Другие", active: !!f.get("active") };
  if (id) await db.update(s.rules).set(v).where(eq(s.rules.id, id));
  else await db.insert(s.rules).values({ ...v, sort: 999 });
  await log(u.id, "правило", { id, ...v });
  go("/admin", "Правило сохранено");
}
export async function removeRule(f: FormData) {
  const u = await requireUser(["admin"]);
  const id = num(f, "id");
  if (!f.get("yes")) go("/admin", "Поставьте галочку для подтверждения");
  await db.transaction(async (tx) => {
    await tx.update(s.entries).set({ ruleId: null }).where(eq(s.entries.ruleId, id));
    await tx.delete(s.rules).where(eq(s.rules.id, id));
  });
  await log(u.id, "удаление причины", { id });
  go("/admin", "Причина удалена");
}
export async function saveQuarter(f: FormData) {
  const u = await requireUser(["admin"]);
  const id = num(f, "id"), op = str(f, "op");
  if (op === "new") {
    const v = { name: str(f, "name"), startsOn: str(f, "from"), endsOn: str(f, "to") };
    if (!v.name || !v.startsOn || v.endsOn <= v.startsOn) go("/admin", "Нужны название и правильные даты");
    await db.insert(s.quarters).values(v);
  } else {
    if (!f.get("yes")) go("/admin", "Поставьте галочку для подтверждения");
    const { quarter } = await load();
    if (op === "open" && quarter) go("/admin", "Сначала закройте открытую четверть");
    await db.update(s.quarters).set({ status: op === "open" ? "open" : "closed" }).where(eq(s.quarters.id, id));
  }
  await log(u.id, "четверть", { id, op });
  go("/admin", "Сохранено");
}
export async function addGroup(f: FormData) {
  const u = await requireUser(["admin"]);
  const name = str(f, "name");
  if (name) await db.insert(s.groups).values({ name, sort: 99 });
  await log(u.id, "класс", { name });
  go("/admin", "Сохранено");
}
