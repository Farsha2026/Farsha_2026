import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ArrowRight, Check, Copy, Languages, LoaderCircle, Plus, Save, Trash2, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { trpc } from '../providers/trpc'
import type { ProductInput } from '../../contracts/admin'
import type { ProductSizeVariant } from '../../contracts/catalog-seed'
import { he } from '../../contracts/hebrew'
import { formatPrice } from '../data'
import AdminImage from './AdminImage'
import ImageField from './ImageField'
import AdminLoading from './AdminLoading'

const BADGE_OPTIONS = [
  { ar: 'الأكثر طلباً', he: 'הכי מבוקש' },
  { ar: 'الأكثر مبيعاً', he: 'רב מכר' },
  { ar: 'جديد', he: 'חדש' },
  { ar: 'وصول جديد', he: 'הגעה חדשה' },
  { ar: 'عرض خاص', he: 'מבצע מיוחד' },
  { ar: 'قطعة مميزة', he: 'פריט מיוחד' },
  { ar: 'حصري', he: 'בלעדי' },
  { ar: 'تفصيل حسب الطلب', he: 'התאמה אישית' },
]

const COLOR_PRESETS = [
  { name: 'عاجي', nameHe: 'שנהב', value: '#E7DFD1' },
  { name: 'حليبي', nameHe: 'חלבי', value: '#F2EEE5' },
  { name: 'بيج رملي', nameHe: 'בז׳ חולי', value: '#C6B69D' },
  { name: 'ترافرتين فاتح', nameHe: 'טרוורטין בהיר', value: '#D9CBB4' },
  { name: 'طيني', nameHe: 'חימר', value: '#A89780' },
  { name: 'رمادي دافئ', nameHe: 'אפור חם', value: '#A9A49A' },
  { name: 'أخضر زيتوني', nameHe: 'ירוק זית', value: '#73745E' },
  { name: 'أخضر غابي', nameHe: 'ירוק יער', value: '#365546' },
  { name: 'أزرق كحلي', nameHe: 'כחול נייבי', value: '#253C4B' },
  { name: 'بلوط طبيعي', nameHe: 'אלון טבעי', value: '#B79772' },
  { name: 'جوزي', nameHe: 'אגוז', value: '#77604A' },
  { name: 'فحمي', nameHe: 'פחם', value: '#4A4945' },
]

const SIZE_PRESETS = [
  { nameAr: 'مقاس موحد', nameHe: 'מידה אחידה' },
  { nameAr: 'صغير', nameHe: 'קטן' },
  { nameAr: 'وسط', nameHe: 'בינוני' },
  { nameAr: 'كبير', nameHe: 'גדול' },
]

const PRICE_TYPE_OPTIONS = [
  { ar: '', he: '', label: 'سعر أساسي' },
  { ar: 'يبدأ من', he: 'החל מ', label: 'يبدأ من' },
  { ar: 'حسب المقاس', he: 'לפי מידה', label: 'حسب المقاس' },
  { ar: 'سعر خاص', he: 'מחיר מיוחד', label: 'سعر خاص' },
]

const autoSizeHebrew = (name: string) => {
  const trimmed = name.trim()
  if (!trimmed) return ''
  const preset = SIZE_PRESETS.find((item) => item.nameAr === trimmed)
  if (preset) return preset.nameHe
  if (he[trimmed]) return he[trimmed]
  if (trimmed.includes('سم')) return trimmed.replaceAll('سم', 'ס״מ')
  return trimmed
}

const blankProduct: ProductInput = {
  id: undefined, categoryId: 'sofas', nameAr: '', nameHe: '', price: 0, oldPrice: null,
  pricePrefixAr: '', pricePrefixHe: '', image: '', hover: '', gallery: [], badgeAr: '', badgeHe: '',
  rating: 5, reviews: 0, descriptionAr: '', descriptionHe: '', colors: [COLOR_PRESETS[0]], hideColorOption: false, deliveryIncluded: true,
  sizes: ['مقاس موحد'], sizesHe: ['מידה אחידה'], sizeVariants: [{ ...SIZE_PRESETS[0], price: 0 }],
  dimensionsAr: '', dimensionsHe: '', materialsAr: '', materialsHe: '', sku: '', careAr: '', careHe: '',
  deliveryAr: '', deliveryHe: '', active: true, outOfStock: false, featured: false, sortOrder: 0,
}

