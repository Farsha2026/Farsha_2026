import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import * as cookie from 'cookie'
import { Session } from '@contracts/constants'
import type { User } from '@db/schema'
import { nextNumericId, readCollection, writeCollection } from './lib/store'

const INITIAL_PASSWORD_HASH = '4fe49f042a736edfbdf814c40dd691f2:e8e3ba222636d28a31328bbe6fa6ddd65c63262620b38093f88ab0b7e99272214c39257dc98a912af373a7236e750c95929c315e432e0f01c3fb16e3844c1664'
const SESSION_DAYS = 7
const attempts = new Map<string, { count: number; resetAt: number }>()

export function toPublicUser(user: User) {
  return { id: user.id, unionId: user.unionId, name: user.name, email: user.email, avatar: user.avatar, role: user.role, createdAt: user.createdAt, updatedAt: user.updatedAt, lastSignInAt: user.lastSignInAt }
}

export async function ensurePasswordAdmin(): Promise<User> {
  const users = await readCollection('users')
  const existing = users.find((user) => user.unionId === 'admin')
  if (existing) return existing
  const now = new Date()
  const user = {
    id: nextNumericId(users),
    unionId: 'admin',
    name: 'مدير المتجر',
    email: null,
    avatar: null,
    passwordHash: INITIAL_PASSWORD_HASH,
    role: 'admin' as const,
    createdAt: now,
    updatedAt: now,
    lastSignInAt: now,
  }
  await writeCollection('users', [...users, user])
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
  const sessions = await readCollection('sessions')
  const session = sessions.find((item) => item.tokenHash === tokenHash(token) && new Date(item.expiresAt) > new Date())
  if (!session) return undefined
  const users = await readCollection('users')
  return users.find((user) => user.id === session.userId && user.role === 'admin')
}

export async function loginWithPassword(username: string, password: string, headers: Headers) {
  await ensurePasswordAdmin()
  const ip = headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const key = `${username.toLowerCase()}:${ip}`
  const attempt = attempts.get(key)
  if (attempt && attempt.count >= 5 && attempt.resetAt > Date.now()) throw new Error('RATE_LIMITED')
  const users = await readCollection('users')
  const user = users.find((item) => item.unionId === username.toLowerCase() && item.role === 'admin')
  if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
    const current = attempt?.resetAt && attempt.resetAt > Date.now() ? attempt : { count: 0, resetAt: Date.now() + 15 * 60 * 1000 }
    attempts.set(key, { count: current.count + 1, resetAt: current.resetAt })
    return null
  }
  attempts.delete(key)
  const token = randomBytes(36).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  const sessions = await readCollection('sessions')
  // Single active session per admin: signing in on a new device invalidates
  // every other session belonging to this user.
  const active = sessions.filter((session) => new Date(session.expiresAt) > new Date() && session.userId !== user.id)
  const now = new Date()
  active.push({ id: nextNumericId(active), tokenHash: tokenHash(token), userId: user.id, expiresAt, createdAt: now })
  await writeCollection('sessions', active)
  await writeCollection('users', users.map((item) => item.id === user.id ? { ...item, lastSignInAt: now } : item))
  return { user, token, expiresAt }
}

export async function logoutPasswordSession(headers: Headers) {
  const token = readToken(headers)
  if (!token) return
  const sessions = await readCollection('sessions')
  await writeCollection('sessions', sessions.filter((session) => session.tokenHash !== tokenHash(token)))
}

export async function changeAdminPassword(user: User, currentPassword: string, newPassword: string, headers: Headers) {
  if (!user.passwordHash || !verifyPassword(currentPassword, user.passwordHash)) return false
  const users = await readCollection('users')
  await writeCollection('users', users.map((item) => item.id === user.id ? { ...item, passwordHash: hashPassword(newPassword), updatedAt: new Date() } : item))
  const sessions = await readCollection('sessions')
  await writeCollection('sessions', sessions.filter((session) => session.userId !== user.id))
  await logoutPasswordSession(headers)
  return true
}
