import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, CircleHelp, Download, Info, LayoutDashboard, LoaderCircle, LockKeyhole, Plus, Save, ShieldCheck, Store, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { trpc } from '../providers/trpc'
import type { SettingsInput } from '../../contracts/admin'
import ImageField from './ImageField'
import AdminLoading from './AdminLoading'

type ContentSection = 'home' | 'about' | 'store' | 'system'

const contentSections = [
  { id: 'home' as const, label: 'الصفحة الرئيسية', description: 'الشرائح والأسئلة', icon: LayoutDashboard },
  { id: 'about' as const, label: 'صفحة من نحن', description: 'النصوص والصور', icon: Info },
  { id: 'store' as const, label: 'بيانات المتجر', description: 'التواصل والفوتر', icon: Store },
  { id: 'system' as const, label: 'الإعدادات والأمان', description: 'كلمة المرور والنسخ', icon: ShieldCheck },
]

export default function ContentPage() {
  const query = trpc.admin.settings.useQuery()
  const [form, setForm] = useState<SettingsInput | null>(null)
  const [activeSection, setActiveSection] = useState<ContentSection>('home')
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const navigate = useNavigate()
  const utils = trpc.useUtils()
  const save = trpc.admin.updateSettings.useMutation()
  const changePassword = trpc.auth.changePassword.useMutation()
  useEffect(() => { if (query.data && !form) setForm(query.data) }, [query.data, form])
  if (!form) return <AdminLoading />

  const updateContact = (key: keyof SettingsInput['contact'], value: string) => setForm((current) => current ? { ...current, contact: { ...current.contact, [key]: value } } : current)
  const updateFooter = (key: keyof SettingsInput['footer'], value: string) => setForm((current) => current ? { ...current, footer: { ...current.footer, [key]: value } } : current)
  const updateHero = (index: number, key: keyof SettingsInput['hero'][number], value: string) => setForm((current) => current ? { ...current, hero: current.hero.map((hero, heroIndex) => heroIndex === index ? { ...hero, [key]: value } : hero) } : current)
  const updateFeature = <K extends keyof SettingsInput['features'][number]>(index: number, key: K, value: SettingsInput['features'][number][K]) => setForm((current) => current ? { ...current, features: current.features.map((feature, featureIndex) => featureIndex === index ? { ...feature, [key]: value } : feature) } : current)
  const addHero = () => setForm((current) => current ? { ...current, hero: [...current.hero, { image: '', titleAr: '', titleLine2Ar: '', titleHe: '', titleLine2He: '', textAr: '', textHe: '', ctaAr: '', ctaHe: '', link: '/category/all' }] } : current)
  const removeHero = (index: number) => {
    if (form.hero.length <= 2) { toast.error('يجب إبقاء شريحتين على الأقل'); return }
    setForm((current) => current ? { ...current, hero: current.hero.filter((_, heroIndex) => heroIndex !== index) } : current)
  }
  const moveHero = (index: number, direction: -1 | 1) => setForm((current) => {
    if (!current) return current
    const target = index + direction
    if (target < 1 || target >= current.hero.length) return current
    const hero = [...current.hero]
    ;[hero[index], hero[target]] = [hero[target], hero[index]]
    return { ...current, hero }
  })
  const updateFaq = (index: number, key: 'questionAr' | 'questionHe' | 'answerAr' | 'answerHe', value: string) => setForm((current) => current ? { ...current, faqs: current.faqs.map((faq, faqIndex) => faqIndex === index ? { ...faq, [key]: value } : faq) } : current)
  const updateAbout = (key: keyof Omit<SettingsInput['about'], 'values' | 'stepsAr' | 'stepsHe'>, value: string) => setForm((current) => current ? { ...current, about: { ...current.about, [key]: value } } : current)
  const updateAboutValue = (index: number, key: keyof SettingsInput['about']['values'][number], value: string) => setForm((current) => current ? { ...current, about: { ...current.about, values: current.about.values.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item) } } : current)
  const updateAboutStep = (lang: 'stepsAr' | 'stepsHe', index: number, value: string) => setForm((current) => current ? { ...current, about: { ...current.about, [lang]: current.about[lang].map((step, stepIndex) => stepIndex === index ? value : step) } } : current)
  const downloadBackup = async () => {
    try {
      const data = await utils.admin.backup.fetch()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `farsha-backup-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      URL.revokeObjectURL(url)
      toast.success('تم تنزيل النسخة الاحتياطية')
    } catch { toast.error('تعذر تنزيل النسخة الاحتياطية') }
  }
  const addFaq = () => setForm((current) => current ? { ...current, faqs: [...current.faqs, { id: `faq-${Date.now().toString(36)}`, questionAr: '', questionHe: '', answerAr: '', answerHe: '' }] } : current)
  const removeFaq = (index: number) => {
    if (form.faqs.length === 1) { toast.error('يجب إبقاء سؤال واحد على الأقل'); return }
    setForm((current) => current ? { ...current, faqs: current.faqs.filter((_, faqIndex) => faqIndex !== index) } : current)
  }
  const moveFaq = (index: number, direction: -1 | 1) => setForm((current) => {
    if (!current) return current
    const target = index + direction
    if (target < 0 || target >= current.faqs.length) return current
    const faqs = [...current.faqs]
    ;[faqs[index], faqs[target]] = [faqs[target], faqs[index]]
    return { ...current, faqs }
  })
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await save.mutateAsync(form)
      await Promise.all([utils.admin.settings.invalidate(), utils.catalog.storefront.invalidate()])
      toast.success('تم حفظ المحتوى والإعدادات')
    } catch (error) { toast.error(error instanceof Error ? error.message : 'تعذر حفظ الإعدادات') }
  }

  const submitPasswordChange = async () => {
    if (passwordForm.newPassword.length < 10) { toast.error('كلمة المرور الجديدة يجب أن تكون 10 أحرف على الأقل'); return }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { toast.error('تأكيد كلمة المرور غير مطابق'); return }
    try {
      await changePassword.mutateAsync({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword })
      await utils.auth.me.invalidate()
      toast.success('تم تغيير كلمة المرور. سجّل الدخول من جديد.')
      navigate('/admin-login')
    } catch (error) { toast.error(error instanceof Error ? error.message : 'تعذر تغيير كلمة المرور') }
  }

  return <form className="admin-page admin-editor" onSubmit={submit}>
    <div className="admin-page-heading"><div><h1>المحتوى والإعدادات</h1><p>اختر القسم الذي تريد تعديله. لن تفقد تعديلاتك أثناء التنقل بين الأقسام، ولن تُعتمد قبل الضغط على حفظ.</p></div><button className="admin-button" disabled={save.isPending}>{save.isPending ? <LoaderCircle className="spin" size={17} /> : <Save size={17} />}حفظ التعديلات</button></div>

    <nav className="admin-content-tabs" role="tablist" aria-label="أقسام المحتوى والإعدادات">
      {contentSections.map((section) => <button
        type="button"
        role="tab"
        id={`content-tab-${section.id}`}
        aria-selected={activeSection === section.id}
        aria-controls={`content-panel-${section.id}`}
        className={activeSection === section.id ? 'active' : ''}
        onClick={() => setActiveSection(section.id)}
        key={section.id}
      ><section.icon size={19} strokeWidth={1.6} /><span><strong>{section.label}</strong><small>{section.description}</small></span></button>)}
    </nav>

    {activeSection === 'home' && <div className="admin-content-tabpanel" role="tabpanel" id="content-panel-home" aria-labelledby="content-tab-home">
      <section className="admin-panel admin-form-section"><div className="admin-section-heading"><div><h2>شرائح الواجهة الرئيسية</h2><p>الشريحة الأولى تعرض اللوجو فقط. اترك نصوص أي شريحة فارغة لتظهر الصورة وحدها دون نص.</p></div><button type="button" className="admin-button secondary" onClick={addHero} disabled={form.hero.length >= 6}><Plus size={17} />إضافة شريحة</button></div>
        {form.hero.map((hero, index) => <article className="admin-hero-slide" key={index}>
          <div className="admin-hero-slide-heading"><strong>{index === 0 ? 'الشريحة 1 — اللوجو' : `الشريحة ${index + 1}`}</strong>{index > 0 && <div className="admin-faq-actions">
            <button type="button" onClick={() => moveHero(index, -1)} disabled={index <= 1} aria-label={`تقديم الشريحة ${index + 1}`}><ArrowUp size={17} /></button>
            <button type="button" onClick={() => moveHero(index, 1)} disabled={index === form.hero.length - 1} aria-label={`تأخير الشريحة ${index + 1}`}><ArrowDown size={17} /></button>
            <button type="button" className="danger" onClick={() => removeHero(index)} aria-label={`حذف الشريحة ${index + 1}`}><Trash2 size={17} /></button>
          </div>}</div>
          <div className="admin-hero-editor"><ImageField label={`صورة الشريحة ${index + 1}`} value={hero.image} onChange={(value) => updateHero(index, 'image', value)} />{index === 0 ? <p className="admin-inline-note">هذه الشريحة تعرض اللوجو مع عبارة الموقع فقط — غيّر صورتها من هنا، وأضف شرائح بعدها للعناوين والنصوص.</p> : <div className="admin-form-grid">
            <label className="admin-field"><span>العنوان الأول بالعربية</span><input value={hero.titleAr} onChange={(event) => updateHero(index, 'titleAr', event.target.value)} /></label>
            <label className="admin-field"><span>הכותרת הראשונה בעברית</span><input dir="rtl" value={hero.titleHe} onChange={(event) => updateHero(index, 'titleHe', event.target.value)} /></label>
            <label className="admin-field"><span>العنوان الثاني بالعربية</span><input value={hero.titleLine2Ar} onChange={(event) => updateHero(index, 'titleLine2Ar', event.target.value)} /></label>
            <label className="admin-field"><span>הכותרת השנייה בעברית</span><input dir="rtl" value={hero.titleLine2He} onChange={(event) => updateHero(index, 'titleLine2He', event.target.value)} /></label>
            <label className="admin-field"><span>النص بالعربية</span><textarea rows={3} value={hero.textAr} onChange={(event) => updateHero(index, 'textAr', event.target.value)} /></label>
            <label className="admin-field"><span>הטקסט בעברית</span><textarea rows={3} dir="rtl" value={hero.textHe} onChange={(event) => updateHero(index, 'textHe', event.target.value)} /></label>
            <label className="admin-field"><span>نص الزر بالعربية</span><input value={hero.ctaAr} onChange={(event) => updateHero(index, 'ctaAr', event.target.value)} /></label>
            <label className="admin-field"><span>טקסט הכפתור בעברית</span><input dir="rtl" value={hero.ctaHe} onChange={(event) => updateHero(index, 'ctaHe', event.target.value)} /></label>
            <label className="admin-field wide"><span>رابط الزر</span><input dir="ltr" placeholder="/category/all" value={hero.link} onChange={(event) => updateHero(index, 'link', event.target.value)} /></label>
          </div>}</div>
        </article>)}
      </section>

      <section className="admin-panel admin-form-section"><div className="admin-section-heading"><div><h2>سلايدر المعرض والخدمات</h2><p>عدّل الصورة والنصوص والروابط، أو أخفِ أي شريحة مؤقتًا دون حذف محتواها.</p></div></div>
        <div className="admin-feature-list">{form.features.map((feature, index) => <article className="admin-hero-slide" key={index}>
          <div className="admin-hero-slide-heading"><strong>الشريحة {index + 1}</strong><span className="admin-count-chip">{feature.visible ? 'ظاهرة' : 'مخفية'}</span></div>
          <label className="admin-check admin-feature-visibility"><input type="checkbox" checked={feature.visible} onChange={(event) => updateFeature(index, 'visible', event.target.checked)} /><span><strong>إظهار الشريحة في الموقع</strong><small>أوقف هذا الخيار لإخفاء الشريحة مع الاحتفاظ بصورتها ونصوصها في لوحة التحكم.</small></span></label>
          <div className="admin-hero-editor"><ImageField label={`صورة الشريحة ${index + 1}`} value={feature.image} onChange={(value) => updateFeature(index, 'image', value)} /><div className="admin-form-grid">
            <label className="admin-field"><span>العنوان بالعربية</span><input required value={feature.titleAr} onChange={(event) => updateFeature(index, 'titleAr', event.target.value)} /></label>
            <label className="admin-field"><span>הכותרת בעברית</span><input required dir="rtl" value={feature.titleHe} onChange={(event) => updateFeature(index, 'titleHe', event.target.value)} /></label>
            <label className="admin-field"><span>النص بالعربية</span><textarea required rows={3} value={feature.textAr} onChange={(event) => updateFeature(index, 'textAr', event.target.value)} /></label>
            <label className="admin-field"><span>הטקסט בעברית</span><textarea required rows={3} dir="rtl" value={feature.textHe} onChange={(event) => updateFeature(index, 'textHe', event.target.value)} /></label>
            <label className="admin-field"><span>نص الزر بالعربية</span><input required value={feature.ctaAr} onChange={(event) => updateFeature(index, 'ctaAr', event.target.value)} /></label>
            <label className="admin-field"><span>טקסט הכפתור בעברית</span><input required dir="rtl" value={feature.ctaHe} onChange={(event) => updateFeature(index, 'ctaHe', event.target.value)} /></label>
            <label className="admin-field wide"><span>رابط الزر</span><input required dir="ltr" placeholder="/about" value={feature.link} onChange={(event) => updateFeature(index, 'link', event.target.value)} /></label>
          </div></div>
        </article>)}</div>
      </section>

      <section className="admin-panel admin-form-section admin-faq-editor"><div className="admin-section-heading"><div><h2>الأسئلة والأجوبة</h2><p>أضف الأسئلة وعدّلها ورتّب ظهورها في الصفحة الرئيسية بالعربية والعبرية.</p></div><button type="button" className="admin-button secondary" onClick={addFaq} disabled={form.faqs.length >= 20}><Plus size={17} />إضافة سؤال</button></div>
        <div className="admin-faq-list">{form.faqs.map((faq, index) => <article className="admin-faq-item" key={faq.id}>
          <div className="admin-faq-item-heading"><div><CircleHelp size={18} /><strong>السؤال {index + 1}</strong></div><div className="admin-faq-actions">
            <button type="button" onClick={() => moveFaq(index, -1)} disabled={index === 0} aria-label={`تقديم السؤال ${index + 1}`}><ArrowUp size={17} /></button>
            <button type="button" onClick={() => moveFaq(index, 1)} disabled={index === form.faqs.length - 1} aria-label={`تأخير السؤال ${index + 1}`}><ArrowDown size={17} /></button>
            <button type="button" className="danger" onClick={() => removeFaq(index)} aria-label={`حذف السؤال ${index + 1}`}><Trash2 size={17} /></button>
          </div></div>
          <div className="admin-form-grid">
            <label className="admin-field"><span>السؤال بالعربية</span><input required value={faq.questionAr} onChange={(event) => updateFaq(index, 'questionAr', event.target.value)} /></label>
            <label className="admin-field"><span>השאלה בעברית</span><input required dir="rtl" value={faq.questionHe} onChange={(event) => updateFaq(index, 'questionHe', event.target.value)} /></label>
            <label className="admin-field"><span>الإجابة بالعربية</span><textarea required rows={3} value={faq.answerAr} onChange={(event) => updateFaq(index, 'answerAr', event.target.value)} /></label>
            <label className="admin-field"><span>התשובה בעברית</span><textarea required rows={3} dir="rtl" value={faq.answerHe} onChange={(event) => updateFaq(index, 'answerHe', event.target.value)} /></label>
          </div>
        </article>)}</div>
      </section>
    </div>}

    {activeSection === 'about' && <div className="admin-content-tabpanel" role="tabpanel" id="content-panel-about" aria-labelledby="content-tab-about">
      <section className="admin-panel admin-form-section"><div className="admin-section-heading"><div><h2>صفحة من نحن</h2><p>كل نصوص وصور صفحة من نحن بالعربية والعبرية.</p></div></div>
        <div className="admin-hero-editor"><ImageField label="الصورة الرئيسية للصفحة" value={form.about.heroImage} onChange={(value) => updateAbout('heroImage', value)} /><div className="admin-form-grid">
          <label className="admin-field"><span>العنوان الصغير بالعربية</span><input value={form.about.eyebrowAr} onChange={(event) => updateAbout('eyebrowAr', event.target.value)} /></label>
          <label className="admin-field"><span>הכותרת הקטנה בעברית</span><input dir="rtl" value={form.about.eyebrowHe} onChange={(event) => updateAbout('eyebrowHe', event.target.value)} /></label>
          <label className="admin-field"><span>العنوان الأول بالعربية</span><input value={form.about.titleAr} onChange={(event) => updateAbout('titleAr', event.target.value)} /></label>
          <label className="admin-field"><span>הכותרת הראשונה בעברית</span><input dir="rtl" value={form.about.titleHe} onChange={(event) => updateAbout('titleHe', event.target.value)} /></label>
          <label className="admin-field"><span>العنوان الثاني بالعربية</span><input value={form.about.titleLine2Ar} onChange={(event) => updateAbout('titleLine2Ar', event.target.value)} /></label>
          <label className="admin-field"><span>הכותרת השנייה בעברית</span><input dir="rtl" value={form.about.titleLine2He} onChange={(event) => updateAbout('titleLine2He', event.target.value)} /></label>
          <label className="admin-field"><span>النص بالعربية</span><textarea rows={3} value={form.about.textAr} onChange={(event) => updateAbout('textAr', event.target.value)} /></label>
          <label className="admin-field"><span>הטקסט בעברית</span><textarea rows={3} dir="rtl" value={form.about.textHe} onChange={(event) => updateAbout('textHe', event.target.value)} /></label>
        </div></div>
        <div className="admin-faq-list">{form.about.values.map((value, index) => <article className="admin-faq-item" key={index}>
          <div className="admin-faq-item-heading"><div><strong>الميزة {index + 1}</strong></div></div>
          <div className="admin-form-grid">
            <label className="admin-field"><span>العنوان بالعربية</span><input value={value.titleAr} onChange={(event) => updateAboutValue(index, 'titleAr', event.target.value)} /></label>
            <label className="admin-field"><span>הכותרת בעברית</span><input dir="rtl" value={value.titleHe} onChange={(event) => updateAboutValue(index, 'titleHe', event.target.value)} /></label>
            <label className="admin-field"><span>النص بالعربية</span><textarea rows={2} value={value.textAr} onChange={(event) => updateAboutValue(index, 'textAr', event.target.value)} /></label>
            <label className="admin-field"><span>הטקסט בעברית</span><textarea rows={2} dir="rtl" value={value.textHe} onChange={(event) => updateAboutValue(index, 'textHe', event.target.value)} /></label>
          </div>
        </article>)}</div>
        <div className="admin-hero-editor"><ImageField label="صورة قسم المعرض" value={form.about.showroomImage} onChange={(value) => updateAbout('showroomImage', value)} /><div className="admin-form-grid">
          <label className="admin-field"><span>العنوان الصغير بالعربية</span><input value={form.about.showroomEyebrowAr} onChange={(event) => updateAbout('showroomEyebrowAr', event.target.value)} /></label>
          <label className="admin-field"><span>הכותרת הקטנה בעברית</span><input dir="rtl" value={form.about.showroomEyebrowHe} onChange={(event) => updateAbout('showroomEyebrowHe', event.target.value)} /></label>
          <label className="admin-field"><span>العنوان الأول بالعربية</span><input value={form.about.showroomTitleAr} onChange={(event) => updateAbout('showroomTitleAr', event.target.value)} /></label>
          <label className="admin-field"><span>הכותרת הראשונה בעברית</span><input dir="rtl" value={form.about.showroomTitleHe} onChange={(event) => updateAbout('showroomTitleHe', event.target.value)} /></label>
          <label className="admin-field"><span>العنوان الثاني بالعربية</span><input value={form.about.showroomTitleLine2Ar} onChange={(event) => updateAbout('showroomTitleLine2Ar', event.target.value)} /></label>
          <label className="admin-field"><span>הכותרת השנייה בעברית</span><input dir="rtl" value={form.about.showroomTitleLine2He} onChange={(event) => updateAbout('showroomTitleLine2He', event.target.value)} /></label>
          <label className="admin-field"><span>النص بالعربية</span><textarea rows={3} value={form.about.showroomTextAr} onChange={(event) => updateAbout('showroomTextAr', event.target.value)} /></label>
          <label className="admin-field"><span>הטקסט בעברית</span><textarea rows={3} dir="rtl" value={form.about.showroomTextHe} onChange={(event) => updateAbout('showroomTextHe', event.target.value)} /></label>
          <label className="admin-field"><span>نص الزر بالعربية</span><input value={form.about.ctaAr} onChange={(event) => updateAbout('ctaAr', event.target.value)} /></label>
          <label className="admin-field"><span>טקסט הכפתור בעברית</span><input dir="rtl" value={form.about.ctaHe} onChange={(event) => updateAbout('ctaHe', event.target.value)} /></label>
        </div></div>
        <div className="admin-form-grid">
          {[0, 1, 2].map((index) => <label className="admin-field" key={`step-ar-${index}`}><span>الخطوة {index + 1} بالعربية</span><input value={form.about.stepsAr[index] || ''} onChange={(event) => updateAboutStep('stepsAr', index, event.target.value)} /></label>)}
          {[0, 1, 2].map((index) => <label className="admin-field" key={`step-he-${index}`}><span>שלב {index + 1} בעברית</span><input dir="rtl" value={form.about.stepsHe[index] || ''} onChange={(event) => updateAboutStep('stepsHe', index, event.target.value)} /></label>)}
        </div>
      </section>
    </div>}

    {activeSection === 'store' && <div className="admin-content-tabpanel" role="tabpanel" id="content-panel-store" aria-labelledby="content-tab-store">
      <section className="admin-panel admin-form-section"><div className="admin-section-heading"><div><h2>وسائل التواصل</h2><p>تستخدم في أزرار واتساب والفوتر وروابط الهاتف وإنستغرام.</p></div></div><div className="admin-form-grid">
        <label className="admin-field"><span>رقم واتساب الدولي بدون +</span><input required dir="ltr" value={form.contact.whatsappNumber} onChange={(event) => updateContact('whatsappNumber', event.target.value)} /></label>
        <label className="admin-field"><span>رقم الهاتف الدولي</span><input required dir="ltr" value={form.contact.phoneInternational} onChange={(event) => updateContact('phoneInternational', event.target.value)} /></label>
        <label className="admin-field"><span>رقم الهاتف للعرض</span><input required dir="ltr" value={form.contact.phoneDisplay} onChange={(event) => updateContact('phoneDisplay', event.target.value)} /></label>
        <label className="admin-field"><span>رابط إنستغرام</span><input required type="url" dir="ltr" value={form.contact.instagram} onChange={(event) => updateContact('instagram', event.target.value)} /></label>
      </div></section>
      <section className="admin-panel admin-form-section"><div className="admin-section-heading"><div><h2>أسفل الموقع — الموقع والشحن</h2><p>الجملتان الظاهرتان في ذيل الموقع. اترك العنوان فارغًا لإخفاء السطر.</p></div></div><div className="admin-form-grid">
        <label className="admin-field"><span>عنوان الموقع بالعربية</span><input value={form.footer.locationTitleAr} onChange={(event) => updateFooter('locationTitleAr', event.target.value)} /></label>
        <label className="admin-field"><span>כותרת המיקום בעברית</span><input dir="rtl" value={form.footer.locationTitleHe} onChange={(event) => updateFooter('locationTitleHe', event.target.value)} /></label>
        <label className="admin-field"><span>وصف الموقع بالعربية</span><input value={form.footer.locationTextAr} onChange={(event) => updateFooter('locationTextAr', event.target.value)} /></label>
        <label className="admin-field"><span>תיאור המיקום בעברית</span><input dir="rtl" value={form.footer.locationTextHe} onChange={(event) => updateFooter('locationTextHe', event.target.value)} /></label>
        <label className="admin-field"><span>عنوان الشحن بالعربية</span><input value={form.footer.shippingTitleAr} onChange={(event) => updateFooter('shippingTitleAr', event.target.value)} /></label>
        <label className="admin-field"><span>כותרת המשלוח בעברית</span><input dir="rtl" value={form.footer.shippingTitleHe} onChange={(event) => updateFooter('shippingTitleHe', event.target.value)} /></label>
        <label className="admin-field"><span>وصف الشحن بالعربية</span><input value={form.footer.shippingTextAr} onChange={(event) => updateFooter('shippingTextAr', event.target.value)} /></label>
        <label className="admin-field"><span>תיאור המשלוח בעברית</span><input dir="rtl" value={form.footer.shippingTextHe} onChange={(event) => updateFooter('shippingTextHe', event.target.value)} /></label>
      </div></section>
    </div>}

    {activeSection === 'system' && <div className="admin-content-tabpanel" role="tabpanel" id="content-panel-system" aria-labelledby="content-tab-system">
      <section className="admin-panel admin-form-section"><div className="admin-section-heading"><div><h2>تغيير كلمة المرور</h2><p>بعد التغيير سيتم تسجيل خروجك من جميع الجلسات.</p></div><LockKeyhole size={20} /></div><div className="admin-form-grid three">
        <label className="admin-field"><span>كلمة المرور الحالية</span><input type="password" autoComplete="current-password" dir="ltr" value={passwordForm.currentPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))} /></label>
        <label className="admin-field"><span>كلمة المرور الجديدة</span><input type="password" autoComplete="new-password" dir="ltr" value={passwordForm.newPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))} /></label>
        <label className="admin-field"><span>تأكيد كلمة المرور الجديدة</span><input type="password" autoComplete="new-password" dir="ltr" value={passwordForm.confirmPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))} /></label>
      </div><button type="button" className="admin-button secondary" disabled={changePassword.isPending} onClick={() => void submitPasswordChange()}>{changePassword.isPending ? <LoaderCircle className="spin" size={17} /> : <LockKeyhole size={17} />}تغيير كلمة المرور</button></section>
      <section className="admin-panel admin-form-section"><div className="admin-section-heading"><div><h2>النسخة الاحتياطية</h2><p>نزّل كل بيانات المتجر (المنتجات، الأقسام، التخفيضات، الإعدادات، الطلبات) كملف JSON للاحتفاظ بها.</p></div><Download size={20} /></div>
        <button type="button" className="admin-button secondary" onClick={() => void downloadBackup()}><Download size={17} />تنزيل نسخة احتياطية .json</button>
      </section>
    </div>}

    <button className="admin-button admin-save-wide" disabled={save.isPending}>{save.isPending ? <LoaderCircle className="spin" size={17} /> : <Save size={17} />}حفظ كل التعديلات</button>
  </form>
}
