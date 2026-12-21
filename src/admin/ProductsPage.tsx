import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Copy, Edit3, Plus, Search, Trash2, Package, MoveVertical } from 'lucide-react'
import { toast } from 'sonner'
import { trpc } from '../providers/trpc'
import { formatPrice } from '../data'
import type { ProductRow } from '../../db/schema'
import AdminImage from './AdminImage'
import AdminLoading from './AdminLoading'
import SortableRow from './SortableRow'

type Draft = { nameAr: string; nameHe: string; price: string; categoryId: string }
type ProductListReturn = {
  productId: string | null
  scrollY: number
  search: string
  category: string
  status: string
  badgeFilter: string
}

const PRODUCT_LIST_RETURN_KEY = 'farsha-admin-products-return'
const readProductListReturn = (): ProductListReturn | null => {
  try {
    const value = sessionStorage.getItem(PRODUCT_LIST_RETURN_KEY)
    return value ? JSON.parse(value) as ProductListReturn : null
  } catch { return null }
}

const BADGE_PRESETS = ['وصول جديد', 'عرض خاص', 'جديد', 'الأكثر طلباً', 'قطعة مميزة', 'تفصيل حسب الطلب']

const statusOf = (product: ProductRow) => !product.active ? 'hidden' : (product.outOfStock ? 'out' : 'active')
const statusLabels: Record<string, string> = { active: 'نشط', hidden: 'مخفي', out: 'نفذ المخزون' }
const statusValues: Record<string, { active: boolean; outOfStock: boolean }> = {
  active: { active: true, outOfStock: false },
  hidden: { active: false, outOfStock: false },
  out: { active: true, outOfStock: true },
}