function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={`admin-field ${wide ? 'wide' : ''}`}><span>{label}</span>{children}</label>
}

export default function ProductEditor() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const productsQuery = trpc.admin.products.useQuery()
  const categoriesQuery = trpc.admin.categories.useQuery()
  const settingsQuery = trpc.admin.settings.useQuery()
  const saveSettings = trpc.admin.updateSettings.useMutation()
  const editing = id ? productsQuery.data?.find((product) => product.id === id) : undefined
  const duplicateId = id ? null : searchParams.get('duplicate')
  const duplicateSource = duplicateId ? productsQuery.data?.find((product) => product.id === duplicateId) : undefined
  const [form, setForm] = useState<ProductInput>(blankProduct)
  const [initialForm, setInitialForm] = useState<ProductInput>(blankProduct)
  const [customColorName, setCustomColorName] = useState('')
  const [customColorNameHe, setCustomColorNameHe] = useState('')
  const [customColorValue, setCustomColorValue] = useState('#A89780')
  const [addingColor, setAddingColor] = useState(false)
  const utils = trpc.useUtils()
  const save = trpc.admin.upsertProduct.useMutation()
  const translate = trpc.admin.translateHebrew.useMutation()

  useEffect(() => {
    if (!editing) return
    const sizeVariants = editing.sizeVariants?.length ? editing.sizeVariants : editing.sizes.map((size, index) => ({
      nameAr: size,
      nameHe: editing.sizesHe[index] || size,
      price: editing.price,
    }))
    const loaded = { ...editing, outOfStock: editing.outOfStock ?? false, sizeVariants }
    setForm(loaded)
    setInitialForm(loaded)
  }, [editing?.id])

  useEffect(() => {
    if (id || !duplicateId || !duplicateSource) return
    const sizeVariants = duplicateSource.sizeVariants?.length ? duplicateSource.sizeVariants : duplicateSource.sizes.map((size, index) => ({
      nameAr: size,
      nameHe: duplicateSource.sizesHe[index] || size,
      price: duplicateSource.price,
    }))
    const duplicated: ProductInput = {
      ...duplicateSource,
      id: undefined,
      nameAr: `نسخة من ${duplicateSource.nameAr}`.slice(0, 255),
      nameHe: `עותק של ${duplicateSource.nameHe}`.slice(0, 255),
      sku: '',
      rating: 5,
      reviews: 0,
      active: false,
      outOfStock: false,
      featured: false,
      sizeVariants,
    }
    setForm(duplicated)
    setInitialForm(duplicated)
  }, [duplicateSource?.id, duplicateId, id])

  useEffect(() => {
    if (!id && categoriesQuery.data?.length && !form.categoryId) {
      setForm((current) => ({ ...current, categoryId: categoriesQuery.data[0].id }))
      setInitialForm((current) => ({ ...current, categoryId: categoriesQuery.data[0].id }))
    }
  }, [categoriesQuery.data, id, form.categoryId])

  const isDirty = JSON.stringify(form) !== JSON.stringify(initialForm)
  const resetForm = () => {
    if (!isDirty) return
    if (!window.confirm('تجاهل جميع التعديلات غير المحفوظة؟')) return
    setForm(initialForm)
    toast.success('تم التراجع عن التعديلات')
  }

  const update = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) => setForm((current) => ({ ...current, [key]: value }))
  const updateGallery = (index: number, value: string) => update('gallery', form.gallery.map((item, itemIndex) => itemIndex === index ? value : item))
  const updateBasePrice = (price: number) => setForm((current) => ({
    ...current,
    price,
    sizeVariants: current.sizeVariants.length === 1 ? [{ ...current.sizeVariants[0], price }] : current.sizeVariants,
  }))
  const updateSize = (index: number, key: keyof ProductSizeVariant, value: string | number) => update('sizeVariants', form.sizeVariants.map((size, sizeIndex) => sizeIndex === index ? { ...size, [key]: value } : size))
  const addSize = (preset = { nameAr: '', nameHe: '' }) => update('sizeVariants', [...form.sizeVariants, { ...preset, price: form.price }])
  const duplicateSize = (index: number) => {
    const size = form.sizeVariants[index]
    const nameAr = `${size.nameAr} - نسخة`
    update('sizeVariants', [...form.sizeVariants, { ...size, nameAr, nameHe: autoSizeHebrew(nameAr) }])
  }
  const removeSize = (index: number) => {
    if (form.sizeVariants.length === 1) { toast.error('يجب أن يبقى مقاس واحد على الأقل'); return }
    update('sizeVariants', form.sizeVariants.filter((_, sizeIndex) => sizeIndex !== index))
  }
  const addColor = (color: typeof COLOR_PRESETS[number]) => {
    if (!form.colors.some((item) => item.value === color.value)) update('colors', [...form.colors, color])
  }
  const customColors = settingsQuery.data?.customColors ?? []
  const palette = [...COLOR_PRESETS, ...customColors]
  const addCustomColor = async () => {
    const name = customColorName.trim()
    if (!name) { toast.error('اكتب اسم اللون أولاً'); return }
    if (palette.some((color) => color.value.toLowerCase() === customColorValue.toLowerCase() && color.name === name)) { toast.error('هذا اللون موجود مسبقاً في اللوحة'); return }
    if (!settingsQuery.data) { toast.error('الإعدادات لم تُحمّل بعد'); return }
    setAddingColor(true)
    try {
      let nameHe = customColorNameHe.trim()
      if (!nameHe) {
        try {
          const result = await translate.mutateAsync({ texts: [name], direction: 'ar-he' })
          nameHe = result.texts[0] || name
        } catch { /* keep Arabic name as fallback */ }
      }
      if (!nameHe) nameHe = name
      const color = { name, nameHe, value: customColorValue.toUpperCase() }
      await saveSettings.mutateAsync({ ...settingsQuery.data, customColors: [...customColors.filter((item) => item.value.toLowerCase() !== color.value.toLowerCase() || item.name !== color.name), color] })
      await utils.admin.settings.invalidate()
      addColor(color)
      setCustomColorName('')
      setCustomColorNameHe('')
      toast.success(`أُضيف اللون «${name}» إلى لوحة الألوان`)
    } catch (error) { toast.error(error instanceof Error ? error.message : 'تعذر حفظ اللون') } finally { setAddingColor(false) }
  }
  const removeCustomColor = async (color: { name: string; value: string }) => {
    if (!settingsQuery.data) return
    if (!window.confirm(`حذف اللون «${color.name}» من لوحة الألوان؟ (لن يتأثر المنتج الحالي)`)) return
    try {
      await saveSettings.mutateAsync({ ...settingsQuery.data, customColors: customColors.filter((item) => !(item.value === color.value && item.name === color.name)) })
      await utils.admin.settings.invalidate()
      toast.success('حُذف اللون من اللوحة')
    } catch (error) { toast.error(error instanceof Error ? error.message : 'تعذر حذف اللون') }
  }
  const removeColor = (index: number) => {
    if (form.colors.length === 1) { toast.error('يجب أن يبقى لون واحد على الأقل'); return }
    update('colors', form.colors.filter((_, colorIndex) => colorIndex !== index))
  }

  const translateFromHebrew = async () => {
    const fields = [
      { source: 'nameHe', target: 'nameAr' },
      { source: 'descriptionHe', target: 'descriptionAr' },
      { source: 'dimensionsHe', target: 'dimensionsAr' },
      { source: 'materialsHe', target: 'materialsAr' },
      { source: 'careHe', target: 'careAr' },
      { source: 'deliveryHe', target: 'deliveryAr' },
    ] as const
    const populated = fields.filter((field) => form[field.source]?.trim())
    if (!populated.length) { toast.error('أدخل النص العبري أولاً'); return }
    try {
      const result = await translate.mutateAsync({ texts: populated.map((field) => form[field.source]!.trim()) })
      const translated: Partial<ProductInput> = {}
      populated.forEach((field, index) => { translated[field.target] = result.texts[index] })
      setForm((current) => ({ ...current, ...translated }))
      toast.success(`تمت ترجمة ${populated.length} حقول. راجع النصوص قبل الحفظ.`)
    } catch (error) { toast.error(error instanceof Error ? error.message : 'تعذر إتمام الترجمة') }
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const sizeVariants = form.sizeVariants.map((size) => ({ ...size, nameAr: size.nameAr.trim(), nameHe: autoSizeHebrew(size.nameAr) || size.nameAr.trim() }))
    if (!form.colors.length) { toast.error('اختر لوناً واحداً على الأقل'); return }
    if (!sizeVariants.length || sizeVariants.some((size) => !size.nameAr || !Number.isFinite(size.price) || size.price < 0)) { toast.error('أكمل أسماء المقاسات وأسعارها'); return }
    if (!form.image || !form.gallery.length) { toast.error('أضف الصورة الرئيسية وصورة واحدة على الأقل للمعرض'); return }
    const payload: ProductInput = { ...form, sizeVariants, sizes: sizeVariants.map((size) => size.nameAr), sizesHe: sizeVariants.map((size) => size.nameHe) }
    try {
      await save.mutateAsync(payload)
      await Promise.all([utils.admin.products.invalidate(), utils.admin.overview.invalidate(), utils.catalog.storefront.invalidate()])
      toast.success(id ? 'تم حفظ تعديلات المنتج' : 'تم إنشاء المنتج')
      navigate('/admin.html/products')
    } catch (error) { toast.error(error instanceof Error ? error.message : 'تعذر حفظ المنتج') }
  }

  if ((id || duplicateId) && productsQuery.isLoading) return <AdminLoading />
  if (id && !editing) return <div className="admin-empty"><h2>المنتج غير موجود</h2><Link className="admin-button secondary" to="/admin.html/products">العودة للمنتجات</Link></div>
  if (duplicateId && !duplicateSource) return <div className="admin-empty"><h2>المنتج المراد تكراره غير موجود</h2><Link className="admin-button secondary" to="/admin.html/products">العودة للمنتجات</Link></div>

  const badgeValue = BADGE_OPTIONS.some((badge) => badge.ar === form.badgeAr) ? form.badgeAr || '' : form.badgeAr || ''

  return <form className="admin-page admin-editor" onSubmit={submit}>
    <div className="admin-page-heading"><div><Link className="admin-back-link" to="/admin.html/products"><ArrowRight size={17} />العودة للمنتجات</Link><h1>{id ? `تعديل: ${form.nameAr}` : duplicateSource ? `تكرار: ${duplicateSource.nameAr}` : 'إضافة منتج جديد'}</h1><p>{duplicateSource ? 'نُسخت كل التفاصيل والصور. المنتج الجديد مخفي وبرمز SKU جديد؛ عدّل ما تريد ثم احفظه.' : 'أدخل المحتوى بالعربية والعبرية، ثم الصور والسعر والخيارات.'}</p></div><div className="admin-heading-actions"><button type="button" className="admin-button secondary" onClick={resetForm} disabled={!isDirty || save.isPending}><Undo2 size={17} />تراجع عن التعديلات</button><button className="admin-button" type="submit" disabled={save.isPending}>{save.isPending ? <LoaderCircle className="spin" size={17} /> : <Save size={17} />}{save.isPending ? 'جارٍ الحفظ…' : duplicateSource ? 'حفظ كمنتج جديد' : 'حفظ المنتج'}</button></div></div>
    <div className="admin-editor-layout"><div className="admin-editor-sections">
      <section className="admin-panel admin-form-section">
        <div className="admin-section-heading"><div><h2>المحتوى الأساسي</h2><p>الاسم والوصف والقسم والرابط الداخلي.</p></div><button type="button" className="admin-button secondary admin-translate-button" disabled={translate.isPending} onClick={() => void translateFromHebrew()}>{translate.isPending ? <LoaderCircle className="spin" size={17} /> : <Languages size={17} />}{translate.isPending ? 'جارٍ الترجمة…' : 'ترجمة من العبرية إلى العربية'}</button></div>
        <p className="admin-inline-note">تُترجم الحقول العبرية المكتوبة إلى العربية مباشرة، وبإمكانك مراجعتها وتعديلها قبل الحفظ.</p>
        <div className="admin-form-grid">
          <Field label="اسم المنتج بالعربية"><input required value={form.nameAr} onChange={(event) => update('nameAr', event.target.value)} /></Field>
          <Field label="שם המוצר בעברית"><input required dir="rtl" value={form.nameHe} onChange={(event) => update('nameHe', event.target.value)} /></Field>
          <Field label="القسم"><select value={form.categoryId} onChange={(event) => update('categoryId', event.target.value)}>{categoriesQuery.data?.map((category) => <option value={category.id} key={category.id}>{category.nameAr}</option>)}</select></Field>
          <Field label="رمز المنتج SKU"><input dir="ltr" placeholder="اختياري — يُنشأ تلقائياً" value={form.sku || ''} onChange={(event) => update('sku', event.target.value)} /></Field>
          <Field label="الوصف بالعربية" wide><textarea required rows={4} value={form.descriptionAr} onChange={(event) => update('descriptionAr', event.target.value)} /></Field>
          <Field label="התיאור בעברית" wide><textarea required rows={4} dir="rtl" value={form.descriptionHe} onChange={(event) => update('descriptionHe', event.target.value)} /></Field>
        </div>
      </section>

      <section className="admin-panel admin-form-section"><div className="admin-section-heading"><h2>السعر والظهور</h2><p>السعر الحالي، وسعر المقارنة للتخفيض، وبيانات المنتج.</p></div><div className="admin-form-grid three">
        <Field label="السعر ₪"><input required type="number" min="0" value={form.price} onChange={(event) => updateBasePrice(Number(event.target.value))} /></Field>
        <Field label="سعر المقارنة ₪"><input type="number" min="0" placeholder="اختياري" value={form.oldPrice ?? ''} onChange={(event) => update('oldPrice', event.target.value ? Number(event.target.value) : null)} /></Field>
        <Field label="نوع السعر"><select value={form.pricePrefixAr || ''} onChange={(event) => { const option = PRICE_TYPE_OPTIONS.find((item) => item.ar === event.target.value); update('pricePrefixAr', option?.ar || ''); update('pricePrefixHe', option?.he || '') }}>
          {PRICE_TYPE_OPTIONS.map((option) => <option value={option.ar} key={option.label}>{option.label}</option>)}
          {form.pricePrefixAr && !PRICE_TYPE_OPTIONS.some((option) => option.ar === form.pricePrefixAr) && <option value={form.pricePrefixAr}>{form.pricePrefixAr} — محفوظ</option>}
        </select></Field>
        <Field label="شارة المنتج"><select value={badgeValue} onChange={(event) => { const badge = BADGE_OPTIONS.find((item) => item.ar === event.target.value); update('badgeAr', badge?.ar || ''); update('badgeHe', badge?.he || '') }}>
          <option value="">بدون شارة</option>
          {form.badgeAr && !BADGE_OPTIONS.some((badge) => badge.ar === form.badgeAr) && <option value={form.badgeAr}>{form.badgeAr} — محفوظة</option>}
          {BADGE_OPTIONS.map((badge) => <option value={badge.ar} key={badge.ar}>{badge.ar} · {badge.he}</option>)}
        </select></Field>
        <Field label="التقييم"><input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={(event) => update('rating', Number(event.target.value))} /></Field>
        <Field label="عدد التقييمات"><input type="number" min="0" value={form.reviews} onChange={(event) => update('reviews', Number(event.target.value))} /></Field>
      </div></section>

      <section className="admin-panel admin-form-section"><div className="admin-section-heading"><h2>صور المنتج</h2><p>الصورة الرئيسية، وصورة التحويم، ومعرض صفحة المنتج.</p></div><div className="admin-image-grid"><ImageField label="الصورة الرئيسية" value={form.image} onChange={(value) => update('image', value)} /><ImageField label="صورة التحويم" value={form.hover} onChange={(value) => update('hover', value)} /></div><div className="admin-gallery-editor"><div className="admin-section-heading"><h3>معرض الصور</h3><button type="button" className="admin-button secondary" onClick={() => update('gallery', [...form.gallery, ''])}><Plus size={16} />إضافة صورة</button></div>{form.gallery.map((image, index) => <div className="admin-gallery-row" key={index}><ImageField label={`صورة المعرض ${index + 1}`} value={image} onChange={(value) => updateGallery(index, value)} /><button type="button" className="admin-icon-button danger" onClick={() => update('gallery', form.gallery.filter((_, itemIndex) => itemIndex !== index))} aria-label="حذف صورة المعرض"><Trash2 size={17} /></button></div>)}</div></section>

      <section className="admin-panel admin-form-section">
        <div className="admin-section-heading"><div><h2>الألوان</h2><p>اختر من لوحة الألوان أو أضف لوناً مخصصاً بالاسم والدرجة؛ يُحفظ في اللوحة لكل المنتجات.</p></div><span className="admin-count-chip">{form.colors.length} مختار</span></div>
        <label className="admin-check admin-color-visibility"><input type="checkbox" checked={form.hideColorOption} onChange={(event) => update('hideColorOption', event.target.checked)} /><span><strong>إخفاء اختيار اللون من المتجر</strong><small>مناسب للمنتجات بلون واحد أو نقشة ثابتة. يبقى اللون الأول محفوظاً في بيانات الطلب والإدارة.</small></span></label>
        <div className="admin-color-palette">{palette.map((color) => {
          const selected = form.colors.some((item) => item.value === color.value)
          const isCustom = customColors.some((item) => item.value === color.value && item.name === color.name)
          return <div className={`admin-color-palette-item ${selected ? 'selected' : ''}`} key={`${color.value}-${color.name}`}>
            <button type="button" className={selected ? 'selected' : ''} onClick={() => addColor(color)} aria-pressed={selected} aria-label={`${selected ? 'تم اختيار' : 'إضافة'} اللون ${color.name}`}>
              <span className="admin-color-swatch" style={{ backgroundColor: color.value }} />
              <span><strong>{color.name}</strong><small>{color.nameHe}</small></span>
              {selected ? <Check size={16} /> : <Plus size={16} />}
            </button>
            {isCustom && <button type="button" className="admin-color-palette-delete" onClick={() => void removeCustomColor(color)} aria-label={`حذف اللون ${color.name} من اللوحة`} title="حذف من اللوحة"><Trash2 size={13} /></button>}
          </div>
        })}</div>
        <div className="admin-custom-color">
          <span className="admin-custom-color-title">إضافة لون مخصص:</span>
          <div className="admin-custom-color-row">
            <label className="admin-custom-color-picker" style={{ backgroundColor: customColorValue }} aria-label="اختيار درجة اللون">
              <input type="color" value={customColorValue} onChange={(event) => setCustomColorValue(event.target.value)} />
            </label>
            <input className="admin-custom-color-hex" dir="ltr" value={customColorValue} onChange={(event) => { const v = event.target.value; if (/^#[0-9A-Fa-f]{0,6}$/.test(v)) setCustomColorValue(v) }} aria-label="كود اللون" />
            <input className="admin-custom-color-name" placeholder="اسم اللون (مثال: أخضر نعناعي)" value={customColorName} onChange={(event) => setCustomColorName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void addCustomColor() } }} aria-label="اسم اللون الجديد" />
            <input className="admin-custom-color-name admin-custom-color-name-he" dir="rtl" lang="he" placeholder="الاسم بالعبرية (اختياري)" value={customColorNameHe} onChange={(event) => setCustomColorNameHe(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void addCustomColor() } }} aria-label="اسم اللون بالعبرية (اختياري)" />
            <button type="button" className="admin-button secondary" disabled={addingColor || !customColorName.trim() || !/^#[0-9A-Fa-f]{6}$/.test(customColorValue)} onClick={() => void addCustomColor()}>{addingColor ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />}إضافة</button>
          </div>
          <small>يُترجم الاسم إلى العبرية تلقائياً ويظهر في لوحة الألوان لجميع المنتجات.</small>
        </div>
        <div className="admin-selected-colors"><span>الألوان المعروضة في المنتج:</span><div>{form.colors.map((color, index) => <span className="admin-selected-color" key={`${color.value}-${index}`}><i style={{ backgroundColor: color.value }} /><strong>{color.name}</strong><small>{color.nameHe}</small><button type="button" onClick={() => removeColor(index)} aria-label={`حذف اللون ${color.name}`}><Trash2 size={14} /></button></span>)}</div></div>
      </section>

      <section className="admin-panel admin-form-section">
        <div className="admin-section-heading"><div><h2>المقاسات والأسعار</h2><p>أضف أي عدد من المقاسات، وحدد سعراً مستقلاً لكل مقاس.</p></div><button type="button" className="admin-button secondary" onClick={() => addSize()}><Plus size={16} />إضافة مقاس</button></div>
        <div className="admin-size-presets"><span>إضافة سريعة:</span>{SIZE_PRESETS.map((preset) => <button type="button" key={preset.nameAr} onClick={() => addSize(preset)}><Plus size={14} />{preset.nameAr}<small>{preset.nameHe}</small></button>)}</div>
        <div className="admin-size-list">{form.sizeVariants.map((size, index) => <div className="admin-size-row" key={index}>
          <div className="admin-size-row-heading"><strong>المقاس {index + 1}</strong><span>{formatPrice(size.price)}</span><div><button type="button" onClick={() => duplicateSize(index)} aria-label={`نسخ المقاس ${size.nameAr || index + 1}`} title="نسخ المقاس"><Copy size={16} /></button><button type="button" className="danger" onClick={() => removeSize(index)} aria-label={`حذف المقاس ${size.nameAr || index + 1}`} title="حذف المقاس"><Trash2 size={16} /></button></div></div>
          <div className="admin-form-grid three">
            <Field label="المقاس"><input placeholder="مثال: 220 سم" value={size.nameAr} onChange={(event) => updateSize(index, 'nameAr', event.target.value)} /></Field>
            <Field label="سعر هذا المقاس ₪"><input type="number" min="0" required value={size.price} onChange={(event) => updateSize(index, 'price', Number(event.target.value))} /></Field>
            <Field label="يظهر بالعبرية"><input dir="rtl" readOnly value={autoSizeHebrew(size.nameAr) || '—'} aria-label={`${size.nameAr || `المقاس ${index + 1}`} بالعبرية`} /></Field>
          </div>
        </div>)}</div>
        <p className="admin-inline-note">اكتب المقاس مرة واحدة بالعربية — تُترجم الوحدة تلقائياً (سم ← ס״מ). يمكنك نسخ أي مقاس ثم تغيير أبعاده وسعره.</p>
      </section>

      <section className="admin-panel admin-form-section"><div className="admin-section-heading"><h2>التفاصيل والعناية والتوصيل</h2><p>اترك أي قسم من هذه الأقسام فارغاً لإخفائه من صفحة المنتج.</p></div><div className="admin-form-grid">
        <Field label="الأبعاد بالعربية"><textarea rows={3} value={form.dimensionsAr} onChange={(event) => update('dimensionsAr', event.target.value)} /></Field>
        <Field label="המידות בעברית"><textarea rows={3} dir="rtl" value={form.dimensionsHe} onChange={(event) => update('dimensionsHe', event.target.value)} /></Field>
        <Field label="الخامات بالعربية"><textarea rows={3} value={form.materialsAr} onChange={(event) => update('materialsAr', event.target.value)} /></Field>
        <Field label="החומרים בעברית"><textarea rows={3} dir="rtl" value={form.materialsHe} onChange={(event) => update('materialsHe', event.target.value)} /></Field>
        <Field label="العناية بالعربية"><textarea rows={3} value={form.careAr} onChange={(event) => update('careAr', event.target.value)} /></Field>
        <Field label="הטיפול בעברית"><textarea rows={3} dir="rtl" value={form.careHe} onChange={(event) => update('careHe', event.target.value)} /></Field>
        <Field label="التجهيز والتوصيل بالعربية"><textarea rows={3} value={form.deliveryAr} onChange={(event) => update('deliveryAr', event.target.value)} /></Field>
        <Field label="ההכנה והמשלוח בעברית"><textarea rows={3} dir="rtl" value={form.deliveryHe} onChange={(event) => update('deliveryHe', event.target.value)} /></Field>
      </div></section>

      <div className="admin-form-actions"><button type="button" className="admin-button secondary" onClick={resetForm} disabled={!isDirty || save.isPending}><Undo2 size={17} />تراجع عن التعديلات</button><button className="admin-button admin-save-wide" type="submit" disabled={save.isPending}>{save.isPending ? <LoaderCircle className="spin" size={17} /> : <Save size={17} />}{save.isPending ? 'جارٍ الحفظ…' : duplicateSource ? 'حفظ كمنتج جديد' : 'حفظ المنتج'}</button></div>
    </div>

    <aside className="admin-editor-side"><section className="admin-panel"><div className="admin-section-heading"><h2>حالة المنتج</h2></div><label className="admin-field"><span>حالة المنتج</span><select value={!form.active ? 'hidden' : form.outOfStock ? 'out' : 'active'} onChange={(event) => { const value = event.target.value; setForm((current) => ({ ...current, active: value !== 'hidden', outOfStock: value === 'out' })) }}><option value="active">نشط — ظاهر ويمكن طلبه</option><option value="hidden">مخفي — لا يظهر في المتجر</option><option value="out">نفذ المخزون — ظاهر لكن لا يمكن طلبه</option></select></label><label className="admin-check"><input type="checkbox" checked={form.featured} onChange={(event) => update('featured', event.target.checked)} /><span><strong>منتج مميز</strong><small>لاستخدامه في العروض المختارة</small></span></label><label className="admin-check"><input type="checkbox" checked={form.deliveryIncluded} onChange={(event) => update('deliveryIncluded', event.target.checked)} /><span><strong>شامل التوصيل والتركيب</strong><small>يظهر شعار التوصيل والتركيب في صفحة المنتج</small></span></label></section><section className="admin-panel admin-product-preview"><AdminImage src={form.image} alt={form.nameAr} /><span>{form.nameAr || 'اسم المنتج'}</span><strong>{formatPrice(form.price)}</strong>{form.oldPrice && <del>{formatPrice(form.oldPrice)}</del>}</section><button className="admin-button admin-save-wide" type="submit" disabled={save.isPending}><Save size={17} />{duplicateSource ? 'حفظ كمنتج جديد' : 'حفظ ونشر التعديلات'}</button><button type="button" className="admin-button secondary admin-save-wide" onClick={resetForm} disabled={!isDirty || save.isPending}><Undo2 size={17} />تراجع عن التعديلات</button></aside>
    </div>
  </form>
}
