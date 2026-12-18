import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ShoppingBag, X } from 'lucide-react'
import { Route, Routes, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import './App.css'
import Footer from './components/Footer'
import Header from './components/Header'
import Overlays from './components/Overlays'
import AboutPage from './pages/AboutPage'
import CategoryPage from './pages/CategoryPage'
import DesignPage from './pages/DesignPage'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import ProductPage from './pages/ProductPage'
import Login from './pages/Login'
const AdminApp = lazy(() => import('./admin/AdminApp'))
import { StoreProvider, useStore } from './store'
import { formatNumber, whatsappLink } from './data'
import { CatalogProvider, useCatalog } from './catalog'
import { WhatsAppIcon } from './components/BrandIcons'
import { initWhatsappTracking, trackPageview } from './analytics'

function AnalyticsTracker() {
  const location = useLocation()
  const { i18n } = useTranslation()
  useEffect(() => { initWhatsappTracking() }, [])
  useEffect(() => {
    const lang = i18n.resolvedLanguage === 'he' ? 'he' : 'ar'
    const raw = `${window.location.pathname}${window.location.search}`
    trackPageview(raw, lang)
  }, [location.pathname, location.search, i18n.resolvedLanguage])
  return null
}

function Intro() {
  const [phase, setPhase] = useState<'show' | 'leaving' | 'done'>('show')
  const [reduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [heroAligned, setHeroAligned] = useState(false)
  const centerRef = useRef<HTMLDivElement>(null)
  const { t } = useTranslation()

  useLayoutEffect(() => {
    const center = centerRef.current
    const target = document.querySelector<HTMLElement>('.hero-brand-logo')
    if (!center || !target) return
    const align = () => {
      const rect = target.getBoundingClientRect()
      if (rect.width < 10) return
      center.style.left = `${rect.left}px`
      center.style.top = `${rect.top}px`
      center.style.width = `${rect.width}px`
      center.style.height = `${rect.height}px`
      setHeroAligned(true)
    }
    align()
    const observer = new ResizeObserver(align)
    observer.observe(target)
    if (target.parentElement) observer.observe(target.parentElement)
    target.addEventListener('load', align)
    window.addEventListener('resize', align)
    return () => {
      observer.disconnect()
      target.removeEventListener('load', align)
      window.removeEventListener('resize', align)
    }
  }, [])

  const completeIntro = () => {
    document.body.style.overflow = ''
    window.dispatchEvent(new Event('farsha:intro-complete'))
    setPhase('done')
  }

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const fadeTimer = setTimeout(() => {
      window.dispatchEvent(new Event('farsha:intro-leaving'))
      setPhase('leaving')
    }, reduceMotion ? 60 : 2000)
    const doneTimer = setTimeout(completeIntro, reduceMotion ? 150 : 3200)
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') completeIntro() }
    document.addEventListener('keydown', onKey)
    return () => { clearTimeout(fadeTimer); clearTimeout(doneTimer); document.body.style.overflow = ''; document.removeEventListener('keydown', onKey) }
  }, [reduceMotion])
  if (phase === 'done') return null
  return <div className={`intro-screen ${phase === 'leaving' ? 'leaving' : ''}`} role="dialog" aria-modal="true" aria-label={t('مقدمة فرشة')}>
    <button onClick={completeIntro} className="intro-skip">{t('تخطي')} <X size={15} /></button>
    <div ref={centerRef} className={`intro-center ${heroAligned ? 'hero-aligned' : ''}`}>
      <img src="/images/farsha-logo.png" alt={t('فرشة — Farsha Furniture')} />
      <span>FARSHA — FURNITURE</span>
    </div>
  </div>
}

