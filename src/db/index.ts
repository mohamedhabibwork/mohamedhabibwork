import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema.ts";

export type Db = ReturnType<typeof drizzle<typeof schema>>;

const globalDb = globalThis as unknown as {
	mhPgPool?: Pool;
	mhPgUrl?: string;
	mhDrizzle?: Db;
};

/** Connection string from DATABASE_URL; fails fast when it is missing. */
function databaseUrl(): string {
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error("No database configured: set DATABASE_URL");
	return url;
}

/** Shared Postgres pool for the persistent Node server (re-created only if DATABASE_URL changes). */
function getDb(): Db {
	const url = databaseUrl();
	if (globalDb.mhDrizzle && globalDb.mhPgUrl === url) {
		return globalDb.mhDrizzle;
	}
	if (globalDb.mhPgPool) {
		void globalDb.mhPgPool.end().catch(() => undefined);
	}
	const pool = new Pool({
		connectionString: url,
		max: 10,
		idleTimeoutMillis: 30_000,
		connectionTimeoutMillis: 10_000,
	});
	pool.on("error", (err) => {
		console.error("Unexpected Postgres pool error:", err.message);
	});
	const db = drizzle(pool, { schema });
	globalDb.mhPgPool = pool;
	globalDb.mhPgUrl = url;
	globalDb.mhDrizzle = db;
	return db;
}

/** Runs `fn` against the shared database pool. */
export async function withDb<T>(fn: (db: Db) => Promise<T>): Promise<T> {
	return fn(getDb());
}
