"use client";
import { useState, type ReactNode } from "react";
export default function Show({ children }: { children: ReactNode }) {
  const [on, set] = useState(false);
  return <div className="grid gap-2" ref={(el) => el?.querySelectorAll("input[name=password],input[name=repeat]").forEach((i) => ((i as HTMLInputElement).type = on ? "text" : "password"))}>
    {children}<label><input type="checkbox" checked={on} onChange={() => set(!on)} /> Показать пароль</label></div>;
}
