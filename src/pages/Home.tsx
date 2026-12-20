import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Armchair, BadgeCheck, ChevronLeft, ChevronRight, MessageCircle, Move, Pause, PencilRuler, Play, Plus, Ruler, Send, Sofa, Store, Truck, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { whatsappLink } from '../data'
import ProductCard from '../components/ProductCard'
import { useCatalog } from '../catalog'

const heroIcons = [Truck, Truck, Sofa, Ruler]

const heroVideoSources = [
  { src: '/videos/hero-luxury.mp4', poster: '/images/hero-luxury-poster.jpg' },
  { src: '/videos/hero-bedroom.mp4', poster: '/images/hero-bedroom-poster.jpg' },
  { src: '/videos/hero-dining.mp4', poster: '/images/hero-dining-poster.jpg' },
]

const stableCategoryLines = (name: string) => {
  const words = name.trim().split(/\s+/)
  if (words.length < 2 || name.trim().length <= 11) return [name]
  let splitAt = 1
  let smallestDifference = Number.POSITIVE_INFINITY
  for (let index = 1; index < words.length; index++) {
    const left = words.slice(0, index).join(' ')
    const right = words.slice(index).join(' ')
    const difference = Math.abs(left.length - right.length)
    if (difference < smallestDifference) {
      splitAt = index
      smallestDifference = difference
    }
  }
  return [words.slice(0, splitAt).join(' '), words.slice(splitAt).join(' ')]
}

const storePhotos = [
  { image: '/images/hero-living.webp', alt: 'صالة واسعة بأثاث عاجي وتفاصيل خشبية', caption: 'تنسيقات صالة تجمع الراحة والخطوط الهادئة.' },
  { image: '/images/hero-interior.webp', alt: 'ركن معيشة بألوان طبيعية وإضاءة دافئة', caption: 'ألوان وخامات تساعدك على تخيّل بيتك.' },
  { image: '/images/hero-bedroom.webp', alt: 'غرفة نوم عاجية بسرير منجّد', caption: 'غرف نوم متكاملة بتفاصيل مصممة لمساحتك.' },
  { image: '/images/banner-closet.webp', alt: 'خزانة ملابس مفتوحة بتنظيم داخلي', caption: 'خزائن وتوزيعات داخلية حسب استخدامك اليومي.' },
  { image: '/images/dining-neutral.webp', alt: 'طاولة طعام بكراسٍ منجدة', caption: 'قطع مختارة لتكتمل أجواء بيتك.' },
]

