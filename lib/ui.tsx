import type { Limits } from "./score";
import { statusOf } from "./score";
export function Score({ v, l }: { v: number; l: Limits }) {
  const k = statusOf(v, l);
  const [label, color] = { ok: ["● В порядке", "var(--reward)"], duty: ["▲ Дежурство", "var(--duty)"], review: ["■ На рассмотрении", "var(--review)"] }[k];
  return <span className="text-right shrink-0" style={{ color }}><b className="text-[26px] leading-none tabular-nums">{v}</b><br /><small>{label}</small></span>;
}
export function Ruler({ v, l }: { v: number; l: Limits }) {
  const pct = (n: number) => `${Math.min(100, (n / l.startScore) * 100)}%`;
  return <div className="relative h-1 bg-gray-500/30 mt-1 mb-2"><div className="h-1 bg-[var(--accent)]" style={{ width: pct(v) }} />
    {[l.dutyBelow, l.reviewBelow].map((n) => <i key={n} className="absolute -top-1 h-3 w-0.5 bg-[var(--ink)]" style={{ left: pct(n) }} />)}</div>;
}
