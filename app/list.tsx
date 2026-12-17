"use client";
import { useState } from "react";
import { Score, Ruler } from "../lib/ui";
import type { Limits } from "../lib/score";
type S = { id: number; lastName: string; firstName: string; room: string | null; groupId: number; score: number };
const norm = (v: string) => v.toLowerCase().replace(/[ғӣқӯҳҷё]/g, (c) => "гикухче"["ғӣқӯҳҷё".indexOf(c)]!);
export default function List({ students, groups, limits }: { students: S[]; groups: { id: number; name: string }[]; limits: Limits }) {
  const [q, setQ] = useState("");
  const [g, setG] = useState(0);
  const found = students.filter((s) => (!g || s.groupId === g) && (q.trim().length < 2 || norm(`${s.lastName} ${s.firstName} ${s.room}`).includes(norm(q.trim()))));
  return <>
    <div className="sticky top-0 z-10 bg-[var(--bg)] pt-2"><input aria-label="Поиск" placeholder="Поиск: фамилия, имя или комната" value={q} onChange={(e) => setQ(e.target.value)} />
    <div className="flex gap-2 overflow-x-auto py-2">{[{ id: 0, name: "Все" }, ...groups].map((x) =>
      <button key={x.id} className={`shrink-0 ${g === x.id ? "" : "sec"}`} onClick={() => setG(x.id)}>{x.name}</button>)}</div></div>
    {!found.length && <p>Никого не найдено.</p>}
    {groups.map((group) => { const rows = found.filter((s) => s.groupId === group.id); return rows.length ? <section key={group.id}>
      <h2 className="border-l-4 border-[var(--accent)] pl-2 font-bold mt-3">{group.name}</h2>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-x-6">{rows.map((s) => <a key={s.id} href={`/s/${s.id}`} className="block min-w-0 border-b border-gray-500/30 py-1 active:bg-[var(--surface)]">
        <span className="flex justify-between gap-2"><span className="min-w-0 break-words font-serif">{s.lastName} {s.firstName}<br /><small className="font-sans">комната {s.room || "—"}</small></span><Score v={s.score} l={limits} /></span>
        <Ruler v={s.score} l={limits} /></a>)}</div>
    </section> : null; })}
  </>;
}
