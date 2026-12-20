import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, Search, SlidersHorizontal, X } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import ProductCard from '../components/ProductCard'
import { formatNumber, formatPrice } from '../data'
import { useCatalog } from '../catalog'
import { rankProduct } from '../search'

const PAGE_SIZE = 24

const numberParam = (value: string | null) => {
  const parsed = Number(value)
  return value !== null && value !== '' && Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}

export default function CategoryPage() {
  const { id = 'all' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { t, i18n } = useTranslation()
  const { categories, products } = useCatalog()
  const category = categories.find((item) => item.id === id)
  const title = id === 'all' ? 'جميع المنتجات' : category?.name || 'المنتجات'
  const description = id === 'all' ? 'مجموعة فرشة المختارة، من الجلسات إلى غرف النوم والتفاصيل التي تكملها.' : category?.description

  const query = searchParams.get('q')?.trim() || ''
  const minPrice = numberParam(searchParams.get('minPrice'))
  const maxPrice = numberParam(searchParams.get('maxPrice'))
  const color = searchParams.get('color') || ''
  const size = searchParams.get('size') || ''
  const sort = searchParams.get('sort') || 'featured'

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setSearchParams(next, { replace: key !== 'page' })
  }
  const clearFilters = () => setSearchParams(new URLSearchParams(), { replace: true })
  const hasActiveFilters = Boolean(query || minPrice !== null || maxPrice !== null || color || size)
  const activeFilterCount = [minPrice !== null || maxPrice !== null, Boolean(color), Boolean(size)].filter(Boolean).length
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => { setFiltersOpen(false) }, [id])
  useEffect(() => {
    if (!filtersOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => document.querySelector<HTMLButtonElement>('.filter-drawer-close')?.focus(), 60)
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setFiltersOpen(false) }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [filtersOpen])

  const categoryProducts = useMemo(() => id === 'all' ? products : products.filter((product) => product.categoryId === id), [id, products])
  const maxCatalogPrice = useMemo(() => categoryProducts.reduce((max, product) => Math.max(max, product.price), 0), [categoryProducts])
  const colorOptions = useMemo(() => {
    const options = new Map<string, { name: string; value: string }>()
    categoryProducts.forEach((product) => product.colors.forEach((item) => { if (!options.has(item.value)) options.set(item.value, item) }))
    return [...options.values()].sort((a, b) => t(a.name).localeCompare(t(b.name), i18n.resolvedLanguage))
  }, [categoryProducts, i18n.resolvedLanguage, t])
  const sizeOptions = useMemo(() => [...new Set(categoryProducts.flatMap((product) => product.sizes))].sort((a, b) => t(a).localeCompare(t(b), i18n.resolvedLanguage)), [categoryProducts, i18n.resolvedLanguage, t])

  const visible = useMemo(() => {
    const ranked = categoryProducts
      .map((product, index) => ({ product, index, score: rankProduct(product, query) }))
      .filter(({ product, score }) => {
        if (score < 0) return false
        if (color && !product.colors.some((item) => item.value === color)) return false
        if (size && !product.sizes.includes(size)) return false
        if (minPrice !== null && product.price < minPrice) return false
        if (maxPrice !== null && (product.price === 0 || product.price > maxPrice)) return false
        return true
      })
    if (query) ranked.sort((a, b) => a.score - b.score || a.index - b.index)
    const filtered = ranked.map(({ product }) => product)
    if (sort === 'price-low') filtered.sort((a, b) => a.price - b.price)
    if (sort === 'price-high') filtered.sort((a, b) => b.price - a.price)
    if (sort === 'rating') filtered.sort((a, b) => b.rating - a.rating)
    return filtered
  }, [categoryProducts, color, maxPrice, minPrice, query, size, sort])

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const parsedPage = Number(searchParams.get('page'))
  const requestedPage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const currentPage = Math.min(requestedPage, totalPages)
  const displayed = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const pageNumbers = [...new Set([1, totalPages, currentPage - 2, currentPage - 1, currentPage, currentPage + 1, currentPage + 2]
    .filter((page) => page >= 1 && page <= totalPages))].sort((a, b) => a - b)
  const paginationItems: (number | string)[] = []
  pageNumbers.forEach((page, index) => {
    if (index > 0 && page - pageNumbers[index - 1] > 1) paginationItems.push(`gap-${page}`)
    paginationItems.push(page)
  })
  const goToPage = (nextPage: number) => {
    const destination = Math.min(Math.max(nextPage, 1), totalPages)
    if (destination === currentPage) return
    updateFilter('page', destination === 1 ? '' : String(destination))
    window.setTimeout(() => {
      document.querySelector('.catalog-meta')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      })
    }, 60)
  }

  return <main className="internal-page category-page container-wide">
    <nav className="breadcrumbs" aria-label={t('مسار الصفحة')}><Link to="/">{t('الرئيسية')}</Link><ChevronLeft size={14} /><span>{t(title)}</span></nav>
    <div className="category-toolbar">
      <div><h1>{t(title)}</h1>{description && <p>{t(description)}</p>}</div>
      <div className="category-actions">
        <label className="catalog-search-visible"><span className="sr-only">{t('بحث في المنتجات')}</span><Search size={17} /><input value={query} onChange={(event) => updateFilter('q', event.target.value)} placeholder={t('ابحث بالاسم أو القسم أو رمز المنتج…')} aria-label={t('بحث في المنتجات')} /></label>
        <button type="button" className={`catalog-filter-toggle ${filtersOpen ? 'active' : ''}`} onClick={() => setFiltersOpen(true)} aria-expanded={filtersOpen} aria-controls="catalog-filters"><SlidersHorizontal size={17} /><span>{t('تصفية')}</span>{activeFilterCount > 0 && <b>{formatNumber(activeFilterCount)}</b>}</button>
        <label className="sort-field"><span>{t('ترتيب حسب')}</span><select value={sort} onChange={(event) => updateFilter('sort', event.target.value === 'featured' ? '' : event.target.value)} aria-label={t('ترتيب المنتجات')}><option value="featured">{t('مقترحاتنا')}</option><option value="price-low">{t('السعر: من الأقل')}</option><option value="price-high">{t('السعر: من الأعلى')}</option><option value="rating">{t('الأعلى تقييماً')}</option></select><ChevronDown size={16} /></label>
      </div>
    </div>
    <div className="category-subnav" aria-label={t('أقسام المتجر')}>
      <Link className={id === 'all' ? 'active' : ''} to="/category/all">{t('الكل')}</Link>
      {categories.map((item) => <Link className={id === item.id ? 'active' : ''} key={item.id} to={`/category/${item.id}`}>{t(item.name)}</Link>)}
    </div>

    {filtersOpen && <div className="filter-drawer-backdrop" onClick={() => setFiltersOpen(false)}>
      <aside className="filter-drawer" id="catalog-filters" role="dialog" aria-modal="true" aria-label={t('فلاتر المنتجات')} onClick={(event) => event.stopPropagation()}>
        <div className="filter-drawer-header"><div><SlidersHorizontal size={18} /><strong>{t('فلاتر المنتجات')}</strong></div><button type="button" className="filter-drawer-close icon-button" onClick={() => setFiltersOpen(false)} aria-label={t('إغلاق الفلاتر')}><X size={21} /></button></div>
        <div className="filter-drawer-scroll">
          <div className="filter-drawer-fields">
            <label className="catalog-filter-field catalog-filter-price"><span>{t('السعر')}</span><div><input type="number" min="0" inputMode="numeric" value={minPrice ?? ''} onChange={(event) => updateFilter('minPrice', event.target.value)} placeholder={formatPrice(0)} aria-label={t('السعر الأدنى')} /><input type="number" min="0" inputMode="numeric" value={maxPrice ?? ''} onChange={(event) => updateFilter('maxPrice', event.target.value)} placeholder={formatPrice(maxCatalogPrice)} aria-label={t('السعر الأعلى')} /></div></label>
            <div className="catalog-filter-field catalog-filter-colors"><span>{t('اللون')}</span><div className="catalog-color-swatches" role="group" aria-label={t('فلترة حسب اللون')}>{colorOptions.map((item) => <button type="button" className={`catalog-color-swatch ${color === item.value ? 'active' : ''}`} key={item.value} style={{ background: item.value }} onClick={() => updateFilter('color', color === item.value ? '' : item.value)} aria-label={t(item.name)} aria-pressed={color === item.value} title={t(item.name)} />)}</div></div>
            <label className="catalog-filter-field"><span>{t('المقاس')}</span><select value={size} onChange={(event) => updateFilter('size', event.target.value)} aria-label={t('فلترة حسب المقاس')}><option value="">{t('كل المقاسات')}</option>{sizeOptions.map((item) => <option value={item} key={item}>{t(item)}</option>)}</select></label>
          </div>
        </div>
        <div className="filter-drawer-footer">{hasActiveFilters && <button type="button" className="filter-drawer-clear" onClick={clearFilters}>{t('مسح الفلاتر')}</button>}<button type="button" className="primary-button filter-drawer-results" onClick={() => setFiltersOpen(false)}>{t('عرض النتائج')} ({formatNumber(visible.length)})</button></div>
      </aside>
    </div>}

    <div className="catalog-meta"><span>{t('{{count}} منتجات', { count: formatNumber(visible.length) })}</span><span>{hasActiveFilters ? t('نتائج مطابقة للفلاتر المختارة') : t('خامات ومقاسات قابلة للتخصيص')}</span></div>
    {visible.length ? <>
      <div className="products-grid catalog-grid">{displayed.map((product) => <ProductCard key={product.id} product={product} showAddButton={false} />)}</div>
      {totalPages > 1 && <nav className="catalog-pagination" aria-label={t('ترقيم صفحات المنتجات')}>
        <button type="button" className="catalog-pagination-direction" onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1}>{t('السابق')}</button>
        <div className="catalog-pagination-pages">{paginationItems.map((item) => typeof item === 'number'
          ? <button type="button" key={item} className={`catalog-pagination-page ${currentPage === item ? 'active' : ''}`} onClick={() => goToPage(item)} aria-label={t('الصفحة {{page}}', { page: formatNumber(item) })} aria-current={currentPage === item ? 'page' : undefined}>{formatNumber(item)}</button>
          : <span className="catalog-pagination-gap" key={item} aria-hidden="true">…</span>)}</div>
        <span className="catalog-pagination-compact">{t('صفحة {{page}} من {{pages}}', { page: formatNumber(currentPage), pages: formatNumber(totalPages) })}</span>
        <button type="button" className="catalog-pagination-direction" onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages}>{t('التالي')}</button>
      </nav>}
    </> : hasActiveFilters ? <div className="empty-catalog"><h2>{t('لا توجد نتائج مطابقة')}</h2><p>{t('جرّب تغيير البحث أو إزالة بعض الفلاتر.')}</p><button className="primary-button" onClick={clearFilters}>{t('مسح الفلاتر')}</button></div> : <div className="empty-catalog"><h2>{t('هذا القسم قيد التجهيز')}</h2><p>{t('اكتشف بقية مجموعات فرشة المتاحة الآن.')}</p><Link className="primary-button" to="/category/all">{t('عرض جميع المنتجات')}</Link></div>}
  </main>
}
