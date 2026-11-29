import { neon } from "@neondatabase/serverless";

const NEON_STORE_KEY = "cms:v1";

export function getNeonDatabaseUrl() {
  return process.env.DATABASE_URL?.trim() || "";
}

export function isNeonConfigured() {
  return Boolean(getNeonDatabaseUrl());
}

function getSqlClient() {
  const url = getNeonDatabaseUrl();
  if (!url) return null;
  return neon(url);
}

function toIsoString(value) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value.trim()) return value;
  return new Date().toISOString();
}

export async function ensureNeonSchema(sqlArg) {
  const sql = sqlArg || getSqlClient();
  if (!sql) {
    throw new Error("DATABASE_URL is not configured for Neon PostgreSQL.");
  }

  const url = getNeonDatabaseUrl();
  if (
    globalThis.__himntsNeonSchemaReadyUrl === url &&
    globalThis.__himntsNeonSchemaPromise
  ) {
    return globalThis.__himntsNeonSchemaPromise;
  }

  const promise = (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS himnts_accounts (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        username TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('admin', 'user', 'worker')),
        phone TEXT NOT NULL DEFAULT '',
        crew_name TEXT NOT NULL DEFAULT '',
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        salt TEXT NOT NULL,
        hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      ALTER TABLE himnts_accounts
      ADD COLUMN IF NOT EXISTS username TEXT NOT NULL DEFAULT ''
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS himnts_store (
        store_key TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
  })().catch((err) => {
    globalThis.__himntsNeonSchemaPromise = undefined;
    globalThis.__himntsNeonSchemaReadyUrl = undefined;
    throw err;
  });

  globalThis.__himntsNeonSchemaReadyUrl = url;
  globalThis.__himntsNeonSchemaPromise = promise;
  return promise;
}

function mapAccountRow(row) {
  return {
    id: String(row.id),
    email: String(row.email).toLowerCase(),
    username: String(row.username || ""),
    name: String(row.name || ""),
    role: row.role,
    phone: String(row.phone || ""),
    crewName: String(row.crew_name || ""),
    isActive: row.is_active !== false,
    salt: String(row.salt || ""),
    hash: String(row.hash || ""),
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at),
  };
}

export async function readNeonStore() {
  const sql = getSqlClient();
  if (!sql) return null;

  await ensureNeonSchema(sql);

  const [storeRows, accountRows] = await Promise.all([
    sql`SELECT data FROM himnts_store WHERE store_key = ${NEON_STORE_KEY} LIMIT 1`,
    sql`
      SELECT id, email, username, name, role, phone, crew_name, is_active, salt, hash, created_at, updated_at
      FROM himnts_accounts
      ORDER BY created_at DESC
    `,
  ]);

  const accounts = accountRows.map(mapAccountRow);

  if (storeRows.length === 0) {
    if (accounts.length === 0) {
      return null;
    }
    return { accounts };
  }

  const rawData = storeRows[0]?.data;
  const parsed =
    typeof rawData === "string" ? JSON.parse(rawData) : rawData || {};

  return {
    ...parsed,
    accounts,
  };
}

export async function writeNeonStore(db) {
  const sql = getSqlClient();
  if (!sql) {
    throw new Error("DATABASE_URL is not configured for Neon PostgreSQL.");
  }

  await ensureNeonSchema(sql);

  const accounts = Array.isArray(db.accounts) ? db.accounts : [];
  const accountIds = accounts.map((acc) => String(acc.id));

  const cmsPayload = {
    credential: db.credential ?? null,
    categories: Array.isArray(db.categories) ? db.categories : [],
    packages: Array.isArray(db.packages) ? db.packages : [],
    blogs: Array.isArray(db.blogs) ? db.blogs : [],
    coupons: Array.isArray(db.coupons) ? db.coupons : [],
    bookings: Array.isArray(db.bookings) ? db.bookings : [],
    serviceAreas: Array.isArray(db.serviceAreas) ? db.serviceAreas : [],
    addons: Array.isArray(db.addons) ? db.addons : [],
    reviews: Array.isArray(db.reviews) ? db.reviews : [],
    settings: db.settings ?? {},
  };

  const payloadJson = JSON.stringify(cmsPayload);

  await sql.transaction((txn) => {
    const queries = [];

    if (accountIds.length === 0) {
      queries.push(txn`DELETE FROM himnts_accounts`);
    } else {
      queries.push(
        txn`DELETE FROM himnts_accounts WHERE NOT (id = ANY(${accountIds}::text[]))`
      );
    }

    for (const acc of accounts) {
      const id = String(acc.id);
      const email = String(acc.email).trim().toLowerCase();
      const username = String(acc.username || "").trim().toLowerCase();
      const name = String(acc.name || "");
      const role = String(acc.role);
      const phone = String(acc.phone || "");
      const crewName = String(acc.crewName || "");
      const isActive = acc.isActive !== false;
      const salt = String(acc.salt || "");
      const hash = String(acc.hash || "");
      const createdAt = toIsoString(acc.createdAt);
      const updatedAt = toIsoString(acc.updatedAt);

      queries.push(txn`
        INSERT INTO himnts_accounts (
          id, email, username, name, role, phone, crew_name, is_active, salt, hash, created_at, updated_at
        )
        VALUES (
          ${id}, ${email}, ${username}, ${name}, ${role}, ${phone}, ${crewName}, ${isActive}, ${salt}, ${hash}, ${createdAt}::timestamptz, ${updatedAt}::timestamptz
        )
        ON CONFLICT (id) DO UPDATE SET
          email = EXCLUDED.email,
          username = EXCLUDED.username,
          name = EXCLUDED.name,
          role = EXCLUDED.role,
          phone = EXCLUDED.phone,
          crew_name = EXCLUDED.crew_name,
          is_active = EXCLUDED.is_active,
          salt = EXCLUDED.salt,
          hash = EXCLUDED.hash,
          updated_at = EXCLUDED.updated_at
      `);
    }

    queries.push(txn`
      INSERT INTO himnts_store (store_key, data, updated_at)
      VALUES (${NEON_STORE_KEY}, ${payloadJson}::jsonb, NOW())
      ON CONFLICT (store_key) DO UPDATE SET
        data = EXCLUDED.data,
        updated_at = NOW()
    `);

    return queries;
  });
}
