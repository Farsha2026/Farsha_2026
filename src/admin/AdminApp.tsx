import { useEffect, useRef, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import { LayoutDashboard, Package, Tags, Percent, ClipboardList, Images, Settings, Store, Menu, X, LogOut, ExternalLink } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import DashboardPage from './DashboardPage'
import ProductsPage from './ProductsPage'
import ProductEditor from './ProductEditor'
import CategoriesPage from './CategoriesPage'
import DiscountsPage from './DiscountsPage'
import OrdersPage from './OrdersPage'
import ContentPage from './ContentPage'
import MediaPage from './MediaPage'
import './Admin.css'

const navigation = [
  { to: '/admin.html', label: 'الرئيسية', icon: LayoutDashboard, end: true },
  { to: '/admin.html/products', label: 'المنتجات', icon: Package },
  { to: '/admin.html/categories', label: 'الأقسام', icon: Tags },
  { to: '/admin.html/discounts', label: 'التخفيضات', icon: Percent },
  { to: '/admin.html/orders', label: 'الطلبات', icon: ClipboardList },
  { to: '/admin.html/media', label: 'مكتبة الصور', icon: Images },
  { to: '/admin.html/content', label: 'المحتوى والإعدادات', icon: Settings },
]

export default function AdminApp() {
  const { user, isLoading, isAuthenticated, logout } = useAuth({ pollSession: true })
  const [menuOpen, setMenuOpen] = useState(false)
  const wasAuthenticated = useRef(false)
  useEffect(() => { if (isAuthenticated) wasAuthenticated.current = true }, [isAuthenticated])

  if (isLoading) return <div className="admin-loading"><img src="/images/farsha-logo.png" alt="فرشة" /><span>جارٍ تحميل لوحة التحكم…</span></div>
  if (!isAuthenticated) return <Navigate to="/admin-login" state={wasAuthenticated.current ? { kicked: true } : undefined} replace />
  if (user?.role !== 'admin') return <div className="admin-loading"><h1>هذه المنطقة مخصصة لمالك المتجر</h1><p>الحساب الحالي لا يملك صلاحية الإدارة.</p><button className="admin-button secondary" onClick={logout}><LogOut size={17} />تسجيل الخروج</button></div>

  return <div className="admin-app" dir="rtl">
    <Toaster position="top-center" richColors closeButton />
    {menuOpen && <button className="admin-sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="إغلاق القائمة" />}
    <aside className={`admin-sidebar ${menuOpen ? 'is-open' : ''}`}>
      <div className="admin-brand"><img src="/images/farsha-logo-light.png" alt="فرشة" /><div><strong>لوحة التحكم</strong><span>إدارة المتجر والمحتوى</span></div><button onClick={() => setMenuOpen(false)} aria-label="إغلاق القائمة"><X size={20} /></button></div>
      <nav className="admin-nav" aria-label="أقسام لوحة التحكم">
        {navigation.map((item) => <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setMenuOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}><item.icon size={19} strokeWidth={1.7} /><span>{item.label}</span></NavLink>)}
      </nav>
      <div className="admin-sidebar-bottom">
        <NavLink to="/" className="admin-store-link"><Store size={18} /><span>عرض المتجر</span><ExternalLink size={15} /></NavLink>
        <button onClick={logout}><LogOut size={18} /><span>تسجيل الخروج</span></button>
        <div className="admin-user"><span>{user.name?.charAt(0) || 'ف'}</span><div><strong>{user.name || 'مالك المتجر'}</strong><small>{user.email || 'مدير المتجر'}</small></div></div>
      </div>
    </aside>
    <div className="admin-workspace">
      <header className="admin-topbar"><button className="admin-menu-button" onClick={() => setMenuOpen(true)} aria-label="فتح قائمة الإدارة"><Menu size={22} /></button><div><span className="admin-topbar-kicker">فرشة للأثاث</span><strong>إدارة المتجر</strong></div><NavLink to="/" className="admin-button secondary"><Store size={17} />عرض المتجر</NavLink></header>
      <main className="admin-main">
        <Routes>
          <Route index element={<DashboardPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/new" element={<ProductEditor />} />
          <Route path="products/:id/edit" element={<ProductEditor />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="discounts" element={<DiscountsPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="media" element={<MediaPage />} />
          <Route path="content" element={<ContentPage />} />
          <Route path="*" element={<Navigate to="/admin.html" replace />} />
        </Routes>
      </main>
    </div>
  </div>
}
