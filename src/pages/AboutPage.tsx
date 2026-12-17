import { ArrowLeft, BadgeCheck, Ruler, Sofa } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { whatsappLink } from '../data'
import { useCatalog } from '../catalog'

const valueIcons = [Ruler, Sofa, BadgeCheck]

export default function AboutPage() {
  const { t, i18n } = useTranslation()
  const { settings } = useCatalog()
  const isHebrew = i18n.resolvedLanguage === 'he'
  const about = settings.about
  const pick = (ar: string, he: string) => (isHebrew ? he : ar)

  return <main className="internal-page about-page">
    <div className="container-wide"><nav className="breadcrumbs" aria-label={t('مسار الصفحة')}><Link to="/">{t('الرئيسية')}</Link><span>/</span><span>{t('من نحن')}</span></nav></div>
    <section className="about-hero container-wide" data-reveal>
      <div><span className="eyebrow">{pick(about.eyebrowAr, about.eyebrowHe)}</span><h1>{pick(about.titleAr, about.titleHe)}<br />{pick(about.titleLine2Ar, about.titleLine2He)}</h1><p>{pick(about.textAr, about.textHe)}</p></div>
      <img src={about.heroImage} alt={pick(about.titleAr, about.titleHe)} />
    </section>
    <section className="about-values container-wide" data-reveal>
      {about.values.map((value, index) => {
        const Icon = valueIcons[index % valueIcons.length]
        return <article key={index}><Icon size={27} strokeWidth={1.3} /><h2>{pick(value.titleAr, value.titleHe)}</h2><p>{pick(value.textAr, value.textHe)}</p></article>
      })}
    </section>
    <section className="showroom-section container-wide" id="showroom" data-reveal>
      <img src={about.showroomImage} alt={pick(about.showroomTitleAr, about.showroomTitleHe)} loading="lazy" />
      <div><span className="eyebrow">{pick(about.showroomEyebrowAr, about.showroomEyebrowHe)}</span><h2>{pick(about.showroomTitleAr, about.showroomTitleHe)}<br />{pick(about.showroomTitleLine2Ar, about.showroomTitleLine2He)}</h2><p>{pick(about.showroomTextAr, about.showroomTextHe)}</p><ol>{(isHebrew ? about.stepsHe : about.stepsAr).map((step, index) => <li key={index}><span>{index + 1}</span>{step}</li>)}</ol><a className="primary-button" href={whatsappLink(t('مرحباً فرشة، أريد بدء استشارة لمساحتي.'), settings.contact.whatsappNumber)} target="_blank" rel="noreferrer">{pick(about.ctaAr, about.ctaHe)} <ArrowLeft size={18} /></a></div>
    </section>
  </main>
}
