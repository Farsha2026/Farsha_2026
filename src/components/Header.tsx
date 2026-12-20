import { useEffect, useState } from 'react'
import { Heart, Menu, Search } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useStore } from '../store'
import { useLanguageSwitch } from '../lang-router'

export default function Header() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const { favorites, setMenuOpen, setFavoritesOpen, setSearchOpen } = useStore()
  const { t, i18n } = useTranslation()
  const switchLanguage = useLanguageSwitch()
  const overHero = pathname === '/' && !scrolled
  const languageLabel = t(i18n.resolvedLanguage === 'he' ? 'التبديل إلى العربية' : 'التبديل إلى العبرية')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 44)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  return <header className={`site-header ${overHero ? 'header-over' : 'header-solid'}`}>
    <div className="header-inner">
      <div className="header-side header-start">
        <button className="header-action menu-trigger" onClick={() => setMenuOpen(true)} aria-label={t('فتح القائمة')}>
          <Menu size={24} strokeWidth={1.5} />
        </button>
        <button className="header-action mobile-account" onClick={() => setFavoritesOpen(true)} aria-label={t('فتح المفضلة')}>
          <Heart size={22} strokeWidth={1.5} />
        </button>
      </div>

      <Link to="/" className="header-logo" aria-label={t('فرشة — الصفحة الرئيسية')}>
        <img src={overHero ? '/images/farsha-logo-light.png' : '/images/farsha-logo.png'} alt={t('فرشة — Farsha Furniture')} />
      </Link>

      <div className="header-side header-end">
        <button className="header-action search-trigger" onClick={() => setSearchOpen(true)} aria-label={t('فتح البحث')} title={t('فتح البحث')}>
          <Search size={22} strokeWidth={1.5} />
        </button>
        <button className="header-action desktop-account" onClick={() => setFavoritesOpen(true)} aria-label={t('فتح المفضلة')}>
          <Heart size={22} strokeWidth={1.5} />
          {favorites.length > 0 && <span className="header-dot" />}
        </button>
        <button className="header-action language-trigger" onClick={() => switchLanguage(i18n.resolvedLanguage === 'he' ? 'ar' : 'he')} aria-label={languageLabel} title={languageLabel} dir="ltr">
          <span className={`language-option ${i18n.resolvedLanguage === 'he' ? '' : 'active'}`} lang="ar">عربي</span>
          <span className="language-separator" aria-hidden="true">/</span>
          <span className={`language-option ${i18n.resolvedLanguage === 'he' ? 'active' : ''}`} lang="he">עברית</span>
        </button>
      </div>
    </div>
  </header>
}