function ScrollManager() {
  const location = useLocation()
  useEffect(() => {
    const target = (location.state as { scrollTo?: string } | null)?.scrollTo
    if (target) {
      const timer = setTimeout(() => document.getElementById(target)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 120)
      return () => clearTimeout(timer)
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname, location.key])
  return null
}

function ScrollRevealManager() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) { entry.target.classList.add('is-revealed'); revealObserver.unobserve(entry.target) }
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' })
    const scan = (root: ParentNode) => root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)').forEach((el) => revealObserver.observe(el))
    scan(document)
    const mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) mutation.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return
        if (node.matches('[data-reveal]:not(.is-revealed)')) revealObserver.observe(node)
        scan(node)
      })
    })
    mutationObserver.observe(document.body, { childList: true, subtree: true })
    return () => { revealObserver.disconnect(); mutationObserver.disconnect() }
  }, [])
  return null
}

function StorefrontWhatsApp() {
  const { settings } = useCatalog()
  const { t } = useTranslation()
  return <a className="floating-whatsapp" href={whatsappLink(t('مرحباً فرشة، أريد الاستفسار عن الأثاث.'), settings.contact.whatsappNumber)} target="_blank" rel="noreferrer" aria-label={t('التواصل عبر واتساب')}><WhatsAppIcon size={25} /></a>
}

function StorefrontCart() {
  const { cart, setCartOpen } = useStore()
  const { t } = useTranslation()
  const count = cart.reduce((sum, item) => sum + item.qty, 0)
  return <button className="floating-cart" onClick={() => setCartOpen(true)} aria-label={t('قائمة الطلب، {{count}} منتجات', { count: formatNumber(count) })}>
    <ShoppingBag size={24} strokeWidth={1.5} />
    <span className="floating-cart-count">{formatNumber(count)}</span>
  </button>
}

export default function App() {
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const systemPage = pathname.startsWith('/admin') || pathname === '/login'

  useEffect(() => {
    const language = i18n.resolvedLanguage === 'he' ? 'he' : 'ar'
    document.documentElement.lang = language
    document.documentElement.dir = 'rtl'
    document.title = t('فرشة للأثاث | Farsha Furniture')
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('فرشة للأثاث — غرف نوم، كنب، خزائن وتفصيل حسب المساحة والذوق.'))

    const origin = window.location.origin
    const hebrewUrl = `${origin}${pathname}`
    const arabicUrl = `${origin}${pathname === '/' ? '/ar' : `/ar${pathname}`}`
    const setLink = (rel: string, href: string, hreflang?: string) => {
      const selector = `link[data-seo="${rel}${hreflang ? `-${hreflang}` : ''}"]`
      let link = document.querySelector<HTMLLinkElement>(selector)
      if (!link) {
        link = document.createElement('link')
        link.dataset.seo = `${rel}${hreflang ? `-${hreflang}` : ''}`
        document.head.appendChild(link)
      }
      link.rel = rel
      link.href = href
      if (hreflang) link.hreflang = hreflang
    }
    setLink('canonical', language === 'he' ? hebrewUrl : arabicUrl)
    setLink('alternate', hebrewUrl, 'he')
    setLink('alternate', arabicUrl, 'ar')
    setLink('alternate', hebrewUrl, 'x-default')
  }, [i18n.resolvedLanguage, t, pathname])

  return <CatalogProvider><StoreProvider>
    {!systemPage && <Intro />}
    <ScrollManager />
    <ScrollRevealManager />
    <AnalyticsTracker />
    {!systemPage && <Header />}
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/category/:id" element={<CategoryPage />} />
      <Route path="/product/:id" element={<ProductPage />} />
      <Route path="/design" element={<DesignPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin-login" element={<Login />} />
      <Route path="/admin.html/*" element={<Suspense fallback={<div className="admin-loading"><span>جارٍ تحميل لوحة التحكم…</span></div>}><AdminApp /></Suspense>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    {!systemPage && <Footer />}
    {!systemPage && <Overlays />}
    {!systemPage && <StorefrontWhatsApp />}
    {!systemPage && <StorefrontCart />}
  </StoreProvider></CatalogProvider>
}
