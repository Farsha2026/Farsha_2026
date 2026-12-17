import { useEffect, useState } from 'react'
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Edit3, Languages, LoaderCircle, MoveVertical, Plus, Save, Tags, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { trpc } from '../providers/trpc'
import type { CategoryInput } from '../../contracts/admin'
import AdminImage from './AdminImage'
import ImageField from './ImageField'
import AdminLoading from './AdminLoading'
import SortableRow from './SortableRow'

const blank: CategoryInput = { id: undefined, nameAr: '', nameHe: '', descriptionAr: '', descriptionHe: '', image: '', active: true, sortOrder: 0 }

export default function CategoriesPage() {
  const query = trpc.admin.categories.useQuery()
  const [ordered, setOrdered] = useState<NonNullable<typeof query.data>>([])
  const [form, setForm] = useState<CategoryInput | null>(null)
  const utils = trpc.useUtils()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const refresh = () => { void utils.admin.categories.invalidate(); void utils.admin.overview.invalidate(); void utils.catalog.storefront.invalidate() }
  const save = trpc.admin.upsertCategory.useMutation({ onSuccess: () => { refresh(); setForm(null); toast.success('تم حفظ القسم') }, onError: (error) => toast.error(error.message) })
  const remove = trpc.admin.deleteCategory.useMutation({ onSuccess: () => { refresh(); toast.success('تم حذف القسم') }, onError: (error) => toast.error(error.message) })
  const reorder = trpc.admin.reorderCategories.useMutation()
  const translate = trpc.admin.translateHebrew.useMutation()

  useEffect(() => { if (query.data) setOrdered(query.data) }, [query.data])

  const update = <K extends keyof CategoryInput>(key: K, value: CategoryInput[K]) => setForm((current) => current ? { ...current, [key]: value } : current)
  const translateForm = async () => {
    if (!form?.nameHe.trim() && !form?.descriptionHe.trim()) { toast.error('أدخل النص العبري أولاً'); return }
    const sources = [form.nameHe.trim(), form.descriptionHe.trim()].filter(Boolean)
    try {
      const result = await translate.mutateAsync({ texts: sources })
      const nameAr = form.nameHe.trim() ? result.texts[0] : form.nameAr
      const descriptionAr = form.descriptionHe.trim() ? result.texts[sources.length - 1] : form.descriptionAr
      setForm((current) => current ? { ...current, nameAr, descriptionAr } : current)
      toast.success('تمت الترجمة. راجع النص قبل الحفظ.')
    } catch (error) { toast.error(error instanceof Error ? error.message : 'تعذر إتمام الترجمة') }
  }
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (reorder.isPending || !over || active.id === over.id) return
    const previous = ordered
    const oldIndex = ordered.findIndex((category) => category.id === active.id)
    const newIndex = ordered.findIndex((category) => category.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    const next = arrayMove(ordered, oldIndex, newIndex)
    setOrdered(next)
    reorder.mutate({ ids: next.map((category) => category.id) }, {
      onSuccess: () => { refresh(); toast.success('تم حفظ ترتيب الأقسام') },
      onError: (error) => { setOrdered(previous); toast.error(error.message) },
    })
  }

  return <div className="admin-page">
    <div className="admin-page-heading"><div><h1>الأقسام</h1><p>نظّم المنتجات وصور الأقسام ووصفها بالعربية والعبرية. عدد المنتجات يشمل النشطة والمخفية.</p></div><button className="admin-button" onClick={() => setForm({ ...blank, sortOrder: ordered.length })}><Plus size={17} />إضافة قسم</button></div>
    <div className="admin-sort-hint"><MoveVertical size={17} /><span>اسحب القسم من مقبض الترتيب لتغيير ظهوره في المتجر. يُحفظ الترتيب تلقائياً.</span></div>
    <div className={`admin-editor-layout ${form ? '' : 'single'}`}><DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}><section className="admin-panel admin-table-panel">{query.isLoading ? <AdminLoading /> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th><span className="sr-only">الترتيب</span></th><th>القسم</th><th>الوصف</th><th>المنتجات</th><th>الحالة</th><th><span className="sr-only">إجراءات</span></th></tr></thead><SortableContext items={ordered.map((category) => category.id)} strategy={verticalListSortingStrategy}><tbody>{ordered.map((category) => <SortableRow id={category.id} disabled={reorder.isPending} label={`اسحب لترتيب قسم ${category.nameAr}`} key={category.id}>
      <td><div className="admin-product-cell"><AdminImage src={category.image} alt={category.nameAr} /><div><strong>{category.nameAr}</strong><small>{category.nameHe}</small></div></div></td>
      <td className="admin-description-cell">{category.descriptionAr}</td>
      <td><span className="admin-count-chip" title="يشمل المنتجات النشطة والمخفية">{category.productCount}</span></td>
      <td><span className={`admin-status ${category.active ? 'active' : 'hidden'}`}>{category.active ? 'نشط' : 'مخفي'}</span></td>
      <td><div className="admin-row-actions"><button onClick={() => setForm({ ...category })} aria-label={`تعديل ${category.nameAr}`}><Edit3 size={17} /></button><button className="danger" onClick={() => { if (window.confirm(`حذف قسم «${category.nameAr}»؟`)) remove.mutate({ id: category.id }) }} aria-label={`حذف ${category.nameAr}`}><Trash2 size={17} /></button></div></td>
    </SortableRow>)}</tbody></SortableContext></table></div>}</section></DndContext>
      {form && <aside className="admin-panel admin-form-section admin-side-editor"><div className="admin-section-heading"><div><h2>{form.id ? 'تعديل القسم' : 'قسم جديد'}</h2><p>المحتوى والصورة والظهور.</p></div><button className="admin-icon-button" onClick={() => setForm(null)} aria-label="إغلاق المحرر"><X size={19} /></button></div><form onSubmit={(event) => { event.preventDefault(); save.mutate(form) }}><button type="button" className="admin-button secondary admin-save-wide admin-translate-button" disabled={translate.isPending} onClick={() => void translateForm()}>{translate.isPending ? <LoaderCircle className="spin" size={16} /> : <Languages size={16} />}ترجمة من العبرية إلى العربية</button><div className="admin-form-grid single"><label className="admin-field"><span>اسم القسم بالعربية</span><input required value={form.nameAr} onChange={(event) => update('nameAr', event.target.value)} /></label><label className="admin-field"><span>שם הקטגוריה בעברית</span><input required value={form.nameHe} onChange={(event) => update('nameHe', event.target.value)} /></label><label className="admin-field"><span>معرف القسم في الرابط</span><input dir="ltr" readOnly={Boolean(form.id && query.data?.some((item) => item.id === form.id))} placeholder="category-name" value={form.id || ''} onChange={(event) => update('id', event.target.value)} /></label><label className="admin-field"><span>الوصف بالعربية</span><textarea required rows={3} value={form.descriptionAr} onChange={(event) => update('descriptionAr', event.target.value)} /></label><label className="admin-field"><span>התיאור בעברית</span><textarea required rows={3} value={form.descriptionHe} onChange={(event) => update('descriptionHe', event.target.value)} /></label></div><ImageField label="صورة القسم" value={form.image} onChange={(value) => update('image', value)} /><label className="admin-check"><input type="checkbox" checked={form.active} onChange={(event) => update('active', event.target.checked)} /><span><strong>قسم نشط</strong><small>يظهر في المتجر وقائمة الأقسام</small></span></label><button className="admin-button admin-save-wide" disabled={save.isPending}>{save.isPending ? <LoaderCircle className="spin" size={17} /> : <Save size={17} />}حفظ القسم</button></form></aside>}
    </div>
    {!query.isLoading && !ordered.length && <div className="admin-empty"><Tags size={30} /><h3>لا توجد أقسام</h3></div>}
  </div>
}
