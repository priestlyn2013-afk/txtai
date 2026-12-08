import { createServerClient } from "@supabase/ssr";
import {
  createClient,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Item, Kind } from "./domain";
import { demoSeed } from "./seed";

export const cloudConfigured = () =>
  !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
let database: DatabaseSync | undefined;
export function localDB() {
  if (!database) {
    const dir = process.env.PHANTOM_DATA_DIR || join(process.cwd(), ".data");
    mkdirSync(dir, { recursive: true });
    database = new DatabaseSync(join(dir, "phantom.sqlite"));
    database.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS resources (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, kind TEXT NOT NULL, title TEXT NOT NULL, data TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS resources_owner_kind ON resources(user_id,kind);
CREATE UNIQUE INDEX IF NOT EXISTS unique_lesson_progress ON resources(user_id,json_extract(data,'$.courseId'),json_extract(data,'$.lessonId')) WHERE kind='lesson_progress';
CREATE UNIQUE INDEX IF NOT EXISTS unique_habit_date ON resources(user_id,json_extract(data,'$.habitId'),json_extract(data,'$.date')) WHERE kind='habit_entries';
CREATE UNIQUE INDEX IF NOT EXISTS one_active_focus ON resources(user_id) WHERE kind='focus_sessions' AND json_extract(data,'$.status') IN ('running','paused');
CREATE UNIQUE INDEX IF NOT EXISTS one_preferences ON resources(user_id) WHERE kind='preferences';
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL);`);
  }
  return database;
}
export async function supabase() {
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (values) => {
          values.forEach(({ name, value, options }) =>
            jar.set(name, value, options),
          );
        },
      },
    },
  );
}
export class Unauthorized extends Error {}
export async function context(): Promise<{
  uid: string;
  cloud: SupabaseClient | null;
  user: User | null;
  demo: boolean;
}> {
  if (cloudConfigured()) {
    const cloud = await supabase();
    const {
      data: { user },
    } = await cloud.auth.getUser();
    if (!user) throw new Unauthorized("Sign in to access your workspace.");
    return { uid: user.id, cloud, user, demo: false };
  }
  const db = localDB(),
    jar = await cookies(),
    token = jar.get("phantom_session")?.value;
  const hashed = token ? createHash("sha256").update(token).digest("hex") : "";
  const existing = db
    .prepare("SELECT user_id FROM sessions WHERE token=? AND expires>?")
    .get(hashed, Date.now()) as { user_id: string } | undefined;
  if (existing)
    return { uid: existing.user_id, cloud: null, user: null, demo: true };
  const uid = randomUUID(),
    secret = randomUUID() + randomUUID(),
    hash = createHash("sha256").update(secret).digest("hex");
  db.prepare("INSERT INTO profiles VALUES (?,?)").run(
    uid,
    new Date().toISOString(),
  );
  db.prepare("INSERT INTO sessions VALUES (?,?,?)").run(
    hash,
    uid,
    Date.now() + 86400000 * 30,
  );
  jar.set("phantom_session", secret, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    path: "/",
    maxAge: 86400 * 30,
  });
  const ctx = { uid, cloud: null, user: null, demo: true };
  for (const x of demoSeed) await create(ctx, x.kind, x.title, x.data);
  return ctx;
}
export type Context = Awaited<ReturnType<typeof context>>;
const evidenceKinds = [
  "assessment_attempts",
  "lesson_progress",
  "focus_sessions",
  "habit_entries",
  "messages",
  "ai_usage_records",
];
function writer(ctx: Context, kind: Kind) {
  if (ctx.cloud && evidenceKinds.includes(kind)) {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY)
      throw new Error(
        "Verified workflows require SUPABASE_SERVICE_ROLE_KEY on the server.",
      );
    return createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return ctx.cloud!;
}
function decode(row: any): Item {
  return {
    ...row,
    data: typeof row.data === "string" ? JSON.parse(row.data) : row.data,
  };
}
export async function list(ctx: Context, kind?: string): Promise<Item[]> {
  if (ctx.cloud) {
    let q = ctx.cloud
      .from("resources")
      .select("id,kind,title,data,created_at,updated_at")
      .eq("user_id", ctx.uid)
      .order("updated_at", { ascending: false })
      .limit(2000);
    if (kind) q = q.eq("kind", kind);
    const { data, error } = await q;
    if (error)
      throw new Error(
        "Database unavailable. Run the PHANTOM migration and check Supabase configuration.",
      );
    return (data || []) as Item[];
  }
  const db = localDB();
  return (
    kind
      ? db
          .prepare(
            "SELECT * FROM resources WHERE user_id=? AND kind=? ORDER BY updated_at DESC",
          )
          .all(ctx.uid, kind)
      : db
          .prepare(
            "SELECT * FROM resources WHERE user_id=? ORDER BY updated_at DESC",
          )
          .all(ctx.uid)
  ).map(decode);
}
export async function get(ctx: Context, id: string) {
  if (ctx.cloud) {
    const { data, error } = await ctx.cloud
      .from("resources")
      .select("*")
      .eq("id", id)
      .eq("user_id", ctx.uid)
      .maybeSingle();
    if (error) throw error;
    return data ? decode(data) : null;
  }
  const row = localDB()
    .prepare("SELECT * FROM resources WHERE id=? AND user_id=?")
    .get(id, ctx.uid);
  return row ? decode(row) : null;
}
export async function create(
  ctx: Context,
  kind: Kind,
  title: string,
  data: Record<string, any>,
): Promise<Item> {
  const now = new Date().toISOString(),
    item = {
      id: randomUUID(),
      kind,
      title,
      data,
      created_at: now,
      updated_at: now,
    };
  if (ctx.cloud) {
    const { error } = await writer(ctx, kind)
      .from("resources")
      .insert({ ...item, user_id: ctx.uid });
    if (error)
      throw new Error(
        "Unable to save. Check the database migration and access policies.",
      );
  } else
    localDB()
      .prepare("INSERT INTO resources VALUES (?,?,?,?,?,?,?)")
      .run(item.id, ctx.uid, kind, title, JSON.stringify(data), now, now);
  return item;
}
export async function update(
  ctx: Context,
  id: string,
  patch: { title?: string; data?: Record<string, any> },
  expectedUpdatedAt?: string,
) {
  const previous = await get(ctx, id);
  if (
    !previous ||
    (expectedUpdatedAt && previous.updated_at !== expectedUpdatedAt)
  )
    return null;
  const next = {
    ...previous,
    ...patch,
    data: patch.data ? { ...previous.data, ...patch.data } : previous.data,
    updated_at: new Date(
      Math.max(Date.now(), new Date(previous.updated_at).getTime() + 1),
    ).toISOString(),
  };
  if (ctx.cloud) {
    let query = writer(ctx, previous.kind)
      .from("resources")
      .update({
        title: next.title,
        data: next.data,
        updated_at: next.updated_at,
      })
      .eq("id", id)
      .eq("user_id", ctx.uid);
    if (expectedUpdatedAt) query = query.eq("updated_at", expectedUpdatedAt);
    const { data, error } = await query.select("id");
    if (error) throw error;
    if (!data?.length) return null;
  } else {
    const result = expectedUpdatedAt
      ? localDB()
          .prepare(
            "UPDATE resources SET title=?,data=?,updated_at=? WHERE id=? AND user_id=? AND updated_at=?",
          )
          .run(
            next.title,
            JSON.stringify(next.data),
            next.updated_at,
            id,
            ctx.uid,
            expectedUpdatedAt,
          )
      : localDB()
          .prepare(
            "UPDATE resources SET title=?,data=?,updated_at=? WHERE id=? AND user_id=?",
          )
          .run(
            next.title,
            JSON.stringify(next.data),
            next.updated_at,
            id,
            ctx.uid,
          );
    if (!result.changes) return null;
  }
  return next;
}
export async function remove(ctx: Context, id: string) {
  const item = await get(ctx, id);
  if (!item) return false;
  if (ctx.cloud) {
    const { error } = await ctx.cloud
      .from("resources")
      .delete()
      .eq("id", id)
      .eq("user_id", ctx.uid);
    if (error) throw error;
  } else
    localDB()
      .prepare("DELETE FROM resources WHERE id=? AND user_id=?")
      .run(id, ctx.uid);
  if (item.kind === "conversations") {
    for (const m of (await list(ctx, "messages")).filter(
      (x) => x.data.conversationId === id,
    ))
      await remove(ctx, m.id);
  }
  if (item.kind === "courses") {
    for (const p of (await list(ctx, "lesson_progress")).filter(
      (x) => x.data.courseId === id,
    ))
      await remove(ctx, p.id);
  }
  return true;
}
export async function rateLimit(ctx: Context, bucket: string, max = 30) {
  if (ctx.cloud) {
    const { data, error } = await ctx.cloud.rpc("check_rate_limit", {
      bucket_name: bucket,
      max_requests: max,
      window_seconds: 60,
    });
    if (error)
      throw new Error(
        "Rate limit service unavailable. Apply the database migration.",
      );
    if (!data) throw new Error("Too many requests. Please wait a minute.");
    return;
  }
  const db = localDB(),
    key = ctx.uid + ":" + bucket,
    now = Date.now(),
    row = db.prepare("SELECT * FROM rate_limits WHERE key=?").get(key) as
      { count: number; until: number } | undefined;
  if (row && row.until > now && row.count >= max)
    throw new Error("Too many requests. Please wait a minute.");
  db.prepare(
    "INSERT INTO rate_limits VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET count=excluded.count,until=excluded.until",
  ).run(
    key,
    row && row.until > now ? row.count + 1 : 1,
    row && row.until > now ? row.until : now + 60000,
  );
}
