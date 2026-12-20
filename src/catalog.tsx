import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { trpc } from './providers/trpc'
import { categories as seedCategories, products as seedProducts, normalizeSettings, type Category, type Product, type StoreSettings } from './data'

type CatalogValue = {
  categories: Category[]
  products: Product[]
  settings: StoreSettings
  isLoading: boolean
  error: string | null
  version: number
  refresh: () => void
}

const CatalogContext = createContext<CatalogValue | null>(null)

export function CatalogProvider({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation()
  const [bundleVersion, setBundleVersion] = useState(0)
  const query = trpc.catalog.storefront.useQuery(undefined, { staleTime: 30000, retry: 1, refetchOnWindowFocus: false })
  const categories = query.data?.categories || seedCategories
  const products = query.data?.products || seedProducts
  const settings = normalizeSettings(query.data?.settings)

  useEffect(() => {
    if (!query.data) return
    const translations: Record<string, string> = {}
    query.data.categories.forEach((category) => {
      if (category.he) {
        translations[category.name] = category.he.name
        translations[category.description] = category.he.description
      }
    })
    query.data.products.forEach((product) => {
      if (product.he) {
        translations[product.name] = product.he.name
        translations[product.category] = product.he.category
        translations[product.description] = product.he.description
        translations[product.dimensions] = product.he.dimensions
        translations[product.materials] = product.he.materials
        translations[product.care] = product.he.care
        translations[product.delivery] = product.he.delivery
        if (product.pricePrefix && product.he.pricePrefix) translations[product.pricePrefix] = product.he.pricePrefix
        if (product.badge && product.he.badge) translations[product.badge] = product.he.badge
      }
      product.colors.forEach((color) => { if (color.nameHe) translations[color.name] = color.nameHe })
      product.sizes.forEach((size, index) => { if (product.sizesHe?.[index]) translations[size] = product.sizesHe[index] })
    })
    i18n.addResourceBundle('he', 'translation', translations, true, true)
    setBundleVersion((version) => version + 1)
  }, [query.data, i18n])

  const value = useMemo<CatalogValue>(() => {
    void bundleVersion
    return {
      categories,
      products,
      settings,
      isLoading: query.isLoading,
      error: query.error ? 'تعذر تحميل أحدث بيانات المتجر، تظهر النسخة المحفوظة حالياً.' : null,
      version: bundleVersion,
      refresh: () => { void query.refetch() },
    }
  }, [categories, products, settings, query.isLoading, query.error, query.refetch, bundleVersion])

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog() {
  const context = useContext(CatalogContext)
  if (!context) throw new Error('useCatalog must be used within CatalogProvider')
  return context
}
