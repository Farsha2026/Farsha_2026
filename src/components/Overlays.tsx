import { useEffect, useState } from 'react'
import { ArrowLeft, ChevronDown, Heart, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { formatNumber, formatPrice, formatStorePrice, getProductUnitPrice, whatsappLink } from '../data'
import { useStore } from '../store'
import { useCatalog } from '../catalog'
import { trpc } from '../providers/trpc'
import { InstagramIcon, WhatsAppIcon } from './BrandIcons'

export default function Overlays() {
  const store = useStore()
  const { menuOpen, cartOpen, favoritesOpen, setMenuOpen, setCartOpen, setFavoritesOpen } = store
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { categories, products, settings } = useCatalog()
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const getProduct = (id?: string) => products.find((product) => product.id === id)
  const createOrder = trpc.catalog.createOrder.useMutation()
  const anyOpen = menuOpen || cartOpen || favoritesOpen
  const closeAll = () => { setMenuOpen(false); setCartOpen(false); setFavoritesOpen(false) }

  useEffect(() => { if (!menuOpen) setCategoriesOpen(false) }, [menuOpen])

  useEffect(() => {
    if (!anyOpen) return
    document.body.style.overflow = 'hidden'
    const timer = setTimeout(() => document.querySelector<HTMLElement>('.overlay-panel [data-autofocus]')?.focus(), 60)
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeAll() }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = ''; clearTimeout(timer); document.removeEventListener('keydown', onKey) }
  }, [anyOpen])

  const cartDetails = store.cart.map((item) => ({ ...item, product: getProduct(item.productId) })).filter((item) => item.product)
  const total = cartDetails.reduce((sum, item) => sum + (item.product ? getProductUnitPrice(item.product, item.size) : 0) * item.qty, 0)
  const langPrefix = i18n.resolvedLanguage === 'ar' ? '/ar' : ''
  const cartMessage = `${t('مرحباً فرشة، أريد تأكيد طلبي:')}\n\n${cartDetails.map((item) => {
    const options = [item.color && !item.product?.hideColorOption ? t(item.color) : '', item.size ? t(item.size) : ''].filter(Boolean).join(' · ')
    return `• ${t(item.product?.name || '')} × ${formatNumber(item.qty)}${options ? ` — ${options}` : ''}\n${window.location.origin}${langPrefix}/product/${item.productId}`
  }).join('\n\n')}\n\n${total > 0 ? `${t('مجموع الأسعار التقديري:')} ${formatPrice(total)}\n` : ''}${t('أرجو تأكيد التوفر والسعر النهائي والتوصيل.')}`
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
          <div className="drawer-primary-group">
            <Link to="/" onClick={closeAll}>{t('الرئيسية')} <ArrowLeft size={17} /></Link>
            <Link to="/category/all" onClick={closeAll}>{t('جميع المنتجات')} <ArrowLeft size={17} /></Link>
            <Link to="/design" onClick={closeAll}>{t('تصميم حسب ذوقك')} <ArrowLeft size={17} /></Link>
          </div>
          <div className="drawer-group drawer-category-group">
            <button type="button" className="drawer-group-toggle" onClick={() => setCategoriesOpen((current) => !current)} aria-expanded={categoriesOpen} aria-controls="drawer-category-links">
              <span>{t('تسوّق حسب القسم')}</span><ChevronDown size={18} className={categoriesOpen ? 'open' : ''} />
            </button>
            {categoriesOpen && <div className="drawer-category-links" id="drawer-category-links">
              {categories.map((category) => <Link key={category.id} to={`/category/${category.id}`} onClick={closeAll}>{t(category.name)}<ArrowLeft size={16} /></Link>)}
            </div>}
          </div>
          <div className="drawer-secondary-group">
            <Link to="/about" onClick={closeAll}>{t('من نحن')} <ArrowLeft size={17} /></Link>
            <Link to="/" state={{ scrollTo: 'faq' }} onClick={closeAll}>{t('الأسئلة الشائعة')} <ArrowLeft size={17} /></Link>
          </div>
        </nav>
        <div className="drawer-note"><span>{t('تفصيل حسب الطلب')}</span><span>{t('الطلب والتأكيد عبر واتساب')}</span></div>
        <div className="drawer-social">
          <a href={whatsappLink(t('مرحباً فرشة، أريد الاستفسار عن الأثاث.'), settings.contact.whatsappNumber)} target="_blank" rel="noreferrer"><WhatsAppIcon size={19} />{t('واتساب')}</a>
          <a href={settings.contact.instagram} target="_blank" rel="noreferrer"><InstagramIcon size={19} />{t('إنستغرام')}</a>
        </div>
      </aside>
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
