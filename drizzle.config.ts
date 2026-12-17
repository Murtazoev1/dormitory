import { defineConfig } from "drizzle-kit";
import { dbUrl } from "./db/url";
try { process.loadEnvFile(); } catch {}
export default defineConfig({ dialect: "postgresql", schema: "./db/schema.ts", out: "./db/migrations",
  dbCredentials: { url: dbUrl() } });
