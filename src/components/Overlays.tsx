import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Heart, Minus, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { formatNumber, formatPrice, formatStorePrice, getProductUnitPrice, whatsappLink } from '../data'
import { useStore } from '../store'
import { useCatalog } from '../catalog'
import { trpc } from '../providers/trpc'
import { InstagramIcon, WhatsAppIcon } from './BrandIcons'

const hebrewSearchKeywords: Record<string, string> = {
  sofas: 'ספה ספות כיסא כיסאות סלון',
  master: 'חדר שינה מיטה מיטות שידה',
  single: 'חדר שינה יחיד מיטה מיטות',
  wardrobes: 'ארון ארונות בגדים אחסון',
  tables: 'שולחן שולחנות אוכל סלון',
}

export default function Overlays() {
  const store = useStore()
  const { menuOpen, searchOpen, cartOpen, favoritesOpen, setMenuOpen, setSearchOpen, setCartOpen, setFavoritesOpen } = store
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { categories, products, settings } = useCatalog()
  const getProduct = (id?: string) => products.find((product) => product.id === id)
  const createOrder = trpc.catalog.createOrder.useMutation()
  const anyOpen = menuOpen || searchOpen || cartOpen || favoritesOpen
  const closeAll = () => { setMenuOpen(false); setSearchOpen(false); setCartOpen(false); setFavoritesOpen(false) }

  useEffect(() => {
    if (!anyOpen) return
    document.body.style.overflow = 'hidden'
    const timer = setTimeout(() => document.querySelector<HTMLElement>('.overlay-panel [data-autofocus]')?.focus(), 60)
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeAll() }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = ''; clearTimeout(timer); document.removeEventListener('keydown', onKey) }
  }, [anyOpen, searchOpen])

  useEffect(() => { if (!searchOpen) setQuery('') }, [searchOpen])

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return products.slice(0, 4)
    return products.filter((product) => `${product.name} ${product.category} ${product.materials} ${t(product.name)} ${t(product.category)} ${t(product.materials)} ${hebrewSearchKeywords[product.categoryId] || ''}`.toLowerCase().includes(normalized))
  }, [query, products, i18n.resolvedLanguage, t])

  const cartDetails = store.cart.map((item) => ({ ...item, product: getProduct(item.productId) })).filter((item) => item.product)
  const total = cartDetails.reduce((sum, item) => sum + (item.product ? getProductUnitPrice(item.product, item.size) : 0) * item.qty, 0)
  const cartMessage = `${t('مرحباً فرشة، أريد تأكيد طلبي:')}\n${cartDetails.map((item) => `• ${t(item.product?.name || '')} × ${formatNumber(item.qty)}${item.color && !item.product?.hideColorOption ? ` — ${t(item.color)}` : ''}${item.size ? ` — ${t(item.size)}` : ''}`).join('\n')}\n${total > 0 ? `${t('مجموع الأسعار التقديري:')} ${formatPrice(total)}\n` : ''}${t('أرجو تأكيد التوفر والسعر النهائي والتوصيل.')}`
  const cartWhatsapp = whatsappLink(cartMessage, settings.contact.whatsappNumber)

  const goToProduct = (id: string) => { closeAll(); navigate(`/product/${id}`) }

  return <>
    {menuOpen && <div className="overlay-backdrop" onClick={closeAll}>
      <aside className="overlay-panel drawer drawer-right menu-drawer" role="dialog" aria-modal="true" aria-label={t('القائمة الرئيسية')} onClick={(event) => event.stopPropagation()}>
        <div className="drawer-header">
          <img src="/images/farsha-logo.png" alt={t('فرشة')} />
          <button className="icon-button" onClick={closeAll} aria-label={t('إغلاق القائمة')} data-autofocus><X size={23} /></button>
        </div>
        <nav className="drawer-nav">
          <button className="drawer-search" onClick={() => { setMenuOpen(false); setSearchOpen(true) }}>
            <span><Search size={20} strokeWidth={1.5} />{t('البحث في المنتجات')}</span><ArrowLeft size={17} />
          </button>
          <Link to="/" onClick={closeAll}>{t('الرئيسية')} <ArrowLeft size={17} /></Link>
          <Link to="/category/all" onClick={closeAll}>{t('جميع المنتجات')} <ArrowLeft size={17} /></Link>
          <Link to="/design" onClick={closeAll}>{t('تصميم حسب ذوقك')} <ArrowLeft size={17} /></Link>
          <div className="drawer-group">
            <span>{t('تسوّق حسب القسم')}</span>
            {categories.map((category) => <Link key={category.id} to={`/category/${category.id}`} onClick={closeAll}>{t(category.name)}<ArrowLeft size={16} /></Link>)}
          </div>
          <Link to="/about" onClick={closeAll}>{t('من نحن')} <ArrowLeft size={17} /></Link>
          <Link to="/" state={{ scrollTo: 'faq' }} onClick={closeAll}>{t('الأسئلة الشائعة')} <ArrowLeft size={17} /></Link>
        </nav>
        <div className="drawer-language">
          <span>{t('لغة الموقع')}</span>
          <div role="group" aria-label={t('لغة الموقع')}>
            <button className={i18n.resolvedLanguage !== 'he' ? 'active' : ''} onClick={() => i18n.changeLanguage('ar')} aria-pressed={i18n.resolvedLanguage !== 'he'}>العربية</button>
            <button className={i18n.resolvedLanguage === 'he' ? 'active' : ''} onClick={() => i18n.changeLanguage('he')} aria-pressed={i18n.resolvedLanguage === 'he'}>עברית</button>
          </div>
        </div>
        <div className="drawer-note"><span>{t('تفصيل حسب الطلب')}</span><span>{t('الطلب والتأكيد عبر واتساب')}</span></div>
        <div className="drawer-social">
          <a href={whatsappLink(t('مرحباً فرشة، أريد الاستفسار عن الأثاث.'), settings.contact.whatsappNumber)} target="_blank" rel="noreferrer"><WhatsAppIcon size={19} />{t('واتساب')}</a>
          <a href={settings.contact.instagram} target="_blank" rel="noreferrer"><InstagramIcon size={19} />{t('إنستغرام')}</a>
        </div>
      </aside>
    </div>}

    {searchOpen && <div className="overlay-backdrop search-backdrop" onClick={closeAll}>
      <section className="overlay-panel search-panel" role="dialog" aria-modal="true" aria-label={t('البحث في المنتجات')} onClick={(event) => event.stopPropagation()}>
        <div className="search-top container-wide">
          <div className="search-field">
            <Search size={23} strokeWidth={1.5} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && results[0]) goToProduct(results[0].id) }} placeholder={t('ابحث عن أريكة، غرفة نوم، خزانة…')} aria-label={t('عبارة البحث')} data-autofocus />
            {query && <button className="clear-search" onClick={() => setQuery('')} aria-label={t('مسح البحث')}><X size={18} /></button>}
          </div>
          <button className="search-close" onClick={closeAll}>{t('إغلاق')}</button>
        </div>
        <div className="search-results container-wide">
          <p className="search-caption">{query ? t('نتائج البحث ({{count}})', { count: formatNumber(results.length) }) : t('مقترحات من فرشة')}</p>
          {results.length ? <div className="search-grid">{results.map((product) => <button key={product.id} className="search-result" onClick={() => goToProduct(product.id)}>
            <img src={product.image} alt="" />
            <span><small>{t(product.category)}</small><strong>{t(product.name)}</strong><b>{formatStorePrice(product.price)}</b></span>
            <ArrowLeft size={18} />
          </button>)}</div> : <div className="empty-search"><Search size={30} /><h3>{t('لم نجد نتيجة مطابقة')}</h3><p>{t('جرّب كلمة أبسط مثل «كنب» أو «غرف نوم».')}</p></div>}
        </div>
      </section>
    </div>}

    {cartOpen && <div className="overlay-backdrop" onClick={closeAll}>
      <aside className="overlay-panel drawer drawer-left" role="dialog" aria-modal="true" aria-label={t('قائمة الطلب')} onClick={(event) => event.stopPropagation()}>
        <div className="drawer-header">
          <div><h2>{t('قائمة الطلب')}</h2><span>{t('{{count}} منتجات', { count: formatNumber(store.cart.reduce((sum, item) => sum + item.qty, 0)) })}</span></div>
          <button className="icon-button" onClick={closeAll} aria-label={t('إغلاق قائمة الطلب')} data-autofocus><X size={23} /></button>
        </div>
        {cartDetails.length ? <>
          <div className="drawer-scroll cart-items">{cartDetails.map((item) => <div className="cart-item" key={`${item.productId}-${item.color}-${item.size}`}>
            <Link to={`/product/${item.productId}`} onClick={closeAll} className="cart-item-image"><img src={item.product?.image} alt={t(item.product?.name || '')} /></Link>
            <div className="cart-item-info">
              <Link to={`/product/${item.productId}`} onClick={closeAll}>{t(item.product?.name || '')}</Link>
              <small>{[item.color && !item.product?.hideColorOption ? t(item.color) : '', item.size ? t(item.size) : ''].filter(Boolean).join(' · ')}</small>
              <strong>{formatStorePrice((item.product ? getProductUnitPrice(item.product, item.size) : 0) * item.qty)}</strong>
              <div className="quantity-control">
                <button onClick={() => store.updateQty(item.productId, 1, item.color, item.size)} aria-label={t('زيادة الكمية')}><Plus size={15} /></button>
                <span>{formatNumber(item.qty)}</span>
                <button onClick={() => store.updateQty(item.productId, -1, item.color, item.size)} aria-label={t('تقليل الكمية')}><Minus size={15} /></button>
              </div>
            </div>
            <button className="remove-item" onClick={() => store.removeFromCart(item.productId, item.color, item.size)} aria-label={t('حذف {{name}}', { name: t(item.product?.name || '') })}><Trash2 size={17} /></button>
          </div>)}</div>
          <div className="cart-summary">
            <div><span>{t(total > 0 ? 'الإجمالي المبدئي' : 'الأسعار')}</span><strong>{formatStorePrice(total)}</strong></div>
            <p>{t('لن يتم أي دفع داخل الموقع. نراجع المقاس والخامة والتوصيل ونؤكد السعر معك عبر واتساب.')}</p>
            <a className="primary-button" href={cartWhatsapp} onClick={() => { createOrder.mutate({ language: i18n.resolvedLanguage === 'he' ? 'he' : 'ar', origin: window.location.origin, items: store.cart.map((item) => ({ productId: item.productId, qty: item.qty, color: item.color, size: item.size })) }) }} target="_blank" rel="noreferrer">{t('إرسال الطلب عبر واتساب')} <ArrowLeft size={18} /></a>
            <button className="text-button" onClick={closeAll}>{t('متابعة التسوق')}</button>
          </div>
        </> : <div className="empty-drawer"><ShoppingBag size={38} strokeWidth={1.2} /><h3>{t('قائمة طلبك فارغة')}</h3><p>{t('أضف القطع التي تريدها، ثم أرسل القائمة كاملة عبر واتساب.')}</p><button className="primary-button" onClick={() => { closeAll(); navigate('/category/all') }}>{t('تصفح المنتجات')}</button></div>}
      </aside>
    </div>}

    {favoritesOpen && <div className="overlay-backdrop" onClick={closeAll}>
      <aside className="overlay-panel drawer drawer-left" role="dialog" aria-modal="true" aria-label={t('قائمة المفضلة')} onClick={(event) => event.stopPropagation()}>
        <div className="drawer-header"><div><h2>{t('قائمتي المفضلة')}</h2><span>{t('القطع التي حفظتها للرجوع إليها')}</span></div><button className="icon-button" onClick={closeAll} aria-label={t('إغلاق المفضلة')} data-autofocus><X size={23} /></button></div>
        {store.favorites.length ? <div className="drawer-scroll favorites-list">{store.favorites.map((id) => {
          const product = getProduct(id)
          if (!product) return null
          return <div className="favorite-row" key={id}>
            <button className="favorite-row-main" onClick={() => goToProduct(id)}><img src={product.image} alt="" /><span><strong>{t(product.name)}</strong><small>{formatStorePrice(product.price)}</small></span></button>
            <button className="icon-button" onClick={() => store.addToCart(id, 1, product.colors[0].name, product.sizes[0])} aria-label={t('أضف {{name}} لقائمة الطلب', { name: t(product.name) })}><ShoppingBag size={19} /></button>
          </div>
        })}</div> : <div className="empty-drawer"><Heart size={38} strokeWidth={1.2} /><h3>{t('لا توجد قطع محفوظة بعد')}</h3><p>{t('اضغط على القلب في أي منتج ليظهر هنا.')}</p><button className="primary-button" onClick={() => { closeAll(); navigate('/category/all') }}>{t('اكتشف المجموعة')}</button></div>}
      </aside>
    </div>}

    <div className={`store-toast ${store.toast ? 'is-visible' : ''} ${store.toastCartAction ? 'has-action' : ''}`} role="status" aria-live="polite">
      <span>{store.toast}</span>
      {store.toast && store.toastCartAction && <button type="button" onClick={() => { store.dismissToast(); store.setCartOpen(true) }}>{t('عرض القائمة')} <ArrowLeft size={15} /></button>}
    </div>
  </>
}
