import { createHash, randomUUID } from 'node:crypto'
import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { ratingModerationInput, ratingSubmissionInput } from '@contracts/ratings'
import { adminQuery, createRouter, publicQuery } from './middleware'
import { readCollection, writeCollection } from './lib/store'

const ONE_DAY_MS = 24 * 60 * 60 * 1000
const TEN_MINUTES_MS = 10 * 60 * 1000
const MAX_RATINGS = 5000

function authorKey(req: Request) {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const ip = req.headers.get('x-nf-client-connection-ip') || forwarded || 'unknown'
  const agent = req.headers.get('user-agent') || 'unknown'
  return createHash('sha256').update(`farsha-rating-v1:${ip}:${agent}`).digest('hex')
}

export const ratingsRouter = createRouter({
  product: publicQuery.input(z.object({ productId: z.string().trim().min(1).max(64) })).query(async ({ input }) => {
    const rows = await readCollection('ratings')
    const approved = rows.filter((row) => row.productId === input.productId && row.status === 'approved')
    const average = approved.length ? Math.round((approved.reduce((sum, row) => sum + row.rating, 0) / approved.length) * 10) / 10 : 0
    return {
      summary: { average, count: approved.length },
      reviews: approved.filter((row) => row.comment).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 20).map((row) => ({
        id: row.id,
        rating: row.rating,
        comment: row.comment,
        createdAt: row.createdAt,
      })),
    }
  }),
  submit: publicQuery.input(ratingSubmissionInput).mutation(async ({ input, ctx }) => {
    if (input.website) return { ok: true }
    const products = await readCollection('products')
    const product = products.find((row) => row.id === input.productId && row.active)
    if (!product) throw new TRPCError({ code: 'NOT_FOUND', message: 'RATING_PRODUCT_NOT_FOUND' })

    const rows = await readCollection('ratings')
    const now = new Date()
    const key = authorKey(ctx.req)
    if (rows.some((row) => row.productId === input.productId && row.authorKey === key && now.getTime() - new Date(row.createdAt).getTime() < ONE_DAY_MS)) {
      throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'RATING_DUPLICATE' })
    }
    const recent = rows.filter((row) => row.authorKey === key && now.getTime() - new Date(row.createdAt).getTime() < TEN_MINUTES_MS)
    if (recent.length >= 5) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'RATING_LIMIT' })

    rows.push({
      id: randomUUID(), productId: input.productId, rating: input.rating, comment: input.comment,
      status: 'pending', authorKey: key, createdAt: now, updatedAt: now,
    })
    await writeCollection('ratings', rows.slice(-MAX_RATINGS))
    return { ok: true }
  }),
  list: adminQuery.query(async () => {
    const [rows, products] = await Promise.all([readCollection('ratings'), readCollection('products')])
    const productMap = new Map(products.map((product) => [product.id, product]))
    const priority = { pending: 0, approved: 1, rejected: 2 }
    return [...rows].sort((a, b) => priority[a.status] - priority[b.status] || +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 1000).map((row) => ({
      id: row.id,
      productId: row.productId,
      productName: productMap.get(row.productId)?.nameAr || row.productId,
      rating: row.rating,
      comment: row.comment,
      status: row.status,
      createdAt: row.createdAt,
    }))
  }),
  moderate: adminQuery.input(ratingModerationInput).mutation(async ({ input }) => {
    const rows = await readCollection('ratings')
    const index = rows.findIndex((row) => row.id === input.id)
    if (index < 0) throw new TRPCError({ code: 'NOT_FOUND', message: 'RATING_NOT_FOUND' })
    rows[index] = { ...rows[index], status: input.status, updatedAt: new Date() }
    await writeCollection('ratings', rows)
    return { ok: true, productId: rows[index].productId }
  }),
})
