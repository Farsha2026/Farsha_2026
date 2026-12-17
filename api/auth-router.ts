import * as cookie from 'cookie'
import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { Session } from '@contracts/constants'
import { getSessionCookieOptions } from './lib/cookies'
import { createRouter, adminQuery, publicQuery } from './middleware'
import { changeAdminPassword, loginWithPassword, logoutPasswordSession, toPublicUser } from './password-auth'

export const authRouter = createRouter({
  me: publicQuery.query((opts) => opts.ctx.user ? toPublicUser(opts.ctx.user) : null),
  login: publicQuery.input(z.object({ username: z.string().trim().min(1).max(80), password: z.string().min(1).max(200) })).mutation(async ({ ctx, input }) => {
    try {
      const result = await loginWithPassword(input.username, input.password, ctx.req.headers)
      if (!result) throw new TRPCError({ code: 'UNAUTHORIZED', message: 'اسم المستخدم أو كلمة المرور غير صحيحة' })
      const opts = getSessionCookieOptions(ctx.req.headers)
      ctx.resHeaders.append('set-cookie', cookie.serialize(Session.cookieName, result.token, {
        httpOnly: true,
        path: '/',
        sameSite: opts.sameSite?.toLowerCase() as 'lax' | 'none',
        secure: opts.secure,
        maxAge: Math.floor((result.expiresAt.getTime() - Date.now()) / 1000),
      }))
      return { user: toPublicUser(result.user), expiresAt: result.expiresAt }
    } catch (error) {
      if (error instanceof Error && error.message === 'RATE_LIMITED') throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'محاولات كثيرة. حاول مرة أخرى بعد 15 دقيقة.' })
      throw error
    }
  }),
  logout: publicQuery.mutation(async ({ ctx }) => {
    await logoutPasswordSession(ctx.req.headers)
    const opts = getSessionCookieOptions(ctx.req.headers)
    ctx.resHeaders.append('set-cookie', cookie.serialize(Session.cookieName, '', {
      httpOnly: true,
      path: '/',
      sameSite: opts.sameSite?.toLowerCase() as 'lax' | 'none',
      secure: opts.secure,
      maxAge: 0,
    }))
    return { success: true }
  }),
  changePassword: adminQuery.input(z.object({ currentPassword: z.string().min(1).max(200), newPassword: z.string().min(10).max(200).regex(/[A-Za-z\u0600-\u06FF0-9]/, 'كلمة المرور يجب أن تتضمن أحرفاً أو أرقاماً') })).mutation(async ({ ctx, input }) => {
    const changed = await changeAdminPassword(ctx.user, input.currentPassword, input.newPassword, ctx.req.headers)
    if (!changed) throw new TRPCError({ code: 'UNAUTHORIZED', message: 'كلمة المرور الحالية غير صحيحة' })
    const opts = getSessionCookieOptions(ctx.req.headers)
    ctx.resHeaders.append('set-cookie', cookie.serialize(Session.cookieName, '', { httpOnly: true, path: '/', sameSite: opts.sameSite?.toLowerCase() as 'lax' | 'none', secure: opts.secure, maxAge: 0 }))
    return { success: true }
  }),
})
