import { ArrowLeft, Check, Move, Ruler, Send } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import RoomPlanner from '../components/RoomPlanner'
import './DesignPage.css'

export default function DesignPage() {
  const { t } = useTranslation()

  return <main className="internal-page design-page">
    <div className="container-wide">
      <nav className="breadcrumbs" aria-label={t('مسار الصفحة')}>
        <Link to="/">{t('الرئيسية')}</Link><span>/</span><span>{t('تصميم حسب ذوقك')}</span>
      </nav>

      <section className="design-page-hero" aria-labelledby="design-page-title">
        <div className="design-page-hero-copy">
          <span>{t('مخطط فرشة التفاعلي')}</span>
          <h1 id="design-page-title">{t('غرفتك تبدأ بمقاس،')}<br />{t('لا بتخمين.')}</h1>
          <p>{t('حوّل مقاسات مساحتك إلى مخطط أولي واضح. أضف القطع، حرّكها ودوّرها، ثم أرسل لنا التفاصيل لنكمل معك اختيار التصميم والخامات.')}</p>
          <a href="#room-planner">{t('افتح مخطط الغرفة')}<ArrowLeft size={18} /></a>
        </div>
        <div className="design-page-hero-visual">
          <img src="/images/living-neutral.webp" alt={t('غرفة معيشة هادئة بأثاث طبيعي')} />
          <div className="design-hero-measure" aria-hidden="true"><Ruler size={21} /><span dir="ltr">480 × 420 cm</span></div>
        </div>
      </section>

      <section className="design-how" aria-label={t('طريقة استخدام مخطط الغرفة')}>
        <div><Ruler size={23} strokeWidth={1.4} /><span>01</span><h2>{t('حدّد المساحة')}</h2><p>{t('أدخل العرض والطول بالمتر ليظهر المخطط بالمقياس الصحيح.')}</p></div>
        <div><Move size={23} strokeWidth={1.4} /><span>02</span><h2>{t('رتّب أثاثك')}</h2><p>{t('أضف القطع واسحبها إلى مكانها، وعدّل أبعادها واتجاهها.')}</p></div>
        <div><Send size={23} strokeWidth={1.4} /><span>03</span><h2>{t('شاركنا النتيجة')}</h2><p>{t('أرسل رابطاً يفتح الرسمة والمقاسات مباشرة عبر واتساب.')}</p></div>
      </section>

      <RoomPlanner />

      <section className="design-notes" aria-label={t('معلومات مهمة عن المخطط')}>
        <Check size={22} />
        <div><h2>{t('بداية واضحة قبل التنفيذ')}</h2><p>{t('هذا المخطط أولي للمساعدة على تخيّل التوزيع، وليس مخططاً هندسياً أو اعتماداً نهائياً للمقاسات. يراجع فريق فرشة القياسات والفتحات ومساحة الحركة معك قبل التنفيذ.')}</p></div>
      </section>
    </div>
  </main>
}
