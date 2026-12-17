import { z } from 'zod'
import { desc, eq } from 'drizzle-orm'
import { TRPCError } from '@trpc/server'
import { files } from '@db/schema'
import { createRouter, adminQuery } from './middleware'
import { storage } from './lib/storage'
import { getDb } from './queries/connection'

export const storageRouter = createRouter({
  upload: adminQuery.input(z.object({
    name: z.string().trim().min(1).max(240),
    contentBase64: z.string().max(20000000),
    contentType: z.string().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const bytes = Uint8Array.from(Buffer.from(input.contentBase64, 'base64'))
    if (!bytes.length || bytes.length > 12 * 1024 * 1024) throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'الصورة يجب أن تكون أصغر من 12MB' })
    const safeName = input.name.replace(/[^\w.\-\u0600-\u06FF]+/g, '-')
    const saved = await storage.uploadFile({ fileContent: bytes, fileName: `products/${Date.now()}-${safeName}`, contentType: input.contentType })
    await getDb().insert(files).values({ key: saved.key, ownerId: ctx.user.id, name: saved.fileName, size: saved.size })
    return { key: saved.key, size: saved.size }
  }),
  url: adminQuery.input(z.object({ key: z.string().max(512) })).query(async ({ input }) => ({ url: (await storage.getPresignedUrl({ key: input.key })).url })),
  list: adminQuery.query(async () => getDb().select().from(files).orderBy(desc(files.createdAt)).limit(200)),
  remove: adminQuery.input(z.object({ key: z.string().max(512) })).mutation(async ({ ctx, input }) => {
    const row = await getDb().query.files.findFirst({ where: eq(files.key, input.key) })
    if (!row || row.ownerId !== ctx.user.id) throw new TRPCError({ code: 'FORBIDDEN' })
    await getDb().delete(files).where(eq(files.key, input.key))
    return { ok: await storage.deleteFile({ fileKey: input.key }) }
  }),
})
