import 'server-only'
import { getCloudflareContext } from '@opennextjs/cloudflare'

export class ConfigError extends Error {}

export type D1PreparedStatement = {
  bind(...values: unknown[]): D1PreparedStatement
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
  run(): Promise<unknown>
}

export type D1Database = {
  prepare(query: string): D1PreparedStatement
  batch(statements: D1PreparedStatement[]): Promise<unknown>
}

export type R2ObjectBody = {
  body: ReadableStream
  size: number
  range?: { offset: number; length: number }
  httpMetadata?: { contentType?: string }
}

export type R2Bucket = {
  put(
    key: string,
    value: ArrayBuffer | ReadableStream,
    options?: { httpMetadata?: { contentType?: string } },
  ): Promise<unknown>
  get(key: string, options?: { range?: Headers }): Promise<R2ObjectBody | null>
  delete(keys: string | string[]): Promise<void>
}

type Env = { DB?: D1Database; FILES?: R2Bucket }

async function bindings(): Promise<Env> {
  try {
    const { env } = await getCloudflareContext({ async: true })
    return env as unknown as Env
  } catch {
    throw new ConfigError('Hosting storage is not available here.')
  }
}

export async function d1(): Promise<D1Database> {
  const { DB } = await bindings()
  if (!DB) throw new ConfigError('The database is not connected to this site.')
  return DB
}

export async function r2(): Promise<R2Bucket> {
  const { FILES } = await bindings()
  if (!FILES) throw new ConfigError('File storage is not connected to this site.')
  return FILES
}
