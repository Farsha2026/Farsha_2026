import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { and, eq, gt, lt } from 'drizzle-orm'
import * as cookie from 'cookie'
import { Session } from '@contracts/constants'
import { adminSessions, users, type User } from '@db/schema'
import { getDb } from './queries/connection'

const INITIAL_PASSWORD_HASH = '4fe49f042a736edfbdf814c40dd691f2:e8e3ba222636d28a31328bbe6fa6ddd65c63262620b38093f88ab0b7e99272214c39257dc98a912af373a7236e750c95929c315e432e0f01c3fb16e3844c1664'
const SESSION_DAYS = 7
const attempts = new Map<string, { count: number; resetAt: number }>()

export function toPublicUser(user: User) {
  return { id: user.id, unionId: user.unionId, name: user.name, email: user.email, avatar: user.avatar, role: user.role, createdAt: user.createdAt, updatedAt: user.updatedAt, lastSignInAt: user.lastSignInAt }
}

export async function ensurePasswordAdmin() {
  const db = getDb()
  const [existing] = await db.select().from(users).where(eq(users.unionId, 'admin')).limit(1)
  if (existing) return existing
  const [created] = await db.insert(users).values({ unionId: 'admin', name: 'مدير المتجر', role: 'admin', passwordHash: INITIAL_PASSWORD_HASH, lastSignInAt: new Date() }).$returningId()
  const [user] = await db.select().from(users).where(eq(users.id, created.id)).limit(1)
  return user
}

function verifyPassword(password: string, stored: string) {
  const [salt, expectedHex] = stored.split(':')
  if (!salt || !expectedHex) return false
  const actual = scryptSync(password, salt, 64)
  const expected = Buffer.from(expectedHex, 'hex')
  return expected.length === actual.length && timingSafeEqual(actual, expected)
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`
}

function tokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function readToken(headers: Headers) {
  return cookie.parse(headers.get('cookie') || '')[Session.cookieName]
}

export async function authenticatePasswordRequest(headers: Headers) {
  const token = readToken(headers)
  if (!token) return undefined
  const db = getDb()
  const [session] = await db.select().from(adminSessions).where(and(eq(adminSessions.tokenHash, tokenHash(token)), gt(adminSessions.expiresAt, new Date()))).limit(1)
  if (!session) return undefined
  const [user] = await db.select().from(users).where(and(eq(users.id, session.userId), eq(users.role, 'admin'))).limit(1)
  return user
}

export async function loginWithPassword(username: string, password: string, headers: Headers) {
  await ensurePasswordAdmin()
  const ip = headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const key = `${username.toLowerCase()}:${ip}`
  const attempt = attempts.get(key)
  if (attempt && attempt.count >= 5 && attempt.resetAt > Date.now()) throw new Error('RATE_LIMITED')
  const [user] = await getDb().select().from(users).where(and(eq(users.unionId, username.toLowerCase()), eq(users.role, 'admin'))).limit(1)
  if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
    const current = attempt?.resetAt && attempt.resetAt > Date.now() ? attempt : { count: 0, resetAt: Date.now() + 15 * 60 * 1000 }
    attempts.set(key, { count: current.count + 1, resetAt: current.resetAt })
    return null
  }
  attempts.delete(key)
  const token = randomBytes(36).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  await getDb().delete(adminSessions).where(lt(adminSessions.expiresAt, new Date()))
  await getDb().insert(adminSessions).values({ tokenHash: tokenHash(token), userId: user.id, expiresAt })
  await getDb().update(users).set({ lastSignInAt: new Date() }).where(eq(users.id, user.id))
  return { user, token, expiresAt }
}

export async function logoutPasswordSession(headers: Headers) {
  const token = readToken(headers)
  if (token) await getDb().delete(adminSessions).where(eq(adminSessions.tokenHash, tokenHash(token)))
}

export async function changeAdminPassword(user: User, currentPassword: string, newPassword: string, headers: Headers) {
  if (!user.passwordHash || !verifyPassword(currentPassword, user.passwordHash)) return false
  await getDb().update(users).set({ passwordHash: hashPassword(newPassword) }).where(eq(users.id, user.id))
  await getDb().delete(adminSessions).where(eq(adminSessions.userId, user.id))
  await logoutPasswordSession(headers)
  return true
}
