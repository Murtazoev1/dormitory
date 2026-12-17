import { logout } from "../app/actions";
export function Nav({ admin }: { admin: boolean }) {
  return <nav aria-label="Меню" className="nav"><a href="/">Ученики</a>{admin && <a href="/admin">Админ</a>}<a href="/password">Пароль</a>
    <form action={logout}><button>Выйти</button></form></nav>;
}
