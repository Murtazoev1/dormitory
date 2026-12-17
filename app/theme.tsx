"use client";
import { useEffect, useState } from "react";
export default function Theme() {
  const [t, set] = useState("auto");
  useEffect(() => { set(document.documentElement.dataset.theme ?? "auto"); }, []);
  const pick = (v: string) => {
    set(v);
    if (v === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v;
    try { localStorage.setItem("theme", v); } catch {}
  };
  return <div className="theme" role="group" aria-label="Тема">{[["light", "Светлая"], ["dark", "Тёмная"], ["auto", "Как на телефоне"]].map(([v, n]) =>
    <button type="button" key={v} aria-pressed={t === v} onClick={() => pick(v!)}>{n}</button>)}</div>;
}
