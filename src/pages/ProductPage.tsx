import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Heart, Maximize2, Minus, Plus, RotateCcw, Ruler, Share2, ShieldCheck, ShoppingBag, Star, Truck, X, ZoomIn, ZoomOut } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import ProductCard from '../components/ProductCard'
import { formatNumber, formatPrice, formatStorePrice, getProductUnitPrice, whatsappLink } from '../data'
import { useStore } from '../store'
import { useCatalog } from '../catalog'
import { trpc } from '../providers/trpc'
import { trackProductView } from '../analytics'
import NotFound from './NotFound'

export default function ProductPage() {
  const { id } = useParams()
  const { products, settings, isLoading } = useCatalog()
  const product = products.find((item) => item.id === id)
  const store = useStore()
  const { t, i18n } = useTranslation()
  const createOrder = trpc.catalog.createOrder.useMutation()
  const ratingsQuery = trpc.ratings.product.useQuery({ productId: product?.id || '' }, { enabled: Boolean(product), retry: 1 })
  const submitRating = trpc.ratings.submit.useMutation()
  const [image, setImage] = useState(0)
  const [color, setColor] = useState('')
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [lightbox, setLightbox] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 })
  const [ratingOpen, setRatingOpen] = useState(false)
  const [ratingValue, setRatingValue] = useState(0)
  const [ratingComment, setRatingComment] = useState('')
  const [ratingSubmitted, setRatingSubmitted] = useState(false)
  const [ratingError, setRatingError] = useState('')
  const swipeStart = useRef<{ x: number; y: number; pointerId: number } | null>(null)
  const swipeHandled = useRef(false)
  const zoomPointers = useRef(new Map<number, { x: number; y: number }>())
  const pinchStart = useRef<{ distance: number; centerX: number; centerY: number; zoom: number; position: { x: number; y: number } } | null>(null)
  const panStart = useRef<{ x: number; y: number; position: { x: number; y: number } } | null>(null)
  const galleryLength = product?.gallery.length || 1

  const clampZoomPosition = (position: { x: number; y: number }, scale: number) => ({
    x: Math.max(-window.innerWidth * (scale - 1) / 2, Math.min(window.innerWidth * (scale - 1) / 2, position.x)),
    y: Math.max(-window.innerHeight * (scale - 1) / 2, Math.min(window.innerHeight * (scale - 1) / 2, position.y)),
  })
  const setZoomLevel = (value: number) => {
    const next = Math.min(4, Math.max(1, Math.round(value * 100) / 100))
    setZoom(next)
    setZoomPosition((current) => next === 1 ? { x: 0, y: 0 } : clampZoomPosition(current, next))
  }
  const resetZoom = () => {
    setZoom(1)
    setZoomPosition({ x: 0, y: 0 })
    zoomPointers.current.clear()
    pinchStart.current = null
    panStart.current = null
  }

  const onSwipeStart = (event: ReactPointerEvent<HTMLElement>) => {
    swipeHandled.current = false
    if (lightbox && zoom > 1) { swipeStart.current = null; return }
    if (event.pointerType === 'mouse') { swipeStart.current = null; return }
    swipeStart.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId }
  }
  const onSwipeMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (lightbox && zoom > 1) return
    const start = swipeStart.current
    if (!start || start.pointerId !== event.pointerId) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { swipeStart.current = null; return }
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return
    swipeHandled.current = true
    setImage((current) => dx < 0 ? (current + 1) % galleryLength : (current - 1 + galleryLength) % galleryLength)
    swipeStart.current = null
  }
  const onSwipeEnd = () => { swipeStart.current = null }
  const consumeSwipeClick = (event: ReactMouseEvent<HTMLElement>) => {
    if (!swipeHandled.current) return
    event.preventDefault()
    event.stopPropagation()
    swipeHandled.current = false
  }
  const onZoomPointerDown = (event: ReactPointerEvent<HTMLImageElement>) => {
    zoomPointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (zoomPointers.current.size === 2) {
      const [first, second] = [...zoomPointers.current.values()]
      pinchStart.current = {
        distance: Math.hypot(first.x - second.x, first.y - second.y),
        centerX: (first.x + second.x) / 2,
        centerY: (first.y + second.y) / 2,
        zoom,
        position: zoomPosition,
      }
      panStart.current = null
      swipeStart.current = null
      swipeHandled.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
      event.stopPropagation()
    } else if (zoom > 1) {
      panStart.current = { x: event.clientX, y: event.clientY, position: zoomPosition }
      swipeStart.current = null
      event.currentTarget.setPointerCapture(event.pointerId)
      event.stopPropagation()
    }
  }
  const onZoomPointerMove = (event: ReactPointerEvent<HTMLImageElement>) => {
    if (!zoomPointers.current.has(event.pointerId)) return
    zoomPointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pinchStart.current && zoomPointers.current.size >= 2) {
      const [first, second] = [...zoomPointers.current.values()]
      const distance = Math.hypot(first.x - second.x, first.y - second.y)
      const centerX = (first.x + second.x) / 2
      const centerY = (first.y + second.y) / 2
      const next = Math.min(4, Math.max(1, pinchStart.current.zoom * distance / Math.max(1, pinchStart.current.distance)))
      setZoom(next)
      setZoomPosition(clampZoomPosition({
        x: pinchStart.current.position.x + centerX - pinchStart.current.centerX,
        y: pinchStart.current.position.y + centerY - pinchStart.current.centerY,
      }, next))
      swipeHandled.current = true
      event.preventDefault()
      event.stopPropagation()
    } else if (zoom > 1 && panStart.current) {
      setZoomPosition(clampZoomPosition({
        x: panStart.current.position.x + event.clientX - panStart.current.x,
        y: panStart.current.position.y + event.clientY - panStart.current.y,
      }, zoom))
      swipeHandled.current = true
      event.preventDefault()
      event.stopPropagation()
    }
  }
  const onZoomPointerEnd = (event: ReactPointerEvent<HTMLImageElement>) => {
    if (!zoomPointers.current.has(event.pointerId)) return
    zoomPointers.current.delete(event.pointerId)
    if (pinchStart.current) {
      pinchStart.current = null
      swipeHandled.current = true
      const remaining = [...zoomPointers.current.values()][0]
      panStart.current = remaining && zoom > 1 ? { x: remaining.x, y: remaining.y, position: zoomPosition } : null
    } else panStart.current = null
    event.stopPropagation()
  }

  useEffect(() => {
    resetZoom()
  }, [image, lightbox])

  useEffect(() => {
    setImage(0); setQty(1); setLightbox(false); swipeStart.current = null; swipeHandled.current = false
    setRatingOpen(false); setRatingValue(0); setRatingComment(''); setRatingSubmitted(false); setRatingError('')
    if (product) { setColor(product.colors[0].name); setSize(product.sizes[0]) }
  }, [id, product?.id])

  useEffect(() => {
    if (product) trackProductView(window.location.pathname, product.id)
  }, [product?.id])

  useEffect(() => {
    if (!lightbox) return
    document.body.style.overflow = 'hidden'
    const focusTimer = setTimeout(() => document.querySelector<HTMLElement>('.lightbox-close')?.focus(), 50)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(false)
      if (event.key === 'ArrowLeft') setImage((current) => (current + 1) % (product?.gallery.length || 1))
      if (event.key === 'ArrowRight') setImage((current) => (current - 1 + (product?.gallery.length || 1)) % (product?.gallery.length || 1))
    }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = ''; clearTimeout(focusTimer); document.removeEventListener('keydown', onKey) }
  }, [lightbox, product])

  const related = useMemo(() => {
    if (!product) return []
    return [...products.filter((item) => item.categoryId === product.categoryId && item.id !== product.id), ...products.filter((item) => item.categoryId !== product.categoryId)].slice(0, 4)
  }, [product, products])

  if (!product && isLoading) return <main className="internal-page product-page container-wide" aria-busy="true">
    <div className="product-page-loading" role="status">
      <span className="product-page-loading-mark" aria-hidden="true" />
      <p>{t('جارٍ تحميل المنتج…')}</p>
    </div>
  </main>

  if (!product) return <NotFound />

  const favorite = store.favorites.includes(product.id)
  const currentPrice = getProductUnitPrice(product, size)
  const currentOldPrice = currentPrice === product.price ? product.oldPrice : undefined
  const discount = currentOldPrice ? Math.round((1 - currentPrice / currentOldPrice) * 100) : 0
  const name = t(product.name)
  const hasSpecifications = Boolean(product.dimensions.trim() || product.materials.trim())
  const hasCare = Boolean(product.care.trim())
  const hasDelivery = Boolean(product.delivery.trim())
  const productUrl = window.location.href
  const orderText = `${t('مرحباً فرشة، أريد طلب:')} ${name}\n${productUrl}`
  const share = async () => {
    const data = { title: name, text: t(product.description), url: window.location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else { await navigator.clipboard.writeText(window.location.href); store.notify(t('تم نسخ رابط المنتج')) }
    } catch { /* Sharing was cancelled. */ }
  }
  const sendRating = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setRatingError('')
    if (!ratingValue) { setRatingError(t('اختر عدد النجوم أولاً')); return }
    const formData = new FormData(event.currentTarget)
    try {
      await submitRating.mutateAsync({ productId: product.id, rating: ratingValue, comment: ratingComment.trim(), website: String(formData.get('website') || '') })
      setRatingSubmitted(true)
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      setRatingError(message.includes('RATING_DUPLICATE') ? t('لقد أرسلت تقييماً لهذا المنتج خلال الـ24 ساعة الماضية.') : t('تعذر إرسال التقييم الآن. حاول لاحقاً.'))
    }
  }

  return <main className="internal-page product-page">
    <div className="container-wide">
      <nav className="breadcrumbs" aria-label={t('مسار الصفحة')}><Link to="/">{t('الرئيسية')}</Link><ChevronLeft size={14} /><Link to={`/category/${product.categoryId}`}>{t(product.category)}</Link><ChevronLeft size={14} /><span>{name}</span></nav>
      <div className="product-layout">
        <section className="product-gallery" aria-label={t('صور المنتج')}>
          <button className="product-main-image" onClick={() => setLightbox(true)} onClickCapture={consumeSwipeClick} onPointerDown={onSwipeStart} onPointerMove={onSwipeMove} onPointerUp={onSwipeEnd} onPointerCancel={onSwipeEnd} aria-label={t('تكبير صورة المنتج')}>
            <img src={product.gallery[image]} alt={`${name} — ${t('عرض الصورة {{number}}', { number: formatNumber(image + 1) })}`} draggable={false} />
            <span><Maximize2 size={17} />{t('تكبير الصورة')}</span>
            {product.gallery.length > 1 && <i className="product-image-count">{formatNumber(image + 1)} / {formatNumber(product.gallery.length)}</i>}
            {product.badge && <b>{t(product.badge)}</b>}
          </button>
          <div className="product-thumbnails">{product.gallery.map((src, index) => <button key={src} className={image === index ? 'active' : ''} onClick={() => setImage(index)} aria-label={t('عرض الصورة {{number}}', { number: formatNumber(index + 1) })} aria-current={image === index ? 'true' : undefined}><img src={src} alt="" draggable={false} /></button>)}</div>
        </section>

        <section className="product-details" aria-labelledby="product-title">
          <div className="product-detail-top"><Link to={`/category/${product.categoryId}`}>{t(product.category)}</Link><div><button className="icon-button" onClick={share} aria-label={t('مشاركة المنتج')}><Share2 size={19} /></button><button className={`icon-button ${favorite ? 'is-favorite' : ''}`} onClick={() => store.toggleFavorite(product.id)} aria-label={t(favorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة')}><Heart size={20} fill={favorite ? 'currentColor' : 'none'} /></button></div></div>
          <h1 id="product-title">{name}</h1>
          <div className="product-rating">
            {ratingsQuery.isLoading ? <span>{t('جارٍ تحميل التقييمات…')}</span> : ratingsQuery.data?.summary.count ? <>
              <span><Star size={15} fill="currentColor" />{formatNumber(ratingsQuery.data.summary.average)}</span>
              <span>({formatNumber(ratingsQuery.data.summary.count)} {t('تقييماً')})</span>
            </> : <span className="product-no-ratings">{t('لا توجد تقييمات بعد')}</span>}
            <i /><span className="availability"><Check size={14} />{t('متاح للتفصيل')}</span>
          </div>
          <button type="button" className="product-rating-toggle" onClick={() => { setRatingOpen((open) => !open); setRatingError('') }} aria-expanded={ratingOpen} aria-controls="product-rating-form">{t('قيّم المنتج')}</button>
          {ratingOpen && <form className="product-rating-form" id="product-rating-form" onSubmit={sendRating}>
            {ratingSubmitted ? <p className="product-rating-success" role="status"><Check size={18} />{t('شكراً، وصل تقييمك وسيظهر بعد المراجعة.')}</p> : <>
              <div className="product-rating-input" role="group" aria-label={t('قيّم المنتج')}>{[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} className={value <= ratingValue ? 'active' : ''} onClick={() => setRatingValue(value)} aria-label={t('تقييم {{rating}} من 5', { rating: formatNumber(value) })} aria-pressed={value <= ratingValue}><Star size={28} fill="currentColor" /></button>)}</div>
              <label className="product-rating-comment"><span>{t('تعليقك (اختياري)')}</span><textarea value={ratingComment} onChange={(event) => setRatingComment(event.target.value)} maxLength={1000} rows={3} placeholder={t('اكتب تجربتك مع المنتج…')} /></label>
              <input className="product-rating-honeypot" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              {ratingError && <p className="product-rating-error" role="alert">{ratingError}</p>}
              <button className="primary-button" type="submit" disabled={submitRating.isPending}>{submitRating.isPending ? t('جارٍ إرسال التقييم…') : t('إرسال التقييم')}</button>
            </>}
          </form>}
          <div className="detail-price">{currentPrice > 0 && product.pricePrefix && <span>{t(product.pricePrefix)}</span>}<strong>{formatStorePrice(currentPrice)}</strong>{currentPrice > 0 && currentOldPrice && <><del>{formatPrice(currentOldPrice)}</del><b>{t('خصم {{discount}}٪', { discount: formatNumber(discount) })}</b></>}</div>
          <p className="price-note">{t(currentPrice > 0 ? 'السعر المبدئي للخامة والمقاس المختارين، ويُؤكد قبل التنفيذ.' : 'السعر يُحدَّد عند التواصل حسب المقاس والخامة المختارة.')}</p>
          <details className="product-description-fold" key={product.id}>
            <summary>{t('وصف المنتج')} <Plus size={18} /></summary>
            <p>{t(product.description)}</p>
          </details>

          {!product.hideColorOption && <fieldset className="option-group product-color-option"><legend>{t('التصميم')}</legend><div className="color-options">{product.colors.map((item) => <button key={item.name} className={color === item.name ? 'active' : ''} onClick={() => setColor(item.name)} aria-label={t('اللون {{color}}', { color: t(item.name) })} aria-pressed={color === item.name}><span style={{ backgroundColor: item.value }} />{t(item.name)}{color === item.name && <Check size={14} />}</button>)}</div></fieldset>}
          <fieldset className="option-group"><legend>{t('المقاس')}</legend><div className="size-options">{product.sizes.map((item) => <button key={item} className={size === item ? 'active' : ''} onClick={() => setSize(item)} aria-pressed={size === item}><span>{t(item)}</span></button>)}</div>{hasSpecifications && <button type="button" className="size-help" onClick={() => document.getElementById('dimensions')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}><Ruler size={15} />{t('دليل المقاسات والتفاصيل')}</button>}</fieldset>

          {product.outOfStock && <p className="out-of-stock-note">{t('نفذ المخزون — تواصل معنا لمعرفة موعد التوفر')}</p>}
          <div className="purchase-row">
            <div className="quantity-control large"><button onClick={() => setQty(qty + 1)} aria-label={t('زيادة الكمية')} disabled={product.outOfStock}><Plus size={17} /></button><span>{formatNumber(qty)}</span><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label={t('تقليل الكمية')} disabled={product.outOfStock}><Minus size={17} /></button></div>
            <button className="primary-button add-detail-cart" disabled={product.outOfStock} onClick={() => store.addToCart(product.id, qty, color, size, false)}><ShoppingBag size={19} />{product.outOfStock ? t('نفذ المخزون') : <>{t('أضف إلى قائمة الطلب')}{currentPrice > 0 && <> — {formatPrice(currentPrice * qty)}</>}</>}</button>
          </div>
          <a className="whatsapp-order" href={whatsappLink(orderText, settings.contact.whatsappNumber)} onClick={() => { createOrder.mutate({ language: i18n.resolvedLanguage === 'he' ? 'he' : 'ar', origin: window.location.origin, items: [{ productId: product.id, qty, color, size }] }) }} target="_blank" rel="noreferrer">{t('اطلب عبر واتساب')} <ArrowLeft size={18} /></a>

          <div className="product-services">{product.deliveryIncluded !== false && <div><Truck size={22} strokeWidth={1.4} /><span><strong>{t('توصيل وتركيب')}</strong><small>{t('بتنسيق مسبق حسب موقعك')}</small></span></div>}<div><ShieldCheck size={22} strokeWidth={1.4} /><span><strong>{t('جودة مضمونة')}</strong><small>{t('فحص التفاصيل قبل التسليم')}</small></span></div><div><RotateCcw size={22} strokeWidth={1.4} /><span><strong>{t('وضوح قبل التنفيذ')}</strong><small>{t('اعتماد المقاس والخامة أولاً')}</small></span></div></div>

          <div className="product-accordions" id="dimensions">
            {hasSpecifications && <details open><summary>{t('المواصفات والمقاسات')} <Plus size={18} /></summary><div><dl>{product.dimensions.trim() && <><dt>{t('الأبعاد')}</dt><dd>{t(product.dimensions)}</dd></>}{product.materials.trim() && <><dt>{t('الخامات')}</dt><dd>{t(product.materials)}</dd></>}<dt>{t('رمز المنتج')}</dt><dd dir="ltr">{product.sku}</dd></dl></div></details>}
            {hasCare && <details><summary>{t('العناية بالمنتج')} <Plus size={18} /></summary><p>{t(product.care)}</p></details>}
            {hasDelivery && <details><summary>{t('التجهيز والتوصيل')} <Plus size={18} /></summary><p>{t(product.delivery)}</p></details>}
          </div>
          {Boolean(ratingsQuery.data?.reviews.length) && <section className="product-review-list" aria-labelledby="product-reviews-title">
            <h2 id="product-reviews-title">{t('آراء الزبائن')}</h2>
            {ratingsQuery.data?.reviews.map((review) => <article className="product-review-item" key={review.id}>
              <div aria-label={t('تقييم {{rating}} من 5', { rating: formatNumber(review.rating) })}>{[1, 2, 3, 4, 5].map((value) => <Star key={value} size={15} fill={value <= review.rating ? 'currentColor' : 'none'} />)}</div>
              <p>{review.comment}</p>
            </article>)}
          </section>}
        </section>
      </div>
    </div>

    <section className="related-products container-wide" aria-labelledby="related-title"><div className="section-heading"><h2 id="related-title">{t('قد يعجبك أيضاً')}</h2><div className="heading-ornament"><span /><i /><span /></div></div><div className="products-grid">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>

    {lightbox && <div className={`lightbox ${zoom > 1 ? 'is-zoomed' : ''}`} role="dialog" aria-modal="true" aria-label={t('عارض صور المنتج')} onClick={() => setLightbox(false)} onClickCapture={consumeSwipeClick} onPointerDown={onSwipeStart} onPointerMove={onSwipeMove} onPointerUp={onSwipeEnd} onPointerCancel={onSwipeEnd}>
      <div className="lightbox-zoom-controls" role="group" aria-label={t('أدوات تكبير الصورة')} onClick={(event) => event.stopPropagation()}>
        <button type="button" onClick={() => setZoomLevel(zoom - .5)} disabled={zoom <= 1} aria-label={t('تصغير الصورة')}><ZoomOut size={20} /></button>
        <button type="button" onClick={() => setZoomLevel(zoom + .5)} disabled={zoom >= 4} aria-label={t('تكبير الصورة')}><ZoomIn size={20} /></button>
        <button type="button" onClick={resetZoom} disabled={zoom === 1} aria-label={t('إعادة حجم الصورة')}><RotateCcw size={18} /></button>
      </div>
      <button className="lightbox-close" onClick={() => setLightbox(false)} aria-label={t('إغلاق الصورة')} data-autofocus><X size={25} /></button>
      <button className="lightbox-arrow next" onClick={(event) => { event.stopPropagation(); setImage((image + 1) % product.gallery.length) }} aria-label={t('الصورة التالية')}><ChevronRight size={28} /></button>
      <img
        src={product.gallery[image]}
        alt={name}
        draggable={false}
        className={zoom > 1 ? 'is-zoomed' : ''}
        style={{ transform: `translate(${zoomPosition.x}px, ${zoomPosition.y}px) scale(${zoom})` }}
        onClick={(event) => event.stopPropagation()}
        onDoubleClick={(event) => { event.stopPropagation(); setZoomLevel(zoom > 1 ? 1 : 2) }}
        onWheel={(event) => { event.preventDefault(); setZoomLevel(zoom + (event.deltaY < 0 ? .25 : -.25)) }}
        onPointerDown={onZoomPointerDown}
        onPointerMove={onZoomPointerMove}
        onPointerUp={onZoomPointerEnd}
        onPointerCancel={onZoomPointerEnd}
      />
      <button className="lightbox-arrow prev" onClick={(event) => { event.stopPropagation(); setImage((image - 1 + product.gallery.length) % product.gallery.length) }} aria-label={t('الصورة السابقة')}><ChevronLeft size={28} /></button>
      <div className="lightbox-count">{formatNumber(image + 1)} / {formatNumber(product.gallery.length)}</div>
    </div>}
  </main>
}
