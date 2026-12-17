import { useEffect, useRef, useState } from 'react'
import { Edit3, Percent, Plus, Save, Search, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { trpc } from '../providers/trpc'
import type { DiscountInput } from '../../contracts/admin'
import AdminImage from './AdminImage'
import AdminLoading from './AdminLoading'

type DiscountRecord = { id: number; name?: string | null; nameAr?: string | null; nameHe?: string | null; percent: number; scope: 'all' | 'category' | 'product'; categoryId?: string | null; productId?: string | null; startsAt?: Date | string | null; endsAt?: Date | string | null; active: boolean }
type ProductOption = { id: string; nameAr: string; nameHe: string; sku: string; image: string }

const blank: DiscountInput = { name: '', percent: 10, scope: 'all', categoryId: null, productId: null, startsAt: null, endsAt: null, active: true }
const discountName = (discount: DiscountRecord) => discount.name || discount.nameAr || ''
const toInputDate = (value?: Date | string | null) => {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? '' : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const fromInputDate = (value: string) => value ? new Date(value) : null

function ProductPicker({ products, value, onChange }: { products: ProductOption[]; value: string | null | undefined; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const selected = products.find((product) => product.id === value)
  const filtered = (query.trim() ? products.filter((product) => `${product.nameAr} ${product.nameHe} ${product.sku}`.toLowerCase().includes(query.trim().toLowerCase())) : products).slice(0, 60)

  useEffect(() => {
    if (!open) return
    const onClick = (event: MouseEvent) => { if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  return <div className="admin-product-picker" ref={rootRef}>
    <button type="button" className={`admin-product-picker-current ${selected ? '' : 'empty'}`} onClick={() => setOpen((current) => !current)}>
      {selected ? <><AdminImage src={selected.image} alt={selected.nameAr} /><span><strong>{selected.nameAr}</strong><small lang="he" dir="rtl">{selected.nameHe}</small></span></> : <span>اختر المنتج…</span>}
    </button>
    {open && <div className="admin-product-picker-list">
      <label className="admin-product-picker-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث بالاسم أو الرمز…" autoFocus /></label>
      <div className="admin-product-picker-options">{filtered.map((product) => <button type="button" key={product.id} className={product.id === value ? 'active' : ''} onClick={() => { onChange(product.id); setOpen(false); setQuery('') }}>
        <AdminImage src={product.image} alt={product.nameAr} /><span><strong>{product.nameAr}</strong><small lang="he" dir="rtl">{product.nameHe}</small></span>
      </button>)}{!filtered.length && <p className="admin-product-picker-empty">لا توجد نتائج مطابقة</p>}</div>
    </div>}
  </div>
}

function SaleSectionManager({ products }: { products: ProductOption[] }) {
  const settingsQuery = trpc.admin.settings.useQuery()
  const utils = trpc.useUtils()
  const saveSettings = trpc.admin.updateSettings.useMutation({
    onSuccess: () => { void utils.admin.settings.invalidate(); void utils.catalog.storefront.invalidate(); toast.success('تم حفظ قسم التخفيضات الخاصة') },
    onError: (error) => toast.error(error.message),
  })
  const settings = settingsQuery.data
  const saleSection = settings?.saleSection ?? { visible: false, productIds: [] }
  const selected = saleSection.productIds.map((id) => products.find((product) => product.id === id)).filter((product): product is ProductOption => Boolean(product))

  const commit = (patch: Partial<{ visible: boolean; productIds: string[] }>) => {
    if (!settings) return
    saveSettings.mutate({ ...settings, saleSection: { ...saleSection, ...patch } })
  }
  const addProduct = (id: string) => {
    if (!id || saleSection.productIds.includes(id)) return
    commit({ productIds: [...saleSection.productIds, id] })
  }
  const removeProduct = (id: string) => commit({ productIds: saleSection.productIds.filter((item) => item !== id) })

  return <section className="admin-panel sale-special-panel">
    <div className="admin-section-heading">
      <div><h2>تخفيضات خاصة</h2><p>قسم مستقل في الصفحة الرئيسية — اختر منتجاته يدوياً، دون علاقة بقواعد الخصم أعلاه.</p></div>
      <label className="admin-check sale-special-toggle"><input type="checkbox" checked={saleSection.visible} disabled={!settings || saveSettings.isPending} onChange={(event) => commit({ visible: event.target.checked })} /><span><strong>{saleSection.visible ? 'القسم ظاهر في المتجر' : 'القسم مخفي'}</strong><small>إظهار أو إخفاء قسم «تخفيضات خاصة» من الصفحة الرئيسية</small></span></label>
    </div>
    <div className="sale-special-add"><ProductPicker products={products.filter((product) => !saleSection.productIds.includes(product.id))} value={null} onChange={addProduct} /></div>
    {selected.length ? <div className="sale-special-list">{selected.map((product) => <div className="sale-special-item" key={product.id}>
      <AdminImage src={product.image} alt={product.nameAr} />
      <span><strong>{product.nameAr}</strong><small lang="he" dir="rtl">{product.nameHe}</small></span>
      <button type="button" className="danger" disabled={saveSettings.isPending} onClick={() => removeProduct(product.id)} aria-label={`إزالة ${product.nameAr} من تخفيضات خاصة`}><Trash2 size={16} /></button>
    </div>)}</div> : <div className="admin-empty"><Percent size={26} /><h3>لا توجد منتجات بعد</h3><p>أضف منتجاً من القائمة أعلاه ليظهر في قسم «تخفيضات خاصة».</p></div>}
  </section>
}

export default function DiscountsPage() {
  const query = trpc.admin.discounts.useQuery()
  const productsQuery = trpc.admin.products.useQuery()
  const categoriesQuery = trpc.admin.categories.useQuery()
  const [form, setForm] = useState<(DiscountInput & { startText?: string; endText?: string }) | null>(null)
  const utils = trpc.useUtils()
  const refresh = () => { void utils.admin.discounts.invalidate(); void utils.admin.overview.invalidate(); void utils.catalog.storefront.invalidate() }
  const save = trpc.admin.upsertDiscount.useMutation({ onSuccess: () => { refresh(); setForm(null); toast.success('تم حفظ التخفيض') }, onError: (error) => toast.error(error.message) })
  const remove = trpc.admin.deleteDiscount.useMutation({ onSuccess: () => { refresh(); toast.success('تم حذف التخفيض') }, onError: (error) => toast.error(error.message) })
  const update = <K extends keyof DiscountInput>(key: K, value: DiscountInput[K]) => setForm((current) => current ? { ...current, [key]: value } : current)
  const discounts = (query.data || []) as DiscountRecord[]
  const productOptions: ProductOption[] = (productsQuery.data || []).map((product) => ({ id: product.id, nameAr: product.nameAr, nameHe: product.nameHe, sku: product.sku, image: product.image }))

  return <div className="admin-page">
    <div className="admin-page-heading"><div><h1>التخفيضات</h1><p>قواعد خصم على المتجر كاملاً أو قسم أو منتج محدد.</p></div><button className="admin-button" onClick={() => setForm(blank)}><Plus size={17} />إنشاء تخفيض</button></div>
    <div className={`admin-editor-layout ${form ? '' : 'single'}`}><section className="admin-panel admin-table-panel">{query.isLoading ? <AdminLoading /> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>التخفيض</th><th>النطاق</th><th>النسبة</th><th>المدة</th><th>الحالة</th><th><span className="sr-only">إجراءات</span></th></tr></thead><tbody>{discounts.map((discount) => <tr key={discount.id}><td><strong>{discountName(discount)}</strong></td><td>{discount.scope === 'all' ? 'كل المتجر' : discount.scope === 'category' ? categoriesQuery.data?.find((item) => item.id === discount.categoryId)?.nameAr || 'قسم' : productsQuery.data?.find((item) => item.id === discount.productId)?.nameAr || 'منتج'}</td><td><span className="admin-discount-value">{discount.percent}%</span></td><td>{discount.startsAt || discount.endsAt ? <small>{discount.startsAt ? new Date(discount.startsAt).toLocaleDateString('ar') : 'الآن'} — {discount.endsAt ? new Date(discount.endsAt).toLocaleDateString('ar') : 'مفتوح'}</small> : 'دائم'}</td><td><span className={`admin-status ${discount.active ? 'active' : 'hidden'}`}>{discount.active ? 'نشط' : 'متوقف'}</span></td><td><div className="admin-row-actions"><button onClick={() => setForm({ ...blank, ...discount, name: discountName(discount), startsAt: null, endsAt: null, startText: toInputDate(discount.startsAt), endText: toInputDate(discount.endsAt) })} aria-label="تعديل التخفيض"><Edit3 size={17} /></button><button className="danger" onClick={() => { if (window.confirm('حذف هذا التخفيض؟')) remove.mutate({ id: discount.id }) }} aria-label="حذف التخفيض"><Trash2 size={17} /></button></div></td></tr>)}</tbody></table></div>}{!query.data?.length && <div className="admin-empty"><Percent size={30} /><h3>لا توجد تخفيضات</h3><p>أنشئ تخفيضاً ليظهر تلقائياً في أسعار المتجر.</p></div>}</section>
      {form && <aside className="admin-panel admin-form-section admin-side-editor"><div className="admin-section-heading"><div><h2>{form.id ? 'تعديل التخفيض' : 'تخفيض جديد'}</h2><p>النسبة والنطاق والمدة.</p></div><button className="admin-icon-button" onClick={() => setForm(null)} aria-label="إغلاق المحرر"><X size={19} /></button></div><form onSubmit={(event) => { event.preventDefault(); const { startText, endText, ...rest } = form; save.mutate({ ...rest, startsAt: fromInputDate(startText || ''), endsAt: fromInputDate(endText || '') }) }}><div className="admin-form-grid single"><label className="admin-field"><span>اسم التخفيض</span><input required value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="مثال: تخفيض نهاية الموسم" /></label><label className="admin-field"><span>نسبة الخصم %</span><input required type="number" min="1" max="90" value={form.percent} onChange={(event) => update('percent', Number(event.target.value))} /></label><label className="admin-field"><span>نطاق التطبيق</span><select value={form.scope} onChange={(event) => update('scope', event.target.value as DiscountInput['scope'])}><option value="all">كل المنتجات</option><option value="category">قسم محدد</option><option value="product">منتج محدد</option></select></label>{form.scope === 'category' && <label className="admin-field"><span>اختر القسم</span><select required value={form.categoryId || ''} onChange={(event) => update('categoryId', event.target.value)}><option value="">اختر…</option>{categoriesQuery.data?.map((category) => <option value={category.id} key={category.id}>{category.nameAr}</option>)}</select></label>}{form.scope === 'product' && <div className="admin-field"><span>اختر المنتج</span><ProductPicker products={productOptions} value={form.productId} onChange={(id) => update('productId', id)} /></div>}<label className="admin-field"><span>بداية التخفيض</span><input type="datetime-local" value={form.startText || ''} onChange={(event) => setForm((current) => current ? { ...current, startText: event.target.value } : current)} /></label><label className="admin-field"><span>نهاية التخفيض</span><input type="datetime-local" value={form.endText || ''} onChange={(event) => setForm((current) => current ? { ...current, endText: event.target.value } : current)} /></label></div><label className="admin-check"><input type="checkbox" checked={form.active} onChange={(event) => update('active', event.target.checked)} /><span><strong>تخفيض نشط</strong><small>يطبق فوراً وفق التاريخ المحدد</small></span></label><button className="admin-button admin-save-wide" disabled={save.isPending}><Save size={17} />حفظ التخفيض</button></form></aside>}
    </div>
    <SaleSectionManager products={productOptions} />
  </div>
}
