import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { getStore } from '@netlify/blobs'
import type { CategoryRow, DiscountRow, OrderRequestRow, ProductRow, User } from '@db/schema'
import type { ProductSizeVariant, StoreSettings } from '@contracts/catalog-seed'
import type { RatingRow } from '@contracts/ratings'
import seedData from '../seed/store-seed.json'

export type FileRow = { key: string; ownerId: number; name: string; size: number; createdAt: Date }
export type SessionRow = { id: number; tokenHash: string; userId: number; expiresAt: Date; createdAt: Date }
export type SettingRow = { key: string; value: StoreSettings; updatedAt: Date }
export type AnalyticsDayRow = {
  date: string
  views: number
  whatsapp: number
  products: Record<string, number>
  pages: Record<string, number>
  devices: Record<string, number>
  refs: Record<string, number>
  langs: Record<string, number>
}

export type Collections = {
  categories: CategoryRow
  products: ProductRow
  discounts: DiscountRow
  settings: SettingRow
  files: FileRow
  orders: OrderRequestRow
  users: User
  sessions: SessionRow
  analytics: AnalyticsDayRow
  ratings: RatingRow
}

export type CollectionName = keyof Collections

const DATE_FIELDS = new Set(['createdAt', 'updatedAt', 'lastSignInAt', 'expiresAt', 'startsAt', 'endsAt'])
const ISO_DATE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/

function reviveDates(key: string, value: unknown) {
  if (typeof value === 'string' && DATE_FIELDS.has(key) && ISO_DATE.test(value)) return new Date(value)
  return value
}

function serialize(value: unknown): string {
  return JSON.stringify(value, (_key, item) => (item instanceof Date ? item.toISOString() : item))
}

type Backend = {
  read(name: CollectionName): Promise<unknown[] | null>
  write(name: CollectionName, rows: unknown[]): Promise<void>
}

const useBlobs = Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT)

const blobsBackend: Backend = {
  async read(name) {
    // Strong consistency: sequential admin mutations must see previous writes,
    // otherwise eventual-consistency reads silently drop recent upserts.
    const store = getStore({ name: 'farsha-data', consistency: 'strong' })
    const raw = await store.get(`collections/${name}`, { type: 'text' })
    if (!raw) return null
    const value = JSON.parse(raw, reviveDates)
    return Array.isArray(value) ? value : null
  },
  async write(name, rows) {
    const store = getStore({ name: 'farsha-data', consistency: 'strong' })
    await store.setJSON(`collections/${name}`, rows)
  },
}

const fsDir = path.resolve(process.cwd(), '.data')
const fsBackend: Backend = {
  async read(name) {
    try {
      const raw = await readFile(path.join(fsDir, `${name}.json`), 'utf8')
      const value = JSON.parse(raw, reviveDates)
      return Array.isArray(value) ? value : null
    } catch {
      return null
    }
  },
  async write(name, rows) {
    await mkdir(fsDir, { recursive: true })
    const target = path.join(fsDir, `${name}.json`)
    const tmp = `${target}.tmp`
    await writeFile(tmp, serialize(rows))
    await rename(tmp, target)
  },
}

const backend = useBlobs ? blobsBackend : fsBackend

const cache = new Map<CollectionName, { at: number; rows: unknown[] }>()
const CACHE_TTL_MS = 4000
const seed = seedData as unknown as Record<CollectionName, unknown[]>

export async function readCollection<K extends CollectionName>(name: K, allowSeed = true): Promise<Collections[K][]> {
  const cached = cache.get(name)
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.rows as Collections[K][]
  let rows = await backend.read(name)
  if (!rows && allowSeed) {
    rows = (seed[name] || []) as unknown[]
    if (rows.length) await backend.write(name, rows)
  }
  const finalRows = (rows || []) as Collections[K][]
  cache.set(name, { at: Date.now(), rows: finalRows as unknown[] })
  return finalRows
}

export async function writeCollection<K extends CollectionName>(name: K, rows: Collections[K][]): Promise<void> {
  await backend.write(name, rows as unknown[])
  cache.set(name, { at: Date.now(), rows: rows as unknown[] })
}

export function nextNumericId(rows: { id: number }[]): number {
  return rows.reduce((max, row) => Math.max(max, row.id || 0), 0) + 1
}

export type { ProductSizeVariant }
