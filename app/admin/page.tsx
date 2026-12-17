import * as t from "../../db/schema";
import { db } from "../../db";
import { requireUser } from "../../lib/auth";
import { Nav } from "../../lib/nav";
import { load } from "../../lib/data";
import { saveStudent, saveSettings, saveUser, saveRule, saveQuarter, addGroup, removeRule } from "../actions";
const roles = <><option value="mentor">Мураби</option><option value="head">Главный мураби</option><option value="admin">Администратор</option></>;
const Field = ({ n, label, v, type }: { n: string; label: string; v?: string | number; type?: string }) =>
  <label>{label}<input name={n} defaultValue={v} type={type} /></label>;
export default async function Page({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const me = await requireUser(["admin"]);
  const { settings: c, groups, students } = await load();
  const users = await db.select().from(t.users).orderBy(t.users.id);
  const rules = await db.select().from(t.rules).orderBy(t.rules.sort, t.rules.id);
  const quarters = await db.select().from(t.quarters).orderBy(t.quarters.startsOn);
  const { e } = await searchParams;
  const rule = (r?: (typeof rules)[number]) => <form key={r?.id ?? 0} action={saveRule} className="border-b border-gray-500/30 py-2">
    <input type="hidden" name="id" value={r?.id ?? 0} /><Field n="name" label="Причина" v={r?.nameRu} /><Field n="nameTg" label="На таджикском (по желанию)" v={r?.nameTg} /><label>Тип<select name="sign" defaultValue={r && r.value > 0 ? "plus" : "minus"}><option value="minus">Минус</option><option value="plus">Плюс</option></select></label><Field n="value" label="Сколько баллов" v={r ? Math.abs(r.value) : undefined} type="number" /><Field n="category" label="Категория" v={r?.category} />
    <label><input type="checkbox" name="active" defaultChecked={r?.active ?? true} /> Включено</label><button>{r ? "Сохранить причину" : "Добавить причину"}</button>{r && <><label><input type="checkbox" name="yes" /> Подтверждаю удаление</label><button className="sec" formAction={removeRule}>Удалить причину</button></>}</form>;
  return <main className="max-w-2xl mx-auto p-4"><Nav admin />
    <h1 className="text-[26px] font-bold">Админ-панель</h1>{e && <p role="alert">{e}</p>}
    <details><summary>Добавить ученика</summary><form action={saveStudent}><Field n="lastName" label="Фамилия" /><Field n="firstName" label="Имя" />
      <select name="group" aria-label="Класс">{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select><Field n="room" label="Комната" /><button>Добавить ученика</button></form></details>
    <details><summary>Ученики в архиве</summary>{students.filter((s) => s.status !== "active").map((s) => <p key={s.id}><a className="underline" href={`/s/${s.id}`}>{s.lastName} {s.firstName}</a></p>)}</details>
    <details><summary>Добавить класс</summary><form action={addGroup}><Field n="name" label="Название класса" /><button>Добавить класс</button></form></details>
    <details><summary>Мураби</summary>
      <form action={saveUser}><input type="hidden" name="op" value="new" /><Field n="name" label="Имя" /><Field n="login" label="Логин" /><Field n="password" label="Временный пароль" /><select name="role" aria-label="Роль">{roles}</select><button>Добавить мураби</button></form>
      {users.filter((u) => u.id !== me.id).map((u) => <form key={u.id} action={saveUser} className="border-t border-gray-500/30 py-2">
        <b>{u.name} ({u.login}){u.active ? "" : ", отключён"}</b><input type="hidden" name="id" value={u.id} />{u.active && <input type="hidden" name="active" value="1" />}
        <select name="role" defaultValue={u.role} aria-label="Роль">{roles}</select><button name="op" value="role">Сохранить роль</button>
        <input name="password" placeholder="Новый временный пароль" aria-label="Новый временный пароль" /><button className="sec" name="op" value="reset">Сбросить пароль</button>
        <button className="sec" name="op" value="toggle">{u.active ? "Отключить" : "Включить"}</button></form>)}</details>
    <details><summary>Пороги и настройки</summary><form action={saveSettings}><Field n="start" label="Стартовый балл" v={c.startScore} type="number" /><Field n="duty" label="Дежурство, если меньше" v={c.dutyBelow} type="number" />
      <Field n="review" label="Рассмотрение, если меньше" v={c.reviewBelow} type="number" /><Field n="minutes" label="Окно отмены, минут" v={c.cancelMinutes} type="number" /><button>Сохранить пороги</button></form></details>
    <details><summary>Причины</summary>{!rules.length && <p>Причин пока нет. Добавьте первую.</p>}{rule()}{rules.map(rule)}</details>
    <details><summary>Четверти</summary>
      <form action={saveQuarter}><input type="hidden" name="op" value="new" /><Field n="name" label="Название" /><Field n="from" label="Начало" type="date" /><Field n="to" label="Конец" type="date" /><button>Создать четверть</button></form>
      {quarters.map((q) => <form key={q.id} action={saveQuarter} className="border-t border-gray-500/30 py-2"><input type="hidden" name="id" value={q.id} />
        <b>{q.name}: {{ planned: "запланирована", open: "открыта", closed: "закрыта" }[q.status]}</b>
        {q.status !== "closed" && <><label><input type="checkbox" name="yes" /> Подтверждаю</label><button name="op" value={q.status === "open" ? "close" : "open"}>{q.status === "open" ? "Закрыть четверть" : "Открыть четверть"}</button></>}</form>)}</details>
  </main>;
}
