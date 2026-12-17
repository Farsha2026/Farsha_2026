import { TRPCError } from '@trpc/server'
import { categoryInput, discountInput, productInput, settingsInput } from '@contracts/admin'
import { normalizeSettings } from '@contracts/catalog-seed'
import { createRouter, adminQuery } from './middleware'
import { ensureCatalogSeeded } from './queries/catalog'
import { nextNumericId, readCollection, writeCollection } from './lib/store'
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
    const [productRows, categoryRows, discountRows, orderRows] = await Promise.all([
      readCollection('products'), readCollection('categories'), readCollection('discounts'), readCollection('orders'),
    ])
    const recent = [...orderRows].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 8)
    return {
      products: productRows.length,
      activeProducts: productRows.filter((product) => product.active).length,
      categories: categoryRows.length,
      activeDiscounts: discountRows.filter((discount) => discount.active).length,
      newOrders: orderRows.filter((order) => order.status === 'new').length,
      recentOrders: recent,
    }
  }),
  products: adminQuery.query(async () => {
    await ensureCatalogSeeded()
    const rows = await readCollection('products')
    return [...rows].sort((a, b) => a.sortOrder - b.sortOrder)
  }),
  categories: adminQuery.query(async () => {
    await ensureCatalogSeeded()
    const [categoryRows, productRows] = await Promise.all([readCollection('categories'), readCollection('products')])
    return [...categoryRows].sort((a, b) => a.sortOrder - b.sortOrder).map((category) => ({
      ...category,
      productCount: productRows.filter((product) => product.categoryId === category.id).length,
    }))
  }),
  reorderProducts: adminQuery.input(z.object({ ids: z.array(z.string().trim().min(1).max(64)).min(1).max(1000) })).mutation(async ({ input }) => {
    const rows = await readCollection('products')
    const orderMap = new Map(input.ids.map((id, index) => [id, index]))
    const updated = rows.map((row) => orderMap.has(row.id) ? { ...row, sortOrder: orderMap.get(row.id)!, updatedAt: new Date() } : row)
    await writeCollection('products', updated)
    return { ok: true }
  }),
  reorderCategories: adminQuery.input(z.object({ ids: z.array(z.string().trim().min(1).max(64)).min(1).max(1000) })).mutation(async ({ input }) => {
    const rows = await readCollection('categories')
    const orderMap = new Map(input.ids.map((id, index) => [id, index]))
    const updated = rows.map((row) => orderMap.has(row.id) ? { ...row, sortOrder: orderMap.get(row.id)!, updatedAt: new Date() } : row)
    await writeCollection('categories', updated)
    return { ok: true }
  }),
  translateHebrew: adminQuery.input(z.object({ texts: z.array(z.string().trim().min(1).max(5000)).min(1).max(10) })).mutation(async ({ input }) => {
    try {
      return { texts: await Promise.all(input.texts.map((text) => translateHebrewText(text))) }
    } catch {
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'تعذر إتمام الترجمة الآن. حاول مرة أخرى بعد قليل.' })
    }
  }),
  discounts: adminQuery.query(async () => {
    const rows = await readCollection('discounts')
    return [...rows].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
  }),
  orders: adminQuery.query(async () => {
    const rows = await readCollection('orders')
    return [...rows].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 250)
  }),
  settings: adminQuery.query(async () => {
    await ensureCatalogSeeded()
    const rows = await readCollection('settings')
    return normalizeSettings(rows.find((row) => row.key === 'store')?.value)
  }),
  upsertProduct: adminQuery.input(productInput).mutation(async ({ input }) => {
    const { id, ...values } = input
    const productId = id || `product-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
    const sku = values.sku?.trim() || `FR-${productId.replace(/^product-/, '').toUpperCase()}`
    const rows = await readCollection('products')
    const index = rows.findIndex((row) => row.id === productId)
    const now = new Date()
    if (index >= 0) {
      rows[index] = { ...rows[index], ...values, sku, id: productId, updatedAt: now }
    } else {
      rows.push({ ...values, sku, id: productId, createdAt: now, updatedAt: now } as typeof rows[number])
    }
    await writeCollection('products', rows)
    return { id: productId }
  }),
  deleteProduct: adminQuery.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
    const rows = await readCollection('products')
    await writeCollection('products', rows.filter((row) => row.id !== input.id))
    return { ok: true }
  }),
  upsertCategory: adminQuery.input(categoryInput).mutation(async ({ input }) => {
    const { id, ...values } = input
    const categoryId = id || `category-${Date.now().toString(36)}`
    const rows = await readCollection('categories')
    const index = rows.findIndex((row) => row.id === categoryId)
    const now = new Date()
    if (index >= 0) {
      rows[index] = { ...rows[index], ...values, id: categoryId, updatedAt: now }
    } else {
      rows.push({ ...values, id: categoryId, createdAt: now, updatedAt: now } as typeof rows[number])
    }
    await writeCollection('categories', rows)
    return { id: categoryId }
  }),
  deleteCategory: adminQuery.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
    const productRows = await readCollection('products')
    if (productRows.some((row) => row.categoryId === input.id)) {
      throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'انقل المنتجات من هذا القسم قبل حذفه' })
    }
    const rows = await readCollection('categories')
    await writeCollection('categories', rows.filter((row) => row.id !== input.id))
    return { ok: true }
  }),
  upsertDiscount: adminQuery.input(discountInput).mutation(async ({ input }) => {
    const { id, ...values } = input
    const rows = await readCollection('discounts')
    const now = new Date()
    if (id) {
      const index = rows.findIndex((row) => row.id === id)
      if (index >= 0) rows[index] = { ...rows[index], ...values, id, updatedAt: now }
    } else {
      rows.push({ ...values, id: nextNumericId(rows), createdAt: now, updatedAt: now } as unknown as typeof rows[number])
    }
    await writeCollection('discounts', rows)
    return { ok: true }
  }),
  deleteDiscount: adminQuery.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input }) => {
    const rows = await readCollection('discounts')
    await writeCollection('discounts', rows.filter((row) => row.id !== input.id))
    return { ok: true }
  }),
  updateOrderStatus: adminQuery.input(z.object({ id: z.number().int().positive(), status: z.enum(['new', 'contacted', 'completed', 'cancelled']) })).mutation(async ({ input }) => {
    const rows = await readCollection('orders')
    const index = rows.findIndex((row) => row.id === input.id)
    if (index >= 0) rows[index] = { ...rows[index], status: input.status, updatedAt: new Date() }
    await writeCollection('orders', rows)
    return { ok: true }
  }),
  deleteOrder: adminQuery.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input }) => {
    const rows = await readCollection('orders')
    await writeCollection('orders', rows.filter((row) => row.id !== input.id))
    return { ok: true }
  }),
  backup: adminQuery.query(async () => {
    const [categories, products, discounts, settings, orders] = await Promise.all([
      readCollection('categories'),
      readCollection('products'),
      readCollection('discounts'),
      readCollection('settings'),
      readCollection('orders'),
    ])
    return { exportedAt: new Date().toISOString(), categories, products, discounts, settings, orders }
  }),
  updateSettings: adminQuery.input(settingsInput).mutation(async ({ input }) => {
    const rows = await readCollection('settings')
    const index = rows.findIndex((row) => row.key === 'store')
    if (index >= 0) rows[index] = { ...rows[index], value: input, updatedAt: new Date() }
    else rows.push({ key: 'store', value: input, updatedAt: new Date() })
    await writeCollection('settings', rows)
    return { ok: true }
  }),
})
