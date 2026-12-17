import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "../../../db";
import * as t from "../../../db/schema";
import { requireUser } from "../../../lib/auth";
import { load, when } from "../../../lib/data";
import { canCancel } from "../../../lib/score";
import { Nav } from "../../../lib/nav";
import { Score, Ruler } from "../../../lib/ui";
import { addEntry, cancelEntry, saveStudent, removeStudent } from "../../actions";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string; ok?: string; dup?: string }> }) {
  const u = await requireUser();
  const { settings, quarter, groups, students } = await load();
  const id = Number((await params).id);
  const st = students.find((x) => x.id === id) ?? notFound();
  const q = await searchParams;
  const rules = await db.select().from(t.rules).where(eq(t.rules.active, true)).orderBy(t.rules.sort);
  const people = await db.select().from(t.users);
  const who = (id: number | null) => people.find((p) => p.id === id)?.name;
  const history = (await db.select().from(t.entries).where(eq(t.entries.studentId, st.id)).orderBy(desc(t.entries.createdAt)))
    .filter((x) => x.quarterId === quarter?.id);
  const saved = history.find((x) => x.id === Number(q.ok) && !x.cancelledAt);
  const dup = rules.find((r) => r.id === Number(q.dup));
  const last = dup && history.find((x) => x.ruleId === dup.id && !x.cancelledAt);
  const hidden = <><input type="hidden" name="student" value={st.id} /><input type="hidden" name="key" value={randomUUID()} /></>;
  return <main className="max-w-5xl mx-auto p-4">
    <Nav admin={u.role === "admin"} /><a className="underline" href="/">← Все ученики</a>
    <div className="flex justify-between gap-2 mt-3"><h1 className="font-serif text-[26px] break-words min-w-0">{st.lastName} {st.firstName}<br />
      <small className="text-[17px]">{groups.find((g) => g.id === st.groupId)?.name}, комната {st.room || "—"}</small></h1><Score v={st.score} l={settings} /></div>
    <Ruler v={st.score} l={settings} />
    {q.e && <p role="alert">{q.e}</p>}
    {saved && <form action={cancelEntry}><input type="hidden" name="entry" value={saved.id} />
      <p role="status">Сохранено: {saved.ruleName} {saved.delta > 0 ? "+" : ""}{saved.delta}</p><button className="sec">Отменить</button></form>}
    {dup && last && <form action={addEntry}>{hidden}<input type="hidden" name="rule" value={dup.id} /><input type="hidden" name="force" value="1" />
      <p>Это уже записано: {who(last.authorId)}, {when(last.createdAt)}. Добавить ещё раз?</p><button>Добавить ещё раз: {dup.nameRu}</button></form>}
    <div className="lg:grid lg:grid-cols-2 lg:gap-8 items-start mt-4"><div className="min-w-0">
    {quarter && st.status === "active" && <form action={addEntry}>{hidden}<input name="comment" aria-label="Комментарий" placeholder="Комментарий" />
      {[...new Set(rules.map((r) => r.category))].map((c) => <details key={c}><summary>{c}</summary><div className="grid sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
        {rules.filter((r) => r.category === c).map((r) => <button key={r.id} name="rule" value={r.id} className="sec text-left py-2" style={r.value > 0 ? { color: "var(--reward)", borderColor: "var(--reward)" } : undefined}>
          {r.value < 0 ? "Снять" : "Добавить"} {Math.abs(r.value)}: {r.nameRu}</button>)}</div></details>)}
      {!rules.length && <p>Администратор ещё не добавил причины.{u.role === "admin" && <> <a className="underline" href="/admin">Добавить причину</a></>}</p>}</form>}
    </div><div className="min-w-0"><h2 className="text-[20px] font-bold mt-4 lg:mt-0">История</h2>
    {!history.length && <p>Записей в этой четверти нет.</p>}
    {history.map((x) => <div key={x.id} className="border-b border-gray-500/30 py-2">
      <p className={x.cancelledAt ? "line-through" : ""}><b>{x.delta > 0 ? "+" : ""}{x.delta}</b> {x.ruleName}. {x.comment}</p>
      <small>{when(x.createdAt)}, {who(x.authorId)}</small>
      {x.cancelledAt && <p><small>Отменил {who(x.cancelledBy)}, {when(x.cancelledAt)}: {x.cancelReason}</small></p>}
      {quarter && canCancel(u, x, quarter.status, settings.cancelMinutes) && <details><summary>Отменить запись</summary>
        <form action={cancelEntry}><input type="hidden" name="entry" value={x.id} /><input name="reason" aria-label="Причина отмены" placeholder="Причина отмены" /><button>Отменить запись</button></form></details>}
    </div>)}
    {u.role === "admin" && <details><summary>Изменить или убрать ученика</summary>
      <form action={saveStudent}><input type="hidden" name="id" value={st.id} /><input name="lastName" defaultValue={st.lastName} aria-label="Фамилия" /><input name="firstName" defaultValue={st.firstName} aria-label="Имя" />
        <select name="group" defaultValue={st.groupId} aria-label="Класс">{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
        <input name="room" defaultValue={st.room ?? ""} aria-label="Комната" />
        <select name="status" defaultValue={st.status === "excluded" ? "excluded" : st.status} aria-label="Статус"><option value="active">Учится</option><option value="left">Выбыл (в архив)</option>{st.status === "excluded" && <option value="excluded">Исключён</option>}</select><button>Сохранить ученика</button></form>
      <form action={removeStudent} className="mt-4"><input type="hidden" name="id" value={st.id} /><input name="confirm" placeholder="Для удаления введите фамилию" aria-label="Фамилия для удаления" /><button className="sec">Удалить навсегда</button></form></details>}
  </div></div></main>;
}
