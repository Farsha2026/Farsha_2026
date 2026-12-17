import { asc, desc, eq } from 'drizzle-orm'
import { TRPCError } from '@trpc/server'
import { categories, discounts, orderRequests, products, settings } from '@db/schema'
import { categoryInput, discountInput, productInput, settingsInput } from '@contracts/admin'
import { normalizeSettings } from '@contracts/catalog-seed'
import { createRouter, adminQuery } from './middleware'
import { ensureCatalogSeeded } from './queries/catalog'
import { getDb } from './queries/connection'
import { z } from 'zod'

async function translateWithGoogle(text: string) {
  const url = new URL('https://translate.googleapis.com/translate_a/single')
  url.searchParams.set('client', 'gtx')
  url.searchParams.set('sl', 'he')
  url.searchParams.set('tl', 'ar')
  url.searchParams.set('dt', 't')
  url.searchParams.set('q', text)
  const response = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0' } })
  if (!response.ok) throw new Error('Translation service unavailable')
  const payload = await response.json() as unknown
  if (!Array.isArray(payload) || !Array.isArray(payload[0])) throw new Error('Unexpected translation response')
  const translated = payload[0].map((part: unknown) => Array.isArray(part) && typeof part[0] === 'string' ? part[0] : '').join('').trim()
  if (!translated) throw new Error('Empty translation response')
  return translated
}

async function translateWithMyMemory(text: string) {
  const url = new URL('https://api.mymemory.translated.net/get')
  url.searchParams.set('q', text)
  url.searchParams.set('langpair', 'he|ar')
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error('Fallback translation service unavailable')
  const payload = await response.json() as { responseData?: { translatedText?: string }; quotaFinished?: boolean }
  const translated = payload.responseData?.translatedText?.trim()
  if (payload.quotaFinished || !translated) throw new Error('Fallback translation unavailable')
  return translated
}

async function translateHebrewText(text: string) {
  try {
    return await translateWithGoogle(text)
  } catch {
    return translateWithMyMemory(text)
  }
}

export const adminRouter = createRouter({
  overview: adminQuery.query(async () => {
    await ensureCatalogSeeded()
    const db = getDb()
    const [productRows, categoryRows, discountRows, orderRows] = await Promise.all([
      db.select().from(products), db.select().from(categories), db.select().from(discounts), db.select().from(orderRequests).orderBy(desc(orderRequests.createdAt)).limit(8),
    ])
    return {
      products: productRows.length,
      activeProducts: productRows.filter((product) => product.active).length,
      categories: categoryRows.length,
      activeDiscounts: discountRows.filter((discount) => discount.active).length,
      newOrders: orderRows.filter((order) => order.status === 'new').length,
      recentOrders: orderRows,
    }
  }),
  products: adminQuery.query(async () => { await ensureCatalogSeeded(); return getDb().select().from(products).orderBy(asc(products.sortOrder)) }),
  categories: adminQuery.query(async () => {
    await ensureCatalogSeeded()
    const db = getDb()
    const [categoryRows, productRows] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.sortOrder)),
      db.select({ categoryId: products.categoryId }).from(products),
    ])
    return categoryRows.map((category) => ({
      ...category,
      productCount: productRows.filter((product) => product.categoryId === category.id).length,
    }))
  }),
  reorderProducts: adminQuery.input(z.object({ ids: z.array(z.string().trim().min(1).max(64)).min(1).max(1000) })).mutation(async ({ input }) => {
    await getDb().transaction(async (tx) => {
      for (const [index, id] of input.ids.entries()) await tx.update(products).set({ sortOrder: index }).where(eq(products.id, id))
    })
    return { ok: true }
  }),
  reorderCategories: adminQuery.input(z.object({ ids: z.array(z.string().trim().min(1).max(64)).min(1).max(1000) })).mutation(async ({ input }) => {
    await getDb().transaction(async (tx) => {
      for (const [index, id] of input.ids.entries()) await tx.update(categories).set({ sortOrder: index }).where(eq(categories.id, id))
    })
    return { ok: true }
  }),
  translateHebrew: adminQuery.input(z.object({ texts: z.array(z.string().trim().min(1).max(5000)).min(1).max(10) })).mutation(async ({ input }) => {
    try {
      return { texts: await Promise.all(input.texts.map((text) => translateHebrewText(text))) }
    } catch {
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'تعذر إتمام الترجمة الآن. حاول مرة أخرى بعد قليل.' })
    }
  }),
  discounts: adminQuery.query(async () => getDb().select().from(discounts).orderBy(desc(discounts.createdAt))),
  orders: adminQuery.query(async () => getDb().select().from(orderRequests).orderBy(desc(orderRequests.createdAt)).limit(250)),
  settings: adminQuery.query(async () => {
    await ensureCatalogSeeded()
    const row = await getDb().query.settings.findFirst({ where: eq(settings.key, 'store') })
    return normalizeSettings(row?.value)
  }),
  upsertProduct: adminQuery.input(productInput).mutation(async ({ input }) => {
    const { id, ...values } = input
    const productId = id || `product-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
    const sku = values.sku?.trim() || `FR-${productId.replace(/^product-/, '').toUpperCase()}`
    if (id) await getDb().update(products).set({ ...values, sku }).where(eq(products.id, id))
    else await getDb().insert(products).values({ ...values, sku, id: productId })
    return { id: productId }
  }),
  deleteProduct: adminQuery.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
    await getDb().delete(products).where(eq(products.id, input.id))
    return { ok: true }
  }),
  upsertCategory: adminQuery.input(categoryInput).mutation(async ({ input }) => {
    const { id, ...values } = input
    const categoryId = id || `category-${Date.now().toString(36)}`
    if (id) await getDb().update(categories).set(values).where(eq(categories.id, id))
    else await getDb().insert(categories).values({ ...values, id: categoryId })
    return { id: categoryId }
  }),
  deleteCategory: adminQuery.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
    const [linked] = await getDb().select({ id: products.id }).from(products).where(eq(products.categoryId, input.id)).limit(1)
    if (linked) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'انقل المنتجات من هذا القسم قبل حذفه' })
    await getDb().delete(categories).where(eq(categories.id, input.id))
    return { ok: true }
  }),
  upsertDiscount: adminQuery.input(discountInput).mutation(async ({ input }) => {
    const { id, ...values } = input
    if (id) await getDb().update(discounts).set(values).where(eq(discounts.id, id))
    else await getDb().insert(discounts).values(values)
    return { ok: true }
  }),
  deleteDiscount: adminQuery.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input }) => {
    await getDb().delete(discounts).where(eq(discounts.id, input.id))
    return { ok: true }
  }),
  updateOrderStatus: adminQuery.input(z.object({ id: z.number().int().positive(), status: z.enum(['new', 'contacted', 'completed', 'cancelled']) })).mutation(async ({ input }) => {
    await getDb().update(orderRequests).set({ status: input.status }).where(eq(orderRequests.id, input.id))
    return { ok: true }
  }),
  updateSettings: adminQuery.input(settingsInput).mutation(async ({ input }) => {
    await getDb().insert(settings).values({ key: 'store', value: input }).onDuplicateKeyUpdate({ set: { value: input } })
    return { ok: true }
  }),
})
