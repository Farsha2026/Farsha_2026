import { categories as seedCategories, products as seedProducts, DEFAULT_SETTINGS, normalizeSettings, type Category, type Product, type StoreSettings } from '@contracts/catalog-seed'
import { he } from '@contracts/hebrew'
import { readCollection, writeCollection } from '../lib/store'
import { storage } from '../lib/storage'

let seeded = false

export async function ensureCatalogSeeded() {
  if (seeded) return
  const categoryRows = await readCollection('categories')
  if (!categoryRows.length) {
    await writeCollection('categories', seedCategories.map((category, index) => ({
      id: category.id,
      nameAr: category.name,
      nameHe: he[category.name] || category.name,
      descriptionAr: category.description,
      descriptionHe: he[category.description] || category.description,
      image: category.image,
      active: true,
      sortOrder: index,
      createdAt: new Date(),
      updatedAt: new Date(),
    })))
  }
  const productRows = await readCollection('products')
  if (!productRows.length) {
    await writeCollection('products', seedProducts.map((product, index) => ({
      id: product.id,
      categoryId: product.categoryId,
      nameAr: product.name,
      nameHe: he[product.name] || product.name,
      price: product.price,
      oldPrice: product.oldPrice ?? null,
      pricePrefixAr: product.pricePrefix ?? null,
      pricePrefixHe: product.pricePrefix ? he[product.pricePrefix] : null,
      image: product.image,
      hover: product.hover,
      gallery: product.gallery,
      badgeAr: product.badge ?? null,
      badgeHe: product.badge ? he[product.badge] : null,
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
      outOfStock: false,
      featured: index < 4,
      sortOrder: index,
      createdAt: new Date(),
      updatedAt: new Date(),
    })))
  }
  const settingRows = await readCollection('settings')
  if (!settingRows.some((row) => row.key === 'store')) {
    await writeCollection('settings', [...settingRows, { key: 'store', value: DEFAULT_SETTINGS, updatedAt: new Date() }])
  }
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
  const [categoryRows, productRows, discountRows, settingRows] = await Promise.all([
    readCollection('categories'),
    readCollection('products'),
    readCollection('discounts'),
    readCollection('settings'),
  ])
  const activeCategories = categoryRows.filter((category) => category.active).sort((a, b) => a.sortOrder - b.sortOrder)
  const activeProducts = productRows.filter((product) => product.active).sort((a, b) => a.sortOrder - b.sortOrder)
  const now = new Date()
  const activeDiscounts = discountRows.filter((discount) => discount.active && (!discount.startsAt || new Date(discount.startsAt) <= now) && (!discount.endsAt || new Date(discount.endsAt) > now))

  const categoryMap = new Map(activeCategories.map((category) => [category.id, category]))
  const mappedProducts: Product[] = activeProducts.map((product) => {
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
      discountPercent: percent || undefined,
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
      outOfStock: product.outOfStock ?? false,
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

  const mappedCategories: Category[] = activeCategories.map((category) => ({
    id: category.id,
    name: category.nameAr,
    description: category.descriptionAr,
    image: category.image,
    active: category.active,
    sortOrder: category.sortOrder,
    he: { name: category.nameHe, description: category.descriptionHe },
  }))
  const storeSettings = normalizeSettings(settingRows.find((row) => row.key === 'store')?.value)
  const imageValues = [
    ...mappedCategories.map((category) => category.image),
    ...mappedProducts.flatMap((product) => [product.image, product.hover, ...product.gallery]),
    ...storeSettings.hero.map((hero) => hero.image),
    storeSettings.about.heroImage,
    storeSettings.about.showroomImage,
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
  storeSettings.about.heroImage = resolve(storeSettings.about.heroImage)
  storeSettings.about.showroomImage = resolve(storeSettings.about.showroomImage)

  return { categories: mappedCategories, products: mappedProducts, settings: storeSettings }
}