export default function ProductsPage() {
  const productsQuery = trpc.admin.products.useQuery()
  const categoriesQuery = trpc.admin.categories.useQuery()
  const [ordered, setOrdered] = useState<ProductRow[]>([])
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [returnState] = useState<ProductListReturn | null>(readProductListReturn)
  const [search, setSearch] = useState(returnState?.search || '')
  const [category, setCategory] = useState(returnState?.category || 'all')
  const [status, setStatus] = useState(returnState?.status || 'all')
  const [badgeFilter, setBadgeFilter] = useState(returnState?.badgeFilter || 'all')
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const restoredPosition = useRef(false)
  const utils = trpc.useUtils()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const refresh = () => { void utils.admin.products.invalidate(); void utils.admin.overview.invalidate(); void utils.catalog.storefront.invalidate() }
  const remove = trpc.admin.deleteProduct.useMutation({ onSuccess: () => { refresh(); toast.success('تم حذف المنتج') }, onError: (error) => toast.error(error.message) })
  const upsert = trpc.admin.upsertProduct.useMutation({
    onSuccess: () => { setSavingId(null); refresh(); toast.success('تم حفظ المنتج') },
    onError: (error) => { setSavingId(null); toast.error(error.message) },
  })
  const reorder = trpc.admin.reorderProducts.useMutation()
  const translate = trpc.admin.translateHebrew.useMutation()

  useEffect(() => { if (productsQuery.data) setOrdered(productsQuery.data) }, [productsQuery.data])

  useEffect(() => {
    if (restoredPosition.current || !returnState || !ordered.length) return
    restoredPosition.current = true
    sessionStorage.removeItem(PRODUCT_LIST_RETURN_KEY)
    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top: returnState.scrollY, behavior: 'auto' })
      if (returnState.productId) setHighlightedId(returnState.productId)
    })
    return () => cancelAnimationFrame(frame)
  }, [ordered.length, returnState])

  useEffect(() => {
    if (!highlightedId) return
    const timer = window.setTimeout(() => setHighlightedId(null), 2800)
    return () => window.clearTimeout(timer)
  }, [highlightedId])

  const badgeOptions = useMemo(() => [...new Set([...ordered.map((product) => (product.badgeAr || '').trim()).filter(Boolean), ...BADGE_PRESETS])].sort(), [ordered])
  const products = useMemo(() => ordered.filter((product) => {
    const matchesSearch = `${product.nameAr} ${product.nameHe} ${product.sku}`.toLowerCase().includes(search.trim().toLowerCase())
    const matchesBadge = badgeFilter === 'all' || (badgeFilter === 'none' ? !product.badgeAr : (product.badgeAr || '') === badgeFilter)
    return matchesSearch && matchesBadge && (category === 'all' || product.categoryId === category) && (status === 'all' || statusOf(product) === status)
  }), [ordered, search, category, status, badgeFilter])
  const filtersActive = Boolean(search.trim() || category !== 'all' || status !== 'all' || badgeFilter !== 'all')
  const sortingDisabled = filtersActive || reorder.isPending

  const rememberListPosition = (productId: string | null = null) => {
    const state: ProductListReturn = { productId, scrollY: window.scrollY, search, category, status, badgeFilter }
    try { sessionStorage.setItem(PRODUCT_LIST_RETURN_KEY, JSON.stringify(state)) } catch { /* Navigation still works if storage is unavailable. */ }
  }

  const draftOf = (product: ProductRow): Draft => drafts[product.id] || { nameAr: product.nameAr, nameHe: product.nameHe, price: String(product.price), categoryId: product.categoryId }
  const setDraft = (id: string, patch: Partial<Draft>) => setDrafts((current) => {
    const base = current[id] || { nameAr: '', nameHe: '', price: '', categoryId: '' }
    const source = ordered.find((product) => product.id === id)
    const initial: Draft = current[id] || (source ? { nameAr: source.nameAr, nameHe: source.nameHe, price: String(source.price), categoryId: source.categoryId } : base)
    return { ...current, [id]: { ...initial, ...patch } }
  })

  const commit = (product: ProductRow, override?: Partial<Draft>) => {
    const draft = { ...draftOf(product), ...override }
    const nameAr = draft.nameAr.trim()
    const nameHe = draft.nameHe.trim()
    const price = Math.round(Number(draft.price))
    const categoryId = draft.categoryId
    if (!nameAr || !nameHe || !Number.isFinite(price) || price < 0 || !categoryId) { toast.error('تأكد من الاسم باللغتين والسعر والقسم'); return }
    if (nameAr === product.nameAr && nameHe === product.nameHe && price === product.price && categoryId === product.categoryId) {
      setDrafts((current) => { const next = { ...current }; delete next[product.id]; return next })
      return
    }
    const sizeVariants = product.sizeVariants?.length ? product.sizeVariants : product.sizes.map((size, index) => ({ nameAr: size, nameHe: product.sizesHe[index] || size, price: product.price }))
    setSavingId(product.id)
    setDrafts((current) => { const next = { ...current }; delete next[product.id]; return next })
    setOrdered((current) => current.map((item) => item.id === product.id ? { ...item, nameAr, nameHe, price, categoryId } : item))
    upsert.mutate({ ...product, sizeVariants, nameAr, nameHe, price, categoryId })
  }

  const changeStatus = (product: ProductRow, value: string) => {
    const next = statusValues[value]
    if (!next) return
    const sizeVariants = product.sizeVariants?.length ? product.sizeVariants : product.sizes.map((size, index) => ({ nameAr: size, nameHe: product.sizesHe[index] || size, price: product.price }))
    setOrdered((current) => current.map((item) => item.id === product.id ? { ...item, ...next } : item))
    upsert.mutate({ ...product, sizeVariants, ...next })
  }

  const changeBadge = async (product: ProductRow, value: string) => {
    const currentBadge = (product.badgeAr || '').trim()
    if (value === currentBadge) return
    let badgeHe: string | null = null
    if (value) {
      const known = ordered.find((item) => (item.badgeAr || '').trim() === value && item.badgeHe)
      if (known) badgeHe = known.badgeHe
      else {
        try {
          const result = await translate.mutateAsync({ texts: [value], direction: 'ar-he' })
          badgeHe = result.texts[0]?.trim() || value
        } catch { badgeHe = value }
      }
    }
    const sizeVariants = product.sizeVariants?.length ? product.sizeVariants : product.sizes.map((size, index) => ({ nameAr: size, nameHe: product.sizesHe[index] || size, price: product.price }))
    setSavingId(product.id)
    setOrdered((current) => current.map((item) => item.id === product.id ? { ...item, badgeAr: value || null, badgeHe } : item))
    upsert.mutate({ ...product, sizeVariants, badgeAr: value || null, badgeHe })
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (sortingDisabled || !over || active.id === over.id) return
    const previous = ordered
    const oldIndex = ordered.findIndex((product) => product.id === active.id)
    const newIndex = ordered.findIndex((product) => product.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    const next = arrayMove(ordered, oldIndex, newIndex)
    setOrdered(next)
    reorder.mutate({ ids: next.map((product) => product.id) }, {
      onSuccess: () => { refresh(); toast.success('تم حفظ ترتيب المنتجات') },
      onError: (error) => { setOrdered(previous); toast.error(error.message) },
    })
  }

  return <div className="admin-page">
    <div className="admin-page-heading"><div><h1>المنتجات</h1><p>عدّل الاسم والسعر والقسم والحالة مباشرة من الجدول، أو افتح صفحة التعديل لكل التفاصيل.</p></div><Link className="admin-button" to="/admin.html/products/new" onClick={() => rememberListPosition()}><Plus size={17} />إضافة منتج</Link></div>
    <div className="admin-filters"><label className="admin-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث بالاسم أو رمز المنتج…" aria-label="البحث في المنتجات" /></label><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="تصفية حسب القسم"><option value="all">كل الأقسام</option>{categoriesQuery.data?.map((item) => <option value={item.id} key={item.id}>{item.nameAr}</option>)}</select><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="تصفية حسب الحالة"><option value="all">كل الحالات</option><option value="active">نشط</option><option value="hidden">مخفي</option><option value="out">نفذ المخزون</option></select><select value={badgeFilter} onChange={(event) => setBadgeFilter(event.target.value)} aria-label="تصفية حسب الشارة"><option value="all">كل الشارات</option><option value="none">بدون شارة</option>{badgeOptions.map((badge) => <option value={badge} key={badge}>{badge}</option>)}</select><span className="admin-filter-count">{products.length} منتج</span></div>
    <div className="admin-sort-hint"><MoveVertical size={17} /><span>{filtersActive ? 'ألغِ البحث وعوامل التصفية لترتيب جميع المنتجات بالسحب.' : 'اسحب المنتج من مقبض الترتيب لتحديد ظهوره في المتجر. يُحفظ الترتيب تلقائياً.'}</span></div>
    {productsQuery.isLoading ? <AdminLoading /> : <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}><section className="admin-panel admin-table-panel"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th><span className="sr-only">الترتيب</span></th><th>المنتج</th><th>القسم</th><th>الشارة</th><th>السعر</th><th>الحالة</th><th><span className="sr-only">إجراءات</span></th></tr></thead><SortableContext items={products.map((product) => product.id)} strategy={verticalListSortingStrategy}><tbody>{products.map((product) => {
      const draft = draftOf(product)
      const saving = savingId === product.id
      return <SortableRow id={product.id} disabled={sortingDisabled} label={`اسحب لترتيب ${product.nameAr}`} highlighted={highlightedId === product.id} key={product.id}>
        <td><div className="admin-product-cell"><AdminImage src={product.image} alt={product.nameAr} /><div className="admin-quick-edit"><input className="admin-inline-input strong" value={draft.nameAr} disabled={saving} onChange={(event) => setDraft(product.id, { nameAr: event.target.value })} onBlur={() => commit(product)} onKeyDown={(event) => { if (event.key === 'Enter') (event.target as HTMLInputElement).blur() }} aria-label="اسم المنتج بالعربية" /><input className="admin-inline-input" dir="rtl" lang="he" value={draft.nameHe} disabled={saving} onChange={(event) => setDraft(product.id, { nameHe: event.target.value })} onBlur={() => commit(product)} onKeyDown={(event) => { if (event.key === 'Enter') (event.target as HTMLInputElement).blur() }} aria-label="اسم المنتج بالعبرية" /><span className="admin-sku" dir="ltr">{product.sku}</span></div></div></td>
        <td><select className="admin-inline-select" value={draft.categoryId} disabled={saving} onChange={(event) => { setDraft(product.id, { categoryId: event.target.value }); commit(product, { categoryId: event.target.value }) }} aria-label="قسم المنتج">{categoriesQuery.data?.map((item) => <option value={item.id} key={item.id}>{item.nameAr}</option>)}</select></td>
        <td><select className="admin-inline-select admin-badge-select" value={(product.badgeAr || '').trim()} disabled={saving || upsert.isPending} onChange={(event) => void changeBadge(product, event.target.value)} aria-label="شارة المنتج"><option value="">بدون شارة</option>{badgeOptions.map((badge) => <option value={badge} key={badge}>{badge}</option>)}</select></td>
        <td><div className="admin-price-cell"><input className="admin-inline-input admin-price-input" type="number" min="0" dir="ltr" value={draft.price} disabled={saving} onChange={(event) => setDraft(product.id, { price: event.target.value })} onBlur={() => commit(product)} onKeyDown={(event) => { if (event.key === 'Enter') (event.target as HTMLInputElement).blur() }} aria-label="سعر المنتج" />{product.oldPrice ? <del>{formatPrice(product.oldPrice)}</del> : null}</div></td>
        <td><select className={`admin-inline-select admin-status-select ${statusOf(product)}`} value={statusOf(product)} disabled={saving || upsert.isPending} onChange={(event) => changeStatus(product, event.target.value)} aria-label="حالة المنتج">{Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></td>
        <td><div className="admin-row-actions"><Link to={`/admin.html/products/${product.id}/edit`} onClick={() => rememberListPosition(product.id)} aria-label={`تعديل ${product.nameAr}`} title="تعديل المنتج"><Edit3 size={17} /></Link><Link to={`/admin.html/products/new?duplicate=${encodeURIComponent(product.id)}`} onClick={() => rememberListPosition(product.id)} aria-label={`تكرار ${product.nameAr}`} title="تكرار المنتج"><Copy size={17} /></Link><button className="danger" disabled={remove.isPending} onClick={() => { if (window.confirm(`حذف «${product.nameAr}» نهائياً؟`)) remove.mutate({ id: product.id }) }} aria-label={`حذف ${product.nameAr}`} title="حذف المنتج"><Trash2 size={17} /></button></div></td>
      </SortableRow>
    })}</tbody></SortableContext></table></div>{!products.length && <div className="admin-empty"><Package size={30} /><h3>لا توجد نتائج</h3><p>غيّر البحث أو أضف منتجاً جديداً.</p></div>}</section></DndContext>}
  </div>
}
