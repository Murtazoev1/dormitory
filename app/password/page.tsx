import Theme from "../theme";
import { changePassword } from "../actions";
import { requireUser } from "../../lib/auth";
import Show from "../show";
export default async function Page({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  await requireUser(undefined, true);
  const { e } = await searchParams;
  return <main className="max-w-sm mx-auto p-6 min-h-dvh grid content-center"><h1 className="text-[26px] font-bold mb-4">Новый пароль</h1>
    {e && <p role="alert">{e}</p>}
    <form action={changePassword}><Show><input name="password" type="password" aria-label="Новый пароль" placeholder="Новый пароль, от 8 символов" required minLength={8} /><input name="repeat" type="password" aria-label="Повторите пароль" placeholder="Повторите пароль" required /></Show><button>Сохранить пароль</button></form><Theme /></main>;
}
