import { and, asc, eq, gt, isNull, lt, or } from 'drizzle-orm'
import { categories, discounts, products, settings } from '@db/schema'
import { categories as seedCategories, products as seedProducts, DEFAULT_SETTINGS, normalizeSettings, type Category, type Product, type StoreSettings } from '@contracts/catalog-seed'
import { he } from '@contracts/hebrew'
import { getDb } from './connection'
import { storage } from '../lib/storage'

let seeded = false

export async function ensureCatalogSeeded() {
  if (seeded) return
  const db = getDb()
  const [existingCategory] = await db.select({ id: categories.id }).from(categories).limit(1)
  if (!existingCategory) {
    await db.insert(categories).values(seedCategories.map((category, index) => ({
      id: category.id,
      nameAr: category.name,
      nameHe: he[category.name] || category.name,
      descriptionAr: category.description,
      descriptionHe: he[category.description] || category.description,
      image: category.image,
      active: true,
      sortOrder: index,
    })))
  }
  const [existingProduct] = await db.select({ id: products.id }).from(products).limit(1)
  if (!existingProduct) {
    await db.insert(products).values(seedProducts.map((product, index) => ({
      id: product.id,
      categoryId: product.categoryId,
      nameAr: product.name,
      nameHe: he[product.name] || product.name,
      price: product.price,
      oldPrice: product.oldPrice,
      pricePrefixAr: product.pricePrefix,
      pricePrefixHe: product.pricePrefix ? he[product.pricePrefix] : undefined,
      image: product.image,
      hover: product.hover,
      gallery: product.gallery,
      badgeAr: product.badge,
      badgeHe: product.badge ? he[product.badge] : undefined,
      rating: product.rating,
      reviews: product.reviews,
      descriptionAr: product.description,
      descriptionHe: he[product.description] || product.description,
      colors: product.colors.map((color) => ({ ...color, nameHe: he[color.name] || color.name })),
      hideColorOption: product.hideColorOption ?? false,
      deliveryIncluded: product.deliveryIncluded ?? true,
      sizes: product.sizes,
      sizesHe: product.sizes.map((size) => he[size] || size),
      sizeVariants: product.sizes.map((size) => ({
        nameAr: size,
        nameHe: he[size] || size,
        price: product.price,
      })),
      dimensionsAr: product.dimensions,
      dimensionsHe: he[product.dimensions] || product.dimensions,
      materialsAr: product.materials,
      materialsHe: he[product.materials] || product.materials,
      sku: product.sku,
      careAr: product.care,
      careHe: he[product.care] || product.care,
      deliveryAr: product.delivery,
      deliveryHe: he[product.delivery] || product.delivery,
      active: true,
      featured: index < 4,
      sortOrder: index,
    })))
  }
  const existingSettings = await db.query.settings.findFirst({ where: eq(settings.key, 'store') })
  if (!existingSettings) await db.insert(settings).values({ key: 'store', value: DEFAULT_SETTINGS })
  seeded = true
}

function isStorageKey(value: string) {
  return Boolean(value) && !value.startsWith('/') && !value.startsWith('http://') && !value.startsWith('https://')
}

async function resolveImageMap(values: string[]) {
  const keys = [...new Set(values.filter(isStorageKey))]
  if (!keys.length) return new Map<string, string>()
  const urls: { key: string; url: string }[] = []
  for (let index = 0; index < keys.length; index += 100) {
    const batch = await storage.getPresignedUrls({ keys: keys.slice(index, index + 100) })
    urls.push(...batch.urls)
  }
  return new Map(urls.map((item) => [item.key, item.url]))
}

