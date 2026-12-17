import bcrypt from "bcryptjs";
import { db, client } from "../db";
import * as s from "../db/schema";

const { ADMIN_LOGIN, ADMIN_PASSWORD } = process.env;
if (!ADMIN_LOGIN || !ADMIN_PASSWORD) throw new Error("Задайте ADMIN_LOGIN и ADMIN_PASSWORD");

await db.transaction(async (tx) => {
  if ((await tx.select().from(s.users).limit(1)).length) return console.log("База уже заполнена");
  const user = async (login: string, password: string, name: string, role: "admin" | "mentor") =>
    (await tx.insert(s.users).values({ login, name, role, passwordHash: await bcrypt.hash(password, 12) }).returning())[0]!;
  await user(ADMIN_LOGIN, ADMIN_PASSWORD, "Администратор", "admin");
  const mentor = await user("bozorov", "4321", "Бозоров", "mentor");
  await tx.insert(s.settings).values({ id: 1 });
  await tx.insert(s.quarters).values({ name: "2 четверть", startsOn: "2026-11-09", endsOn: "2026-12-30", status: "open" });
  for (const [g, n] of [7, 8, 9, 10].entries()) {
    const group = (await tx.insert(s.groups).values({ name: `${n} класс`, sort: n }).returning())[0]!;
    await tx.insert(s.mentorGroups).values({ userId: mentor.id, groupId: group.id });
  }
  console.log("Готово");
});
await client.end();
