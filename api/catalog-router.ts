import { TRPCError } from '@trpc/server'
import { orderInput } from '@contracts/admin'
import { getProductUnitPrice } from '@contracts/catalog-seed'
import { createRouter, publicQuery } from './middleware'
import { getStorefront } from './queries/catalog'
import { nextNumericId, readCollection, writeCollection } from './lib/store'

const MAX_ORDERS = 1000

export const catalogRouter = createRouter({
  storefront: publicQuery.query(() => getStorefront()),
  createOrder: publicQuery.input(orderInput).mutation(async ({ input }) => {
    const catalog = await getStorefront()
    const items = input.items.map((item) => {
      const product = catalog.products.find((candidate) => candidate.id === item.productId)
      if (!product) throw new TRPCError({ code: 'NOT_FOUND', message: `Product not found: ${item.productId}` })
      const colorIndex = item.color ? product.colors.findIndex((color) => color.name === item.color) : -1
      const sizeIndex = item.size ? product.sizes.indexOf(item.size) : -1
      const name = input.language === 'he' ? product.he?.name || product.name : product.name
      const color = item.color ? (input.language === 'he' ? product.colors[colorIndex]?.nameHe || item.color : item.color) : undefined
      const size = item.size ? (input.language === 'he' ? product.sizesHe?.[sizeIndex] || item.size : item.size) : undefined
      const origin = input.origin.replace(/\/$/, '')
      return {
        productId: product.id,
        name,
        qty: item.qty,
        color,
        size,
        price: getProductUnitPrice(product, item.size),
        productUrl: `${origin}/product/${product.id}`,
        imageUrl: product.image,
      }
    })
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0)
    const orderNumber = `FR-${Date.now().toString(36).toUpperCase()}`
    const orders = await readCollection('orders')
    const now = new Date()
    orders.push({ id: nextNumericId(orders), orderNumber, language: input.language, items, total, status: 'new', createdAt: now, updatedAt: now })
    await writeCollection('orders', orders.slice(-MAX_ORDERS))
    return { orderNumber, items, total }
  }),
})
