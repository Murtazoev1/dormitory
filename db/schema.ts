import { sql } from "drizzle-orm";
import { pgTable as t, pgEnum, serial, integer, text, boolean, timestamp, date, jsonb, primaryKey, uniqueIndex, index, check } from "drizzle-orm/pg-core";

export const role = pgEnum("role", ["admin", "head", "mentor"]);
export const studentStatus = pgEnum("student_status", ["active", "left", "excluded"]);
export const quarterStatus = pgEnum("quarter_status", ["planned", "open", "closed"]);
const id = () => serial().primaryKey();
const at = (n: string) => timestamp(n, { withTimezone: true });
const now = (n: string) => at(n).notNull().defaultNow();
const userRef = (n: string) => integer(n).references(() => users.id);

export const users = t("users", { id: id(), login: text().notNull().unique(), passwordHash: text("password_hash").notNull(),
  name: text().notNull(), role: role().notNull(), active: boolean().notNull().default(true),
  mustChangePassword: boolean("must_change_password").notNull().default(true),
  failedLogins: integer("failed_logins").notNull().default(0), lockedUntil: at("locked_until"), createdAt: now("created_at") });
export const sessions = t("sessions", { tokenHash: text("token_hash").primaryKey(),
  userId: userRef("user_id").notNull(), expiresAt: at("expires_at").notNull() });
export const groups = t("groups", { id: id(), name: text().notNull(), sort: integer().notNull(), archived: boolean().notNull().default(false) });
export const mentorGroups = t("mentor_groups", { userId: userRef("user_id").notNull(),
  groupId: integer("group_id").notNull().references(() => groups.id), responsible: boolean().notNull().default(false) },
  (x) => [primaryKey({ columns: [x.userId, x.groupId] })]);
export const students = t("students", { id: id(), lastName: text("last_name").notNull(), firstName: text("first_name").notNull(),
  middleName: text("middle_name"), groupId: integer("group_id").notNull().references(() => groups.id), room: text(),
  status: studentStatus().notNull().default("active"), adminNote: text("admin_note"),
  isTest: boolean("is_test").notNull().default(false), createdAt: now("created_at") });
export const quarters = t("quarters", { id: id(), name: text().notNull(), startsOn: date("starts_on").notNull(),
  endsOn: date("ends_on").notNull(), status: quarterStatus().notNull().default("planned") },
  (x) => [uniqueIndex("one_open_quarter").on(x.status).where(sql`${x.status} = 'open'`)]);
export const rules = t("rules", { id: id(), nameRu: text("name_ru").notNull(), nameTg: text("name_tg").notNull(),
  value: integer().notNull(), category: text().notNull(), active: boolean().notNull().default(true), sort: integer().notNull() });
const studentRef = () => integer("student_id").notNull().references(() => students.id);
const quarterRef = () => integer("quarter_id").notNull().references(() => quarters.id);
export const entries = t("entries", { id: id(), studentId: studentRef(), quarterId: quarterRef(),
  groupId: integer("group_id").notNull().references(() => groups.id), ruleId: integer("rule_id").references(() => rules.id),
  ruleName: text("rule_name").notNull(), delta: integer().notNull(), comment: text(), authorId: userRef("author_id").notNull(),
  happenedAt: now("happened_at"), createdAt: now("created_at"), requestKey: text("request_key").notNull().unique(),
  batchKey: text("batch_key"), cancelledAt: at("cancelled_at"), cancelledBy: userRef("cancelled_by"), cancelReason: text("cancel_reason") },
  (x) => [index().on(x.quarterId, x.studentId), check("delta_nonzero", sql`${x.delta} <> 0`)]);
export const settings = t("settings", { id: integer().primaryKey().default(1), startScore: integer("start_score").notNull().default(100),
  dutyBelow: integer("duty_below").notNull().default(75), reviewBelow: integer("review_below").notNull().default(50),
  allowAboveStart: boolean("allow_above_start").notNull().default(false), cancelMinutes: integer("cancel_minutes").notNull().default(15),
  dormName: text("dorm_name").notNull().default("Дафтари хобгоҳ") },
  (x) => [check("single_row", sql`${x.id} = 1`), check("thresholds", sql`${x.reviewBelow} < ${x.dutyBelow} and ${x.dutyBelow} < ${x.startScore}`)]);
export const appeals = t("appeals", { id: id(), entryId: integer("entry_id").notNull().references(() => entries.id),
  text: text().notNull(), authorId: userRef("author_id").notNull(), status: text().notNull().default("open"),
  decision: text(), decidedBy: userRef("decided_by"), createdAt: now("created_at") });
export const events = t("events", { id: id(), day: date().notNull(), dishes: jsonb().$type<string[]>().notNull(), note: text() });
export const duties = t("duties", { id: id(), eventId: integer("event_id").notNull().references(() => events.id),
  studentId: studentRef(), task: text().notNull(), result: text() }, (x) => [uniqueIndex().on(x.eventId, x.studentId)]);
export const reviews = t("reviews", { id: id(), studentId: studentRef(), quarterId: quarterRef(), openedAt: now("opened_at"),
  notes: text(), decision: text(), reason: text(), decidedBy: userRef("decided_by"), decidedAt: at("decided_at") },
  (x) => [uniqueIndex().on(x.studentId, x.quarterId)]);
export const auditLog = t("audit_log", { id: id(), userId: userRef("user_id"), action: text().notNull(),
  details: jsonb().notNull(), createdAt: now("created_at") });
