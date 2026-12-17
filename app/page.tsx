import { requireUser } from "../lib/auth";
import { load } from "../lib/data";
import { Nav } from "../lib/nav";
import List from "./list";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const u = await requireUser();
  const { settings, quarter, groups, students } = await load();
  const { e } = await searchParams;
  return <main className="max-w-5xl mx-auto p-4">
    <h1 className="text-[26px] font-bold">{settings.dormName}</h1>
    <p>{quarter?.name ?? "Четверть ещё не открыта. Обратитесь к администратору"}. {u.name}</p>
    {e && <p role="alert">{e}</p>}
    <Nav admin={u.role === "admin"} />
    <List limits={settings} groups={groups.filter((g) => !g.archived)}
      students={students.filter((s) => s.status === "active").map(({ id, lastName, firstName, room, groupId, score }) => ({ id, lastName, firstName, room, groupId, score }))} />
  </main>;
}
