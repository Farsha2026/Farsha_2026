import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Edit3, Plus, Search, Trash2, Package, MoveVertical } from 'lucide-react'
import { toast } from 'sonner'
import { trpc } from '../providers/trpc'
import { formatPrice } from '../data'
import AdminImage from './AdminImage'
import AdminLoading from './AdminLoading'
import SortableRow from './SortableRow'

export default function ProductsPage() {
  const productsQuery = trpc.admin.products.useQuery()
  const categoriesQuery = trpc.admin.categories.useQuery()
  const [ordered, setOrdered] = useState<NonNullable<typeof productsQuery.data>>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const utils = trpc.useUtils()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const refresh = () => { void utils.admin.products.invalidate(); void utils.admin.overview.invalidate(); void utils.catalog.storefront.invalidate() }
  const remove = trpc.admin.deleteProduct.useMutation({ onSuccess: () => { refresh(); toast.success('تم حذف المنتج') }, onError: (error) => toast.error(error.message) })
  const upsert = trpc.admin.upsertProduct.useMutation({ onSuccess: () => { refresh(); toast.success('تم تحديث حالة المنتج') }, onError: (error) => toast.error(error.message) })
  const reorder = trpc.admin.reorderProducts.useMutation()

  useEffect(() => { if (productsQuery.data) setOrdered(productsQuery.data) }, [productsQuery.data])

  const products = useMemo(() => ordered.filter((product) => {
    const matchesSearch = `${product.nameAr} ${product.nameHe} ${product.sku}`.toLowerCase().includes(search.trim().toLowerCase())
    return matchesSearch && (category === 'all' || product.categoryId === category) && (status === 'all' || (status === 'active') === product.active)
  }), [ordered, search, category, status])
  const filtersActive = Boolean(search.trim() || category !== 'all' || status !== 'all')
  const sortingDisabled = filtersActive || reorder.isPending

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
    <div className="admin-page-heading"><div><h1>المنتجات</h1><p>إدارة الصور والأسعار والخيارات والترجمة العربية والعبرية.</p></div><Link className="admin-button" to="/admin.html/products/new"><Plus size={17} />إضافة منتج</Link></div>
    <div className="admin-filters"><label className="admin-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث بالاسم أو رمز المنتج…" aria-label="البحث في المنتجات" /></label><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="تصفية حسب القسم"><option value="all">كل الأقسام</option>{categoriesQuery.data?.map((item) => <option value={item.id} key={item.id}>{item.nameAr}</option>)}</select><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="تصفية حسب الحالة"><option value="all">كل الحالات</option><option value="active">نشط</option><option value="hidden">مخفي</option></select><span className="admin-filter-count">{products.length} منتج</span></div>
    <div className="admin-sort-hint"><MoveVertical size={17} /><span>{filtersActive ? 'ألغِ البحث وعوامل التصفية لترتيب جميع المنتجات بالسحب.' : 'اسحب المنتج من مقبض الترتيب لتحديد ظهوره في المتجر. يُحفظ الترتيب تلقائياً.'}</span></div>
    {productsQuery.isLoading ? <AdminLoading /> : <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}><section className="admin-panel admin-table-panel"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th><span className="sr-only">الترتيب</span></th><th>المنتج</th><th>القسم</th><th>السعر</th><th>الحالة</th><th><span className="sr-only">إجراءات</span></th></tr></thead><SortableContext items={products.map((product) => product.id)} strategy={verticalListSortingStrategy}><tbody>{products.map((product) => {
      const categoryName = categoriesQuery.data?.find((item) => item.id === product.categoryId)?.nameAr || product.categoryId
      const sizeVariants = product.sizeVariants?.length ? product.sizeVariants : product.sizes.map((size, index) => ({ nameAr: size, nameHe: product.sizesHe[index] || size, price: product.price }))
      return <SortableRow id={product.id} disabled={sortingDisabled} label={`اسحب لترتيب ${product.nameAr}`} key={product.id}>
        <td><div className="admin-product-cell"><AdminImage src={product.image} alt={product.nameAr} /><div><strong>{product.nameAr}</strong><span dir="ltr">{product.sku}</span>{product.nameHe !== product.nameAr && <small>{product.nameHe}</small>}</div></div></td>
        <td>{categoryName}</td>
        <td><div className="admin-price-cell"><strong>{formatPrice(product.price)}</strong>{product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}</div></td>
        <td><button className={`admin-status-button ${product.active ? 'active' : ''}`} disabled={upsert.isPending} onClick={() => upsert.mutate({ ...product, sizeVariants, active: !product.active })}><span />{product.active ? 'نشط' : 'مخفي'}</button></td>
        <td><div className="admin-row-actions"><Link to={`/admin.html/products/${product.id}/edit`} aria-label={`تعديل ${product.nameAr}`}><Edit3 size={17} /></Link><button className="danger" disabled={remove.isPending} onClick={() => { if (window.confirm(`حذف «${product.nameAr}» نهائياً؟`)) remove.mutate({ id: product.id }) }} aria-label={`حذف ${product.nameAr}`}><Trash2 size={17} /></button></div></td>
      </SortableRow>
    })}</tbody></SortableContext></table></div>{!products.length && <div className="admin-empty"><Package size={30} /><h3>لا توجد نتائج</h3><p>غيّر البحث أو أضف منتجاً جديداً.</p></div>}</section></DndContext>}
  </div>
}
