import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { dbUrl } from "./url";
export const client = postgres(dbUrl(), { max: 5, prepare: false });
export const db = drizzle(client, { schema });
