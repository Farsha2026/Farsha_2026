import { useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import ProductCard from '../components/ProductCard'
import { formatNumber } from '../data'
import { useCatalog } from '../catalog'

export default function CategoryPage() {
  const { id = 'all' } = useParams()
  const [sort, setSort] = useState('featured')
  const { t } = useTranslation()
  const { categories, products } = useCatalog()
  const category = categories.find((item) => item.id === id)
  const title = id === 'all' ? 'جميع المنتجات' : category?.name || 'المنتجات'
  const description = id === 'all' ? 'مجموعة فرشة المختارة، من الجلسات إلى غرف النوم والتفاصيل التي تكملها.' : category?.description

  const visible = useMemo(() => {
    const filtered = id === 'all' ? [...products] : products.filter((product) => product.categoryId === id)
    if (sort === 'price-low') filtered.sort((a, b) => a.price - b.price)
    if (sort === 'price-high') filtered.sort((a, b) => b.price - a.price)
    if (sort === 'rating') filtered.sort((a, b) => b.rating - a.rating)
    return filtered
  }, [id, sort, products])

  return <main className="internal-page category-page container-wide">
    <nav className="breadcrumbs" aria-label={t('مسار الصفحة')}><Link to="/">{t('الرئيسية')}</Link><ChevronLeft size={14} /><span>{t(title)}</span></nav>
    <div className="category-toolbar">
      <div><h1>{t(title)}</h1>{description && <p>{t(description)}</p>}</div>
      <label className="sort-field"><span>{t('ترتيب حسب')}</span><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label={t('ترتيب المنتجات')}><option value="featured">{t('مقترحاتنا')}</option><option value="price-low">{t('السعر: من الأقل')}</option><option value="price-high">{t('السعر: من الأعلى')}</option><option value="rating">{t('الأعلى تقييماً')}</option></select><ChevronDown size={16} /></label>
    </div>
    <div className="category-subnav" aria-label={t('أقسام المتجر')}>
      <Link className={id === 'all' ? 'active' : ''} to="/category/all">{t('الكل')}</Link>
      {categories.map((item) => <Link className={id === item.id ? 'active' : ''} key={item.id} to={`/category/${item.id}`}>{t(item.name)}</Link>)}
    </div>
    <div className="catalog-meta"><span>{t('{{count}} منتجات', { count: formatNumber(visible.length) })}</span><span>{t('خامات ومقاسات قابلة للتخصيص')}</span></div>
    {visible.length ? <div className="products-grid catalog-grid">{visible.map((product) => <ProductCard key={product.id} product={product} showAddButton={false} />)}</div> : <div className="empty-catalog"><h2>{t('هذا القسم قيد التجهيز')}</h2><p>{t('اكتشف بقية مجموعات فرشة المتاحة الآن.')}</p><Link className="primary-button" to="/category/all">{t('عرض جميع المنتجات')}</Link></div>}
  </main>
}
