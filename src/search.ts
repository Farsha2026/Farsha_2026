import type { Product } from './data'

const normalizeSearchText = (value: string) => value
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
  .replace(/[\u0591-\u05C7]/g, '')
  .replace(/ـ/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/[ך]/g, 'כ')
  .replace(/[ם]/g, 'מ')
  .replace(/[ן]/g, 'נ')
  .replace(/[ף]/g, 'פ')
  .replace(/[ץ]/g, 'צ')
  .replace(/ؤ/g, 'و')
  .replace(/ئ/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/ى/g, 'ي')
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .trim()

const productFields = (product: Product) => ({
  name: normalizeSearchText([product.name, product.he?.name || ''].join(' ')),
  category: normalizeSearchText([product.category, product.he?.category || ''].join(' ')),
  sku: normalizeSearchText(product.sku || ''),
  options: normalizeSearchText([
    ...product.colors.flatMap((color) => [color.name, color.nameHe || '']),
    ...product.sizes,
    ...(product.sizesHe || []),
  ].join(' ')),
  details: normalizeSearchText([
    product.description,
    product.he?.description || '',
    product.materials,
    product.he?.materials || '',
    product.badge || '',
    product.he?.badge || '',
  ].join(' ')),
})

const tokenScore = (fields: ReturnType<typeof productFields>, token: string) => {
  if (!token) return 0
  if (fields.name.split(' ').includes(token)) return 0
  if (fields.name.startsWith(token)) return 1
  if (fields.name.includes(token)) return 2
  if (fields.sku.includes(token)) return 3
  if (fields.category.includes(token)) return 4
  if (fields.options.includes(token)) return 5
  if (fields.details.includes(token)) return 6
  return -1
}

export const rankProduct = (product: Product, query: string) => {
  const normalizedQuery = normalizeSearchText(query)
  if (!normalizedQuery) return 0
  const fields = productFields(product)
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean)
  let score = 0
  for (const token of tokens) {
    const current = tokenScore(fields, token)
    if (current < 0) return -1
    score += current
  }
  return score
}

export const searchProducts = (products: Product[], query: string) => products
  .map((product, index) => ({ product, index, score: rankProduct(product, query) }))
  .filter((item) => item.score >= 0)
  .sort((a, b) => a.score - b.score || a.index - b.index)
  .map((item) => item.product)

export { normalizeSearchText }