export default function Home() {
  const [slide, setSlide] = useState(0)
  const [reduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [brandRevealed, setBrandRevealed] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (brandRevealed) return
    const reveal = () => setBrandRevealed(true)
    const fallbackTimer = window.setTimeout(reveal, 4000)
    window.addEventListener('farsha:intro-leaving', reveal)
    window.addEventListener('farsha:intro-complete', reveal)
    return () => {
      window.clearTimeout(fallbackTimer)
      window.removeEventListener('farsha:intro-leaving', reveal)
      window.removeEventListener('farsha:intro-complete', reveal)
    }
  }, [])
  const [heroVideo, setHeroVideo] = useState(0)
  const heroVideoRefs = useRef<(HTMLVideoElement | null)[]>([])
  const activeVideoRef = useRef(0)
  const [feature, setFeature] = useState(0)
  const [tab, setTab] = useState('all')
  const [storeSlide, setStoreSlide] = useState(0)
  const [galleryPlaying, setGalleryPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const galleryTouch = useRef<number | null>(null)
  const heroTouch = useRef<number | null>(null)
  const featureTouch = useRef<number | null>(null)
  const { t, i18n } = useTranslation()
  const isHebrew = i18n.resolvedLanguage === 'he'
  const { categories, products, settings } = useCatalog()
  const reelBandRef = useRef<HTMLDivElement>(null)
  const heroSlides = settings.hero.map((hero, index) => ({
    image: hero.image,
    icon: heroIcons[index] || Truck,
    title: i18n.resolvedLanguage === 'he' ? [hero.titleHe, hero.titleLine2He] : [hero.titleAr, hero.titleLine2Ar],
    text: i18n.resolvedLanguage === 'he' ? hero.textHe : hero.textAr,
    cta: i18n.resolvedLanguage === 'he' ? hero.ctaHe : hero.ctaAr,
    link: hero.link,
  }))
  const features = settings.features.filter((item) => item.visible).map((item) => ({
    image: item.image,
    title: isHebrew ? item.titleHe : item.titleAr,
    text: isHebrew ? item.textHe : item.textAr,
    cta: isHebrew ? item.ctaHe : item.ctaAr,
    link: item.link,
  }))
  const activeFeatureIndex = Math.min(feature, Math.max(features.length - 1, 0))
  const currentFeature = features[activeFeatureIndex]
  const filtered = (tab === 'all' ? products : products.filter((product) => product.categoryId === tab)).slice(0, tab === 'all' ? 8 : 12)
  const saleSection = settings.saleSection
  const saleProducts = saleSection?.visible ? (saleSection.productIds || []).map((id) => products.find((product) => product.id === id)).filter((product): product is typeof products[number] => Boolean(product)) : []
  const saleTrackRef = useRef<HTMLDivElement>(null)
  const salePausedRef = useRef(false)
  const saleResumeRef = useRef(0)
  const pauseSale = () => { salePausedRef.current = true; window.clearTimeout(saleResumeRef.current); saleResumeRef.current = window.setTimeout(() => { salePausedRef.current = false }, 5000) }
  const saleScroll = (dir: number) => {
    const track = saleTrackRef.current
    if (!track) return
    const styles = getComputedStyle(track)
    const sign = styles.direction === 'rtl' ? -1 : 1
    const gap = parseFloat(styles.columnGap || '22') || 22
    const first = track.querySelector<HTMLElement>('.sale-item')
    const step = (first ? first.offsetWidth : 300) + gap
    track.scrollBy({ left: dir * sign * step, behavior: 'smooth' })
  }

  // Hero navigation is manual only: no automatic advance between slides.

  // Three connected hero films with a soft crossfade instead of a hard loop.
  useEffect(() => {
    const cleanups = heroVideoSources.map((_, index) => {
      const video = heroVideoRefs.current[index]
      if (!video) return () => {}
      const switchToNext = () => {
        if (activeVideoRef.current !== index) return
        const next = (index + 1) % heroVideoSources.length
        const nextVideo = heroVideoRefs.current[next]
        if (!nextVideo) return
        nextVideo.currentTime = 0
        void nextVideo.play().catch(() => {})
        activeVideoRef.current = next
        setHeroVideo(next)
      }
      const onTime = () => {
        if (video.duration && video.duration - video.currentTime <= 0.75) switchToNext()
      }
      video.addEventListener('timeupdate', onTime)
      video.addEventListener('ended', switchToNext)
      return () => {
        video.removeEventListener('timeupdate', onTime)
        video.removeEventListener('ended', switchToNext)
      }
    })
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [])

  useEffect(() => {
    heroVideoRefs.current.forEach((video, index) => {
      if (!video) return
      if (slide === 0 && index === activeVideoRef.current) void video.play().catch(() => {})
      else video.pause()
    })
  }, [slide])

  useEffect(() => {
    const track = saleTrackRef.current
    if (!track || saleProducts.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const pause = pauseSale
    track.addEventListener('pointerdown', pause, { passive: true })
    track.addEventListener('wheel', pause, { passive: true })
    const timer = window.setInterval(() => {
      if (salePausedRef.current || !document.contains(track)) return
      const styles = getComputedStyle(track)
      const dir = styles.direction === 'rtl' ? -1 : 1
      const gap = parseFloat(styles.columnGap || '22') || 22
      const first = track.querySelector<HTMLElement>('.sale-item')
      const step = (first ? first.offsetWidth : 300) + gap
      const max = track.scrollWidth - track.clientWidth - 8
      const atEnd = dir === 1 ? track.scrollLeft >= max : track.scrollLeft <= -max
      if (atEnd) track.scrollTo({ left: 0, behavior: 'smooth' })
      else track.scrollBy({ left: dir * step, behavior: 'smooth' })
    }, 3000)
    return () => { window.clearInterval(timer); track.removeEventListener('pointerdown', pause); track.removeEventListener('wheel', pause) }
  }, [saleProducts.length])

  useEffect(() => {
    if (!galleryPlaying) return
    const timer = setInterval(() => setStoreSlide((current) => (current + 1) % storePhotos.length), 5500)
    return () => clearInterval(timer)
  }, [galleryPlaying])

  useEffect(() => {
    const band = reelBandRef.current
    if (!band || !categories.length) return
    const cards = Array.from(band.querySelectorAll<HTMLElement>('.category-reel-card'))
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pitch = 196
    const total = cards.length * pitch
    let offset = 0
    let velocity = 0
    let dragging = false
    let moved = 0
    let lastX = 0
    let lastMove = 0
    let previous = performance.now()
    let onScreen = true
    let raf = 0

    const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting }, { rootMargin: '120px' })
    observer.observe(band)

    const geometry = () => {
      const width = band.clientWidth
      const phone = width <= 600
      const bandH = band.clientHeight
      const u = Math.min(width / (phone ? 640 : 1440), bandH / 386, 1.15)
      return { width, phone, bandH, u }
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      dragging = true
      moved = 0
      velocity = 0
      lastX = event.clientX
      lastMove = performance.now()
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return
      const now = performance.now()
      const dx = event.clientX - lastX
      const dt = Math.max(1, now - lastMove) / 1000
      lastX = event.clientX
      lastMove = now
      moved += Math.abs(dx)
      if (moved > 6) {
        band.classList.add('is-dragging')
        if (!band.hasPointerCapture(event.pointerId)) {
          try { band.setPointerCapture(event.pointerId) } catch { /* Synthetic or already-released pointer. */ }
        }
      }
      offset -= dx / geometry().u
      velocity = -(dx / geometry().u) / dt
    }
    const endDrag = (event: PointerEvent) => {
      dragging = false
      band.classList.remove('is-dragging')
      if (band.hasPointerCapture(event.pointerId)) band.releasePointerCapture(event.pointerId)
    }
    const onClickCapture = (event: MouseEvent) => {
      if (moved > 8) { event.preventDefault(); event.stopPropagation() }
      moved = 0
    }
    band.addEventListener('pointerdown', onPointerDown)
    band.addEventListener('pointermove', onPointerMove)
    band.addEventListener('pointerup', endDrag)
    band.addEventListener('pointercancel', endDrag)
    band.addEventListener('click', onClickCapture, true)

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - previous) / 1000)
      previous = now
      if (!onScreen) return
      const { width, phone, bandH, u } = geometry()
      const norm = (phone ? 640 : 1440) / 2 - 14
      if (!dragging) {
        if (!reduceMotion) offset += 50 * dt
        if (Math.abs(velocity) > 2) { offset += velocity * dt; velocity *= Math.exp(-3 * dt) } else velocity = 0
      }
      const base = ((offset % total) + total) % total
      for (const card of cards) {
        const index = Number(card.dataset.index)
        let t = index * pitch - base
        t = ((t + total / 2) % total + total) % total - total / 2
        const xu = t * (1 + 0.083 * (t / norm) ** 2)
        if (Math.abs(xu) > norm + 240) { card.style.display = 'none'; continue }
        card.style.display = ''
        const d = Math.abs(xu) / norm
        const w = 170 + 48 * d * d
        const hL = 280 + 92 * Math.pow(Math.abs(xu - w / 2) / norm, 2.6)
        const hR = 280 + 92 * Math.pow(Math.abs(xu + w / 2) / norm, 2.6)
        const pw = w * u
        const pl = hL * u
        const pr = hR * u
        const ph = Math.max(pl, pr)
        const cy = bandH / 2 - 12 * d * d * u
        const radius = Math.max(0, Math.min(15 * u, pw / 2.2, pl / 2.2, pr / 2.2))
        const yTL = (ph - pl) / 2
        const yBL = yTL + pl
        const yTR = (ph - pr) / 2
        const yBR = yTR + pr
        card.style.width = `${pw}px`
        card.style.height = `${ph}px`
        card.style.transform = `translate(${width / 2 + xu * u - pw / 2}px, ${cy - ph / 2}px)`
        card.style.clipPath = `path("M ${radius} ${yTL} L ${pw - radius} ${yTR} Q ${pw} ${yTR} ${pw} ${yTR + radius} L ${pw} ${yBR - radius} Q ${pw} ${yBR} ${pw - radius} ${yBR} L ${radius} ${yBL} Q 0 ${yBL} 0 ${yBL - radius} L 0 ${yTL + radius} Q 0 ${yTL} ${radius} ${yTL} Z")`
        const label = card.lastElementChild as HTMLElement | null
        if (label) label.style.bottom = `${(ph - Math.min(pl, pr)) / 2 + 12 * u}px`
      }
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      band.removeEventListener('pointerdown', onPointerDown)
      band.removeEventListener('pointermove', onPointerMove)
      band.removeEventListener('pointerup', endDrag)
      band.removeEventListener('pointercancel', endDrag)
      band.removeEventListener('click', onClickCapture, true)
    }
  }, [categories])

  const current = heroSlides[slide]
  const HeroIcon = current.icon
  const hasHeroOverlay = Boolean(current.title[0] || current.title[1] || current.text || current.cta)

  return <main>
    <section className={`hero-slider ${slide === 0 ? 'hero-brand-slide' : ''}`} aria-label={t('عروض فرشة الرئيسية')} onTouchStart={(event) => { heroTouch.current = event.touches[0].clientX }} onTouchEnd={(event) => {
      if (heroTouch.current === null) return
      const distance = event.changedTouches[0].clientX - heroTouch.current
      if (Math.abs(distance) > 45) setSlide((current) => distance < 0 ? (current + 1) % heroSlides.length : (current - 1 + heroSlides.length) % heroSlides.length)
      heroTouch.current = null
    }}>
      {heroSlides.map((item, index) => index === 0 && !reduceMotion
        ? <span key="hero-video-pair" style={{ display: 'contents' }}>
          {heroVideoSources.map((source, videoIndex) => <video
            key={source.src}
            ref={(element) => { heroVideoRefs.current[videoIndex] = element }}
            className={`hero-image hero-video-layer ${slide === 0 && heroVideo === videoIndex ? 'is-active' : ''}`}
            src={source.src}
            poster={source.poster}
            autoPlay={videoIndex === 0}
            preload="auto"
            muted
            playsInline
            aria-hidden={slide !== 0 || heroVideo !== videoIndex}
          />)}
        </span>
        : <img key={item.image} className={`hero-image ${slide === index ? 'is-active' : ''}`} src={index === 0 ? '/images/hero-luxury-poster.jpg' : item.image} alt={index === 0 ? t('غرفة معيشة فاخرة بأثاث عاجي') : ''} aria-hidden={slide !== index} />)}
      <div className="hero-shade" />
      {slide === 0 ? <div className={`hero-content hero-brand-content ${brandRevealed ? 'is-revealed' : ''}`} key="brand">
        <h1 className="sr-only">{t('فرشة للأثاث')}</h1>
        <img className="hero-brand-logo" src="/images/farsha-logo-light.png" alt={t('فرشة — Farsha Furniture')} />
        <p>{t('فخامة هادئة، تُفصَّل لبيتك.')}</p>
      </div> : hasHeroOverlay ? <div className="hero-content" key={slide}>
        <HeroIcon className="hero-icon" size={72} strokeWidth={1} />
        {(current.title[0] || current.title[1]) && <h1>{current.title[0]}{current.title[1] && <><br /><span>{current.title[1]}</span></>}</h1>}
        {current.text && <p>{current.text}</p>}
        {current.cta && <Link className="hero-cta" to={current.link || '/category/all'}>{current.cta}<ArrowLeft size={18} /></Link>}
      </div> : null}
      <button className="hero-arrow hero-arrow-next" onClick={() => setSlide((slide + 1) % heroSlides.length)} aria-label={t('الشريحة التالية')}><ChevronRight size={25} /></button>
      <button className="hero-arrow hero-arrow-prev" onClick={() => setSlide((slide - 1 + heroSlides.length) % heroSlides.length)} aria-label={t('الشريحة السابقة')}><ChevronLeft size={25} /></button>
      <div className="hero-dots" aria-label={t('اختيار الشريحة')}>{heroSlides.map((_, index) => <button key={index} className={slide === index ? 'active' : ''} onClick={() => setSlide(index)} aria-label={t('الشريحة {{number}}', { number: index + 1 })} aria-current={slide === index ? 'true' : undefined} />)}</div>
    </section>

    <section className="category-section" aria-labelledby="category-title">
      <div className="section-heading category-heading container-wide">
        <div><h2 id="category-title">{t('أثاث يليق ببيتك')}</h2><p>{t('اختر القسم، واكتشف القطعة التي تكمل مساحتك.')}</p></div>
        <Link to="/category/all">{t('كل الأقسام')} <ArrowLeft size={16} /></Link>
      </div>
      <div className="category-reel">
        <div className="category-reel-band" ref={reelBandRef} role="group" aria-label={t('أقسام المتجر')}>
          {Array.from({ length: 5 }).flatMap((_, copy) => categories.map((category, index) => {
            const duplicate = copy > 0
            return <Link to={`/category/${category.id}`} className="category-reel-card" key={`${copy}-${category.id}`} data-index={copy * categories.length + index} aria-hidden={duplicate || undefined} tabIndex={duplicate ? -1 : undefined} draggable={false}>
              <img src={category.image} alt={duplicate ? '' : t(category.name)} draggable={false} />
              <span className="category-reel-label">{stableCategoryLines(t(category.name)).map((line) => <span className="category-reel-line" key={line}>{line}</span>)}</span>
            </Link>
          }))}
        </div>
      </div>
    </section>

    <section className="products-section container-wide" data-reveal aria-labelledby="products-title">
      <h2 className="sr-only" id="products-title">{t('منتجات فرشة')}</h2>
      <div className="product-tabs" role="tablist" aria-label={t('تصفية المنتجات')}>
        <button role="tab" aria-selected={tab === 'all'} className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>{t('أحدث المنتجات')}</button>
        {categories.map((category) => <button key={category.id} role="tab" aria-selected={tab === category.id} className={tab === category.id ? 'active' : ''} onClick={() => setTab(category.id)}>{t(category.name)}</button>)}
      </div>
      <div className="products-grid" role="tabpanel">{filtered.map((product) => <ProductCard key={product.id} product={product} showAddButton={false} />)}</div>
      <div className="section-more"><Link to={tab === 'all' ? '/category/all' : `/category/${tab}`}>{t('عرض كل المنتجات')} <ArrowLeft size={17} /></Link></div>
    </section>

    {saleProducts.length > 0 && <section className="sale-section" data-reveal aria-labelledby="sale-title">
      <div className="section-heading sale-heading container-wide">
        <div><h2 id="sale-title">{t('تخفيضات خاصة')}</h2><p>{t('قطع مختارة بأسعار مخفّضة — لفترة محدودة.')}</p></div>
        <div className="sale-arrows">
          <button className="sale-arrow" onClick={() => { pauseSale(); saleScroll(1) }} aria-label={t('التالي')}><ChevronLeft size={22} /></button>
          <button className="sale-arrow" onClick={() => { pauseSale(); saleScroll(-1) }} aria-label={t('السابق')}><ChevronRight size={22} /></button>
        </div>
      </div>
      <div className="sale-track" ref={saleTrackRef}>
        {saleProducts.map((product) => <div className="sale-item" key={product.id}>
          <ProductCard product={product} showAddButton={false} />
        </div>)}
      </div>
    </section>}

    <section className="design-service container-wide" data-reveal aria-labelledby="design-service-title">
      <div className="design-service-copy">
        <div className="design-service-main">
          <PencilRuler size={31} strokeWidth={1.2} />
          <span>{t('مساحتك، على مقاسك')}</span>
          <h2 id="design-service-title">{t('تصميم حسب ذوقك')}</h2>
          <p>{t('أدخل مقاسات غرفتك، رتّب القطع داخل مخطط تفاعلي، وأرسل لنا احتياجك لنراجع معك التفاصيل والخامات.')}</p>
        </div>
        <div className="design-service-actions">
          <ul>
            <li><Ruler size={18} /><span>{t('مقاسات حقيقية ومساحة محسوبة')}</span></li>
            <li><Move size={18} /><span>{t('تحريك وتدوير القطع بسهولة')}</span></li>
            <li><Send size={18} /><span>{t('رابط يحفظ الرسمة والمقاسات')}</span></li>
          </ul>
          <Link to="/design">{t('ابدأ تصميم غرفتك')}<ArrowLeft size={18} /></Link>
        </div>
      </div>
    </section>

    {currentFeature && <section className="feature-slider" data-reveal style={{ backgroundImage: `url(${currentFeature.image})` }} aria-label={t('عن فرشة وخدماتنا')} onTouchStart={(event) => { featureTouch.current = event.touches[0].clientX }} onTouchEnd={(event) => {
      if (featureTouch.current === null) return
      const distance = event.changedTouches[0].clientX - featureTouch.current
      if (Math.abs(distance) > 45) setFeature((current) => distance < 0 ? (current + 1) % features.length : (current - 1 + features.length) % features.length)
      featureTouch.current = null
    }}>
      <div className="feature-overlay" />
      <div className="feature-content" key={activeFeatureIndex}>
        <h2>{currentFeature.title}</h2>
        <p>{currentFeature.text}</p>
        <Link to={currentFeature.link}>{currentFeature.cta} <ArrowLeft size={18} /></Link>
      </div>
      {features.length > 1 && <>
        <div className="feature-dots">{features.map((_, index) => <button key={index} className={activeFeatureIndex === index ? 'active' : ''} onClick={() => setFeature(index)} aria-label={t('عرض التفصيل {{number}}', { number: index + 1 })} />)}</div>
        <button className="feature-arrow next" onClick={() => setFeature((activeFeatureIndex + 1) % features.length)} aria-label={t('التالي')}><ChevronRight size={24} /></button>
        <button className="feature-arrow prev" onClick={() => setFeature((activeFeatureIndex - 1 + features.length) % features.length)} aria-label={t('السابق')}><ChevronLeft size={24} /></button>
      </>}
    </section>}

    <section className="double-banners container-wide" data-reveal aria-label={t('خدمات فرشة')}>
      <Link to="/category/master" className="fixed-banner">
        <img src="/images/banner-bedroom.webp" alt={t('غرفة نوم عاجية')} loading="lazy" />
        <span className="banner-shade" />
        <div><small>{t('من الفكرة إلى الغرفة')}</small><h2>{t('غرفة نوم')}<br />{t('تبدأ من مساحتك')}</h2><span className="banner-link">{t('اكتشف المجموعة')} <ArrowLeft size={17} /></span></div>
      </Link>
      <Link to="/category/wardrobes" className="fixed-banner">
        <img src="/images/banner-closet.webp" alt={t('خزانة ملابس بتفاصيل بيج')} loading="lazy" />
        <span className="banner-shade" />
        <div><small>{t('تنظيم مصمم لك')}</small><h2>{t('خزائن تُفصّل')}<br />{t('لتنظيم يومك')}</h2><span className="banner-link">{t('صمّم خزانتك')} <ArrowLeft size={17} /></span></div>
      </Link>
    </section>

    <section className="process-section" data-reveal aria-labelledby="process-title">
      <div className="process-inner container-wide">
        <div className="process-heading">
          <span>{t('رحلتك مع فرشة')}</span>
          <h2 id="process-title">{t('من المساحة')}<br />{t('إلى بيتك.')}</h2>
        </div>
        <div className="process-steps">
          {[
            { icon: Store, number: '01', title: 'نفهم مساحتك', text: 'نبدأ بالمقاسات وطريقة استخدامك للمكان.' },
            { icon: UsersRound, number: '02', title: 'نراجع اختيارك', text: 'خامات وألوان واضحة قبل بدء التنفيذ.' },
            { icon: Armchair, number: '03', title: 'ننفّذ التفاصيل', text: 'متابعة دقيقة لكل قطعة حتى تكتمل.' },
            { icon: BadgeCheck, number: '04', title: 'نوصل ونركّب', text: 'تنسيق مسبق وتسليم يليق بتجربتك.' },
          ].map((item) => <article className="process-step" key={item.number}>
            <div className="process-step-top"><span dir="ltr">{item.number}</span><item.icon size={22} strokeWidth={1.25} /></div>
            <h3>{t(item.title)}</h3>
            <p>{t(item.text)}</p>
          </article>)}
        </div>
      </div>
    </section>

    <section className="store-gallery container-wide" data-reveal aria-labelledby="store-gallery-title">
      <div className="gallery-heading">
        <div><h2 id="store-gallery-title">{t('معرض صور المتجر')}</h2><p>{t('مساحات وتفاصيل تساعدك على تخيّل القطعة في بيتك.')}</p></div>
        <span dir="ltr">{storeSlide + 1} / {storePhotos.length}</span>
      </div>
      <div className="gallery-viewport" onTouchStart={(event) => { galleryTouch.current = event.touches[0].clientX }} onTouchEnd={(event) => {
        if (galleryTouch.current === null) return
        const distance = event.changedTouches[0].clientX - galleryTouch.current
        if (Math.abs(distance) > 45) {
          setGalleryPlaying(false)
          setStoreSlide((current) => distance < 0 ? (current + 1) % storePhotos.length : (current - 1 + storePhotos.length) % storePhotos.length)
        }
        galleryTouch.current = null
      }}>
        <div className="gallery-track" style={{ transform: `translateX(-${storeSlide * 100}%)` }} dir="ltr">
          {storePhotos.map((photo, index) => <figure className="gallery-slide" key={photo.image} aria-hidden={storeSlide !== index}>
            <img src={photo.image} alt={t(photo.alt)} loading="lazy" />
            <figcaption dir="rtl">{t(photo.caption)}</figcaption>
          </figure>)}
        </div>
        <button className="gallery-arrow gallery-next" onClick={() => { setGalleryPlaying(false); setStoreSlide((storeSlide + 1) % storePhotos.length) }} aria-label={t('الصورة التالية')}><ChevronRight size={24} /></button>
        <button className="gallery-arrow gallery-prev" onClick={() => { setGalleryPlaying(false); setStoreSlide((storeSlide - 1 + storePhotos.length) % storePhotos.length) }} aria-label={t('الصورة السابقة')}><ChevronLeft size={24} /></button>
        <button className="gallery-play" onClick={() => setGalleryPlaying(!galleryPlaying)} aria-label={t(galleryPlaying ? 'إيقاف التشغيل التلقائي' : 'تشغيل المعرض تلقائياً')}>{galleryPlaying ? <Pause size={18} /> : <Play size={18} />}</button>
      </div>
      <div className="gallery-thumbnails" aria-label={t('اختيار صورة المعرض')}>{storePhotos.map((photo, index) => <button key={photo.image} className={storeSlide === index ? 'active' : ''} onClick={() => { setGalleryPlaying(false); setStoreSlide(index) }} aria-label={t('عرض الصورة {{number}}', { number: index + 1 })} aria-current={storeSlide === index ? 'true' : undefined}><img src={photo.image} alt="" loading="lazy" /></button>)}</div>
    </section>

    <section className="faq-section container-wide" data-reveal id="faq" aria-labelledby="faq-title">
      <div className="faq-intro"><span>{t('قبل أن تختار')}</span><h2 id="faq-title">{t('إجابات واضحة')}<br />{t('لتفاصيل مطمئنة.')}</h2><p>{t('كل ما تحتاج معرفته عن التفصيل والمقاسات والتنفيذ والتوصيل.')}</p><a href={whatsappLink(t('مرحباً فرشة، لدي استفسار عن تفصيل الأثاث.'), settings.contact.whatsappNumber)} target="_blank" rel="noreferrer">{t('لديك سؤال آخر؟')} <MessageCircle size={17} /></a></div>
      <div className="faq-list">{settings.faqs.map((faq, index) => <details key={faq.id} open={index === 0}>
        <summary><span>{isHebrew ? faq.questionHe : faq.questionAr}</span><Plus size={20} /></summary>
        <p>{isHebrew ? faq.answerHe : faq.answerAr}</p>
      </details>)}</div>
    </section>

    <section className="closing-cta" data-reveal>
      <div><span>{t('فرشة — FARSHA')}</span><h2>{t('قطعة تُحبّها،')}<br />{t('وبيتٌ يكتمل بها.')}</h2></div>
      <Link to="/category/all">{t('ابدأ جولتك')} <ArrowRight size={19} /></Link>
    </section>
  </main>
}
