import i18n from './i18n'
import { products } from '../contracts/catalog-seed'

export { categories, products, CONTACT, DEFAULT_SETTINGS, normalizeSettings, whatsappLink, getProductUnitPrice } from '../contracts/catalog-seed'
export type { Category, Product, ProductSizeVariant, StoreSettings, HeroSetting } from '../contracts/catalog-seed'

export const formatNumber = (value: number) => new Intl.NumberFormat(i18n.resolvedLanguage === 'he' ? 'he-IL' : 'en-US').format(value)
export const formatPrice = (value: number) => `${formatNumber(value)} ₪`
export const formatStorePrice = (value: number) => value > 0 ? formatPrice(value) : i18n.t('السعر عند التواصل')
export const getProduct = (id?: string) => products.find((product) => product.id === id)
