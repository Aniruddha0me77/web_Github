import 'server-only'
import { d1, type D1Database } from './cloudflare'
export { ConfigError } from './cloudflare'

export type Sql = <T = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<T[]>

let schemaReady: Promise<void> | null = null

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    last_seen INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_last_seen_idx ON sessions (last_seen)`,
  `CREATE TABLE IF NOT EXISTS folders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id TEXT REFERENCES folders(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS folders_owner_parent_idx ON folders (user_id, parent_id)`,
  `CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    folder_id TEXT REFERENCES folders(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    pathname TEXT NOT NULL UNIQUE,
    size INTEGER NOT NULL,
    content_type TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS files_owner_folder_idx ON files (user_id, folder_id)`,
]

async function createSchema(database: D1Database) {
  for (const statement of SCHEMA) {
    await database.prepare(statement).run()
  }
  // Older tables do not have the password column yet.
  const columns = await database.prepare('PRAGMA table_info(users)').all<{ name: string }>()
  if (!columns.results.some((column) => column.name === 'password_hash')) {
    await database.prepare('ALTER TABLE users ADD COLUMN password_hash TEXT').run()
  }
}

function makeSql(database: D1Database): Sql {
  return async <T>(strings: TemplateStringsArray, ...values: unknown[]) => {
    let query = strings[0]
    for (let i = 0; i < values.length; i++) {
      query += `?${strings[i + 1]}`
    }
    const params = values.map((value) => (value === undefined ? null : value))
    const { results } = await database.prepare(query).bind(...params).all<T>()
    return results
  }
}

export async function db(): Promise<Sql> {
  const database = await d1()
  if (!schemaReady) {
    schemaReady = createSchema(database).catch((error) => {
      schemaReady = null
      throw error
    })
  }
  await schemaReady
  return makeSql(database)
}
