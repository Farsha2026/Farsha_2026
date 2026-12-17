import { ArrowLeft, BadgeCheck, Ruler, Sofa } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { whatsappLink } from '../data'
import { useCatalog } from '../catalog'

export default function AboutPage() {
  const { t } = useTranslation()
  const { settings } = useCatalog()
  return <main className="internal-page about-page">
    <div className="container-wide"><nav className="breadcrumbs" aria-label={t('مسار الصفحة')}><Link to="/">{t('الرئيسية')}</Link><span>/</span><span>{t('من نحن')}</span></nav></div>
    <section className="about-hero container-wide">
      <div><span className="eyebrow">{t('عن فرشة')}</span><h1>{t('نصنع أثاثاً')}<br />{t('من تفاصيل حياتك.')}</h1><p>{t('فرشة هي طريقة أكثر هدوءاً ووضوحاً لاختيار الأثاث: تصميم جميل، خامات مفهومة، ومقاسات تراعي بيتك الحقيقي.')}</p></div>
      <img src="/images/living-neutral.webp" alt={t('غرفة معيشة بأثاث عاجي من فرشة')} />
    </section>
    <section className="about-values container-wide">
      <article><Ruler size={27} strokeWidth={1.3} /><h2>{t('مساحتك أولاً')}</h2><p>{t('لا نبدأ من كتالوج جاهز فقط؛ نبدأ من المقاسات والحركة والاستخدام اليومي.')}</p></article>
      <article><Sofa size={27} strokeWidth={1.3} /><h2>{t('راحة يمكن الشعور بها')}</h2><p>{t('نوازن بين الشكل، عمق الجلسة، مرونة الإسفنج وملمس القماش.')}</p></article>
      <article><BadgeCheck size={27} strokeWidth={1.3} /><h2>{t('تفاصيل بلا مفاجآت')}</h2><p>{t('نوضح الخامة واللون والسعر والمدة قبل التنفيذ، ونبقيك على اطلاع.')}</p></article>
    </section>
    <section className="showroom-section container-wide" id="showroom">
      <img src="/images/banner-closet.webp" alt={t('تفاصيل خزانة منفذة بخامات فاتحة')} loading="lazy" />
      <div><span className="eyebrow">{t('من المعاينة إلى التركيب')}</span><h2>{t('اختيارك يبدأ')}<br />{t('بلمسة حقيقية.')}</h2><p>{t('أرسل صورة المساحة والمقاسات المتاحة، وسنساعدك في ترتيب الخطوة التالية: اختيار المنتج، ضبط المقاس، ثم اعتماد الخامة واللون.')}</p><ol><li><span>1</span>{t('شاركنا المساحة واحتياجك.')}</li><li><span>2</span>{t('اعتمد التصميم والخامات.')}</li><li><span>3</span>{t('تابع التنفيذ ونسّق التسليم.')}</li></ol><a className="primary-button" href={whatsappLink(t('مرحباً فرشة، أريد بدء استشارة لمساحتي.'), settings.contact.whatsappNumber)} target="_blank" rel="noreferrer">{t('ابدأ الاستشارة')} <ArrowLeft size={18} /></a></div>
    </section>
  </main>
}
