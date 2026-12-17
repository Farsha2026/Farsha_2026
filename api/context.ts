import type { FetchCreateContextFnOptions } from '@trpc/server/adapters/fetch'
import type { User } from '@db/schema'
import { authenticateRequest } from './kimi/auth'
import { authenticatePasswordRequest } from './password-auth'

export type TrpcContext = {
  req: Request
  resHeaders: Headers
  user?: User
}

export async function createContext(opts: FetchCreateContextFnOptions): Promise<TrpcContext> {
  const ctx: TrpcContext = { req: opts.req, resHeaders: opts.resHeaders }
  try {
    ctx.user = await authenticatePasswordRequest(opts.req.headers)
  } catch {
    // Password authentication is optional here.
  }
  if (!ctx.user) {
    try {
      ctx.user = await authenticateRequest(opts.req.headers)
    } catch {
      // Legacy OAuth authentication is optional here.
    }
  }
  return ctx
}
