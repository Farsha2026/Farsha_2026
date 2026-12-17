import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import i18n from './i18n'
import { useCatalog } from './catalog'

type CartItem = { productId: string; qty: number; color?: string; size?: string }
type StoreContextValue = {
  cart: CartItem[]
  favorites: string[]
  menuOpen: boolean
  searchOpen: boolean
  cartOpen: boolean
  favoritesOpen: boolean
  toast: string
  toastCartAction: boolean
  setMenuOpen: (open: boolean) => void
  setSearchOpen: (open: boolean) => void
  setCartOpen: (open: boolean) => void
  setFavoritesOpen: (open: boolean) => void
  addToCart: (productId: string, qty?: number, color?: string, size?: string, openCart?: boolean) => void
  updateQty: (productId: string, delta: number, color?: string, size?: string) => void
  removeFromCart: (productId: string, color?: string, size?: string) => void
  toggleFavorite: (productId: string) => void
  notify: (message: string, showCartAction?: boolean) => void
  dismissToast: () => void
}

const StoreContext = createContext<StoreContextValue | null>(null)
const readLocal = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) || '') as T } catch { return fallback }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { products } = useCatalog()
  const [cart, setCart] = useState<CartItem[]>(() => readLocal('farsha-cart', []))
  const [favorites, setFavorites] = useState<string[]>(() => readLocal('farsha-favorites', []))
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [favoritesOpen, setFavoritesOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [toastCartAction, setToastCartAction] = useState(false)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => { localStorage.setItem('farsha-cart', JSON.stringify(cart)) }, [cart])
  useEffect(() => { localStorage.setItem('farsha-favorites', JSON.stringify(favorites)) }, [favorites])

  const dismissToast = () => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast('')
    setToastCartAction(false)
  }

  const notify = (message: string, showCartAction = false) => {
    setToast(message)
    setToastCartAction(showCartAction)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => { setToast(''); setToastCartAction(false) }, 3600)
  }

  const addToCart = (productId: string, qty = 1, color?: string, size?: string, openCart = true) => {
    setCart((current) => {
      const existing = current.find((item) => item.productId === productId && item.color === color && item.size === size)
      if (existing) return current.map((item) => item === existing ? { ...item, qty: item.qty + qty } : item)
      return [...current, { productId, qty, color, size }]
    })
    setMenuOpen(false)
    setSearchOpen(false)
    setFavoritesOpen(false)
    if (openCart) setCartOpen(true)
    notify(i18n.t('أُضيف «{{name}}» إلى قائمة طلبك', { name: i18n.t(products.find((product) => product.id === productId)?.name || 'المنتج') }), !openCart)
  }

  const updateQty = (productId: string, delta: number, color?: string, size?: string) => {
    setCart((current) => current.map((item) => item.productId === productId && item.color === color && item.size === size ? { ...item, qty: Math.max(1, item.qty + delta) } : item))
  }

  const removeFromCart = (productId: string, color?: string, size?: string) => setCart((current) => current.filter((item) => !(item.productId === productId && item.color === color && item.size === size)))
  const toggleFavorite = (productId: string) => {
    const exists = favorites.includes(productId)
    setFavorites((current) => exists ? current.filter((id) => id !== productId) : [...current, productId])
    notify(i18n.t(exists ? 'أُزيل المنتج من المفضلة' : 'حُفظ المنتج في المفضلة'))
  }

  return <StoreContext.Provider value={{ cart, favorites, menuOpen, searchOpen, cartOpen, favoritesOpen, toast, toastCartAction, setMenuOpen, setSearchOpen, setCartOpen, setFavoritesOpen, addToCart, updateQty, removeFromCart, toggleFavorite, notify, dismissToast }}>
    {children}
  </StoreContext.Provider>
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used within StoreProvider')
  return context
}
