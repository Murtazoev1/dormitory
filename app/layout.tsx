import type { ReactNode } from "react";
import { dict } from "../lib/i18n";
import "./globals.css";
import { PT_Sans, PT_Serif } from "next/font/google";
const sans = PT_Sans({ weight: ["400", "700"], subsets: ["cyrillic", "cyrillic-ext", "latin"], variable: "--sans" });
const serif = PT_Serif({ weight: ["400", "700"], subsets: ["cyrillic", "cyrillic-ext", "latin"], variable: "--serif" });
export const metadata = { title: dict.ru.title, robots: { index: false, follow: false } };
export default function Layout({ children }: { children: ReactNode }) {
  const init = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
  return <html lang="ru" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: init }} /></head><body>{children}</body></html>;
}
