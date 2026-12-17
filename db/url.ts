export function dbUrl() {
  const url = (process.env.DATABASE_URL || process.env.POSTGRES_URL || "").trim().replace(/^psql\s+/, "").replace(/^['"]|['"]$/g, "");
  if (!url) throw new Error("НЕТ АДРЕСА БАЗЫ: добавьте DATABASE_URL в Vercel → Settings → Environment Variables и нажмите Redeploy");
  return url;
}