export async function getStorefront(): Promise<{ categories: Category[]; products: Product[]; settings: StoreSettings }> {
  await ensureCatalogSeeded()
  const db = getDb()
  const [categoryRows, productRows, discountRows, settingRow] = await Promise.all([
    db.select().from(categories).where(eq(categories.active, true)).orderBy(asc(categories.sortOrder)),
    db.select().from(products).where(eq(products.active, true)).orderBy(asc(products.sortOrder)),
    db.select().from(discounts).where(and(
      eq(discounts.active, true),
      or(isNull(discounts.startsAt), lt(discounts.startsAt, new Date())),
      or(isNull(discounts.endsAt), gt(discounts.endsAt, new Date())),
    )),
    db.query.settings.findFirst({ where: eq(settings.key, 'store') }),
  ])

  const categoryMap = new Map(categoryRows.map((category) => [category.id, category]))
  const now = new Date()
  const activeDiscounts = discountRows.filter((discount) => (!discount.startsAt || discount.startsAt <= now) && (!discount.endsAt || discount.endsAt > now))
  const mappedProducts: Product[] = productRows.map((product) => {
    const category = categoryMap.get(product.categoryId)
    const applicable = activeDiscounts.filter((discount) => discount.scope === 'all' || (discount.scope === 'category' && discount.categoryId === product.categoryId) || (discount.scope === 'product' && discount.productId === product.id))
    const percent = applicable.reduce((max, discount) => Math.max(max, discount.percent), 0)
    const price = percent ? Math.max(0, Math.round(product.price * (100 - percent) / 100)) : product.price
    const oldPrice = percent ? Math.max(product.oldPrice || 0, product.price) : product.oldPrice
    const sizeVariants = (product.sizeVariants?.length ? product.sizeVariants : product.sizes.map((size, index) => ({
      nameAr: size,
      nameHe: product.sizesHe[index] || size,
      price: product.price,
    }))).map((variant) => ({
      ...variant,
      price: percent ? Math.max(0, Math.round(variant.price * (100 - percent) / 100)) : variant.price,
    }))
    return {
      id: product.id,
      name: product.nameAr,
      category: category?.nameAr || product.categoryId,
      categoryId: product.categoryId,
      price,
      oldPrice: oldPrice || undefined,
      pricePrefix: product.pricePrefixAr || undefined,
      image: product.image,
      hover: product.hover,
      gallery: product.gallery,
      badge: product.badgeAr || undefined,
      rating: product.rating,
      reviews: product.reviews,
      description: product.descriptionAr,
      colors: product.colors,
      hideColorOption: product.hideColorOption,
      deliveryIncluded: product.deliveryIncluded,
      sizes: product.sizes,
      sizesHe: product.sizesHe,
      sizeVariants,
      dimensions: product.dimensionsAr,
      materials: product.materialsAr,
      sku: product.sku,
      care: product.careAr,
      delivery: product.deliveryAr,
      active: product.active,
      featured: product.featured,
      sortOrder: product.sortOrder,
      he: {
        name: product.nameHe,
        category: category?.nameHe || product.categoryId,
        pricePrefix: product.pricePrefixHe || undefined,
        badge: product.badgeHe || undefined,
        description: product.descriptionHe,
        dimensions: product.dimensionsHe,
        materials: product.materialsHe,
        care: product.careHe,
        delivery: product.deliveryHe,
      },
    }
  })

  const mappedCategories: Category[] = categoryRows.map((category) => ({
    id: category.id,
    name: category.nameAr,
    description: category.descriptionAr,
    image: category.image,
    active: category.active,
    sortOrder: category.sortOrder,
    he: { name: category.nameHe, description: category.descriptionHe },
  }))
  const storeSettings = normalizeSettings(settingRow?.value)
  const imageValues = [
    ...mappedCategories.map((category) => category.image),
    ...mappedProducts.flatMap((product) => [product.image, product.hover, ...product.gallery]),
    ...storeSettings.hero.map((hero) => hero.image),
  ]
  const urls = await resolveImageMap(imageValues)
  const resolve = (value: string) => urls.get(value) || value
  mappedCategories.forEach((category) => { category.image = resolve(category.image) })
  mappedProducts.forEach((product) => {
    product.image = resolve(product.image)
    product.hover = resolve(product.hover)
    product.gallery = product.gallery.map(resolve)
  })
  storeSettings.hero.forEach((hero) => { hero.image = resolve(hero.image) })

  return { categories: mappedCategories, products: mappedProducts, settings: storeSettings }
}
