import { InstagramIcon, WhatsAppIcon } from './BrandIcons'
import { Link } from 'react-router'
import { MapPin, Truck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { whatsappLink } from '../data'
import { useCatalog } from '../catalog'

export default function Footer() {
  const { t, i18n } = useTranslation()
  const { categories, settings } = useCatalog()
  const contact = settings.contact
  const footer = settings.footer
  const isHebrew = i18n.resolvedLanguage === 'he'
  const locationTitle = isHebrew ? footer.locationTitleHe : footer.locationTitleAr
  const locationText = isHebrew ? footer.locationTextHe : footer.locationTextAr
  const shippingTitle = isHebrew ? footer.shippingTitleHe : footer.shippingTitleAr
  const shippingText = isHebrew ? footer.shippingTextHe : footer.shippingTextAr
  return <footer className="store-footer">
    <div className="footer-main container-wide">
      <div className="footer-brand">
        <Link to="/" aria-label={t('فرشة — الرئيسية')}><img src="/images/farsha-logo-light.png" alt={t('فرشة')} /></Link>
        <p>{t('حيث تلتقي الفخامة مع الراحة، بتفاصيل تصنع الفرق لأثاث يليق ببيتك.')}</p>
        <span className="footer-signature">FARSHA — FURNITURE</span>
      </div>
      <div className="footer-links">
        <h3>{t('روابط مهمة')}</h3>
        <Link to="/about">{t('من نحن')}</Link>
        <Link to="/experience">{t('تجربة فرشة')}</Link>
        <Link to="/design">{t('تصميم حسب ذوقك')}</Link>
        <Link to="/" state={{ scrollTo: 'faq' }}>{t('الأسئلة الشائعة')}</Link>
        <Link to="/about" state={{ scrollTo: 'showroom' }}>{t('زيارة المعرض')}</Link>
        <Link to="/category/all">{t('جميع المنتجات')}</Link>
      </div>
      <div className="footer-links footer-categories">
        <h3>{t('تسوّق حسب القسم')}</h3>
        {categories.map((category) => <Link key={category.id} to={`/category/${category.id}`}>{t(category.name)}</Link>)}
      </div>
      <div className="footer-contact">
        <h3>{t('تواصل معنا')}</h3>
        <p>{t('تحتاج مساعدة في المقاس أو الخامة؟ اطلب مباشرة عبر واتساب.')}</p>
        <div className="footer-socials">
          <a href={whatsappLink(t('مرحباً فرشة، أريد الاستفسار عن الأثاث والتفصيل.'), contact.whatsappNumber)} target="_blank" rel="noreferrer" aria-label={t('التواصل عبر واتساب')}><WhatsAppIcon size={23} /><span>{t('واتساب')}</span></a>
          <a href={contact.instagram} target="_blank" rel="noreferrer" aria-label={t('إنستغرام')}><InstagramIcon size={23} /><span>{t('إنستغرام')}</span></a>
        </div>
      </div>
    </div>
    {(locationTitle || shippingTitle) && <div className="footer-location container-wide">
      {locationTitle ? <div className="footer-location-item">
        <MapPin size={20} />
        <div>
          <strong>{locationTitle}</strong>
          {locationText ? <span>{locationText}</span> : null}
        </div>
      </div> : null}
      {shippingTitle ? <div className="footer-location-item">
        <Truck size={22} />
        <div>
          <strong>{shippingTitle}</strong>
          {shippingText ? <span>{shippingText}</span> : null}
        </div>
      </div> : null}
    </div>}
    <div className="footer-bottom container-wide">
      <p>{t('جميع الحقوق محفوظة | {{year}}', { year: 2026 })} <Link to="/">{t('فرشة للأثاث')}</Link></p>
    </div>
  </footer>
}
