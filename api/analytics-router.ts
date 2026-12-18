import { z } from 'zod'
import { createRouter, publicQuery, adminQuery } from './middleware'
import { readCollection, writeCollection } from './lib/store'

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

const KEEP_DAYS = 120

const trackInput = z.object({
  event: z.enum(['pageview', 'product', 'whatsapp']),
  path: z.string().trim().min(1).max(300),
  productId: z.string().trim().max(64).optional(),
  ref: z.string().trim().max(120).optional(),
  lang: z.enum(['ar', 'he']).optional(),
})

function blankDay(date: string): AnalyticsDayRow {
  return { date, views: 0, whatsapp: 0, products: {}, pages: {}, devices: {}, refs: {}, langs: {} }
}

function bump(map: Record<string, number>, key: string, cap = 400) {
  const clean = key.slice(0, 120)
  if (!(clean in map) && Object.keys(map).length >= cap) return
  map[clean] = (map[clean] || 0) + 1
}

function detectDevice(ua: string): string {
  if (/iPhone|iPad/i.test(ua)) return 'iphone-ipad'
  if (/Android/i.test(ua)) return 'android'
  if (/Mobile/i.test(ua)) return 'mobile-other'
  return 'desktop'
}

function refHost(raw: string | undefined, req: Request): string {
  const source = raw || req.headers.get('referer') || ''
  if (!source) return 'direct'
  try {
    const host = new URL(source).hostname.replace(/^www\./, '')
    return host || 'direct'
  } catch { return 'direct' }
}

function sumMaps(days: AnalyticsDayRow[], pick: (d: AnalyticsDayRow) => Record<string, number>) {
  const out: Record<string, number> = {}
  for (const day of days) {
    for (const [key, value] of Object.entries(pick(day))) out[key] = (out[key] || 0) + value
  }
  return Object.entries(out).sort((a, b) => b[1] - a[1])
}

export const analyticsRouter = createRouter({
  track: publicQuery.input(trackInput).mutation(async ({ ctx, input }) => {
    const today = new Date().toISOString().slice(0, 10)
    const days = await readCollection('analytics', false)
    let day = days.find((row) => row.date === today) as AnalyticsDayRow | undefined
    if (!day) {
      day = blankDay(today)
      days.push(day)
    }
    const device = detectDevice(ctx.req.headers.get('user-agent') || '')
    if (input.event === 'pageview') {
      day.views += 1
      bump(day.pages, input.path)
      bump(day.devices, device, 10)
      bump(day.refs, refHost(input.ref, ctx.req), 100)
      if (input.lang) bump(day.langs, input.lang, 5)
    } else if (input.event === 'product' && input.productId) {
      bump(day.products, input.productId)
      bump(day.pages, input.path)
    } else if (input.event === 'whatsapp') {
      day.whatsapp += 1
      bump(day.pages, `wa:${input.path}`)
      if (input.productId) bump(day.products, `wa:${input.productId}`)
    }
    const trimmed = days.slice(-KEEP_DAYS)
    await writeCollection('analytics', trimmed)
    return { ok: true }
  }),

  stats: adminQuery.query(async () => {
    const [days, products, orders] = await Promise.all([
      readCollection('analytics', false),
      readCollection('products'),
      readCollection('orders'),
    ])
    const today = new Date().toISOString().slice(0, 10)
    const cutoff = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10)
    const last7 = days.filter((d) => d.date >= cutoff(7))
    const last30 = days.filter((d) => d.date >= cutoff(30))
    const sum = (list: AnalyticsDayRow[], key: 'views' | 'whatsapp') => list.reduce((total, d) => total + (d[key] || 0), 0)
    const nameOf = new Map(products.map((p) => [p.id, p.nameAr]))
    const productViews = sumMaps(last30, (d) => d.products)
    const topProducts = productViews
      .filter(([key]) => !key.startsWith('wa:'))
      .slice(0, 10)
      .map(([id, count]) => ({ id, name: nameOf.get(id) || id, count }))
    const topWhatsappProducts = productViews
      .filter(([key]) => key.startsWith('wa:'))
      .slice(0, 10)
      .map(([id, count]) => ({ id: id.slice(3), name: nameOf.get(id.slice(3)) || id.slice(3), count }))
    const orders30 = orders.filter((o) => new Date(o.createdAt).toISOString().slice(0, 10) >= cutoff(30)).length
    const series = days.slice(-14).map((d) => ({ date: d.date, views: d.views, whatsapp: d.whatsapp }))
    return {
      today: { views: days.find((d) => d.date === today)?.views || 0, whatsapp: days.find((d) => d.date === today)?.whatsapp || 0 },
      week: { views: sum(last7, 'views'), whatsapp: sum(last7, 'whatsapp') },
      month: { views: sum(last30, 'views'), whatsapp: sum(last30, 'whatsapp'), orders: orders30, totalOrders: orders.length },
      series,
      topProducts,
      topWhatsappProducts,
      topPages: sumMaps(last30, (d) => d.pages).filter(([k]) => !k.startsWith('wa:')).slice(0, 10).map(([path, count]) => ({ path, count })),
      devices: sumMaps(last30, (d) => d.devices).map(([device, count]) => ({ device, count })),
      refs: sumMaps(last30, (d) => d.refs).slice(0, 10).map(([host, count]) => ({ host, count })),
    }
  }),
})
