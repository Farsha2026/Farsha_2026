import { Heart, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { formatNumber, formatPrice, formatStorePrice, type Product } from '../data'
import { useStore } from '../store'

export default function ProductCard({ product, showAddButton = true }: { product: Product; showAddButton?: boolean }) {
  const { favorites, toggleFavorite, addToCart } = useStore()
  const { t } = useTranslation()
  const favorite = favorites.includes(product.id)
  const name = t(product.name)

  return <article className="product-card" data-reveal>
    <div className="product-media">
      <Link to={`/product/${product.id}`} aria-label={t('عرض {{name}}', { name })}>
        <img className="product-image product-image-main" src={product.image} alt={name} loading="lazy" />
        <img className="product-image product-image-hover" src={product.hover} alt="" loading="lazy" />
      </Link>
      {product.outOfStock ? <span className="product-badge product-stock-badge">{t('نفذ المخزون')}</span> : product.badge && <span className="product-badge">{t(product.badge)}</span>}
      {product.discountPercent ? <span className="product-discount-badge">{t('خصم {{discount}}٪', { discount: formatNumber(product.discountPercent) })}</span> : null}
      <button className={`favorite-button ${favorite ? 'is-favorite' : ''}`} onClick={() => toggleFavorite(product.id)} aria-label={t(favorite ? 'إزالة {{name}} من المفضلة' : 'إضافة {{name}} إلى المفضلة', { name })}>
        <Heart size={19} fill={favorite ? 'currentColor' : 'none'} strokeWidth={1.5} />
      </button>
    </div>
    <div className="product-info">
      <span className="product-category">{t(product.category)}</span>
      <Link to={`/product/${product.id}`} className="product-name">{name}</Link>
      <div className="product-price">
        {product.price > 0 && product.pricePrefix && <span className="price-prefix">{t(product.pricePrefix)} </span>}
        <strong>{formatStorePrice(product.price)}</strong>
        {product.price > 0 && product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
      </div>
      {showAddButton && (product.outOfStock ? <button className="add-cart-button is-disabled" disabled><ShoppingBag size={17} strokeWidth={1.6} /><span>{t('نفذ المخزون')}</span></button> : <button className="add-cart-button" onClick={() => addToCart(product.id, 1, product.colors[0].name, product.sizes[0])}>
        <ShoppingBag size={17} strokeWidth={1.6} />
        <span>{t('أضف لطلبك')}</span>
      </button>)}
    </div>
  </article>
}
