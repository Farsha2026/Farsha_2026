import { Link } from 'react-router'
import { Package, Tags, Percent, ClipboardList, ArrowLeft, Plus, Store } from 'lucide-react'
import { trpc } from '../providers/trpc'
import { formatPrice } from '../data'
import AdminLoading from './AdminLoading'

export default function DashboardPage() {
  const { data, isLoading } = trpc.admin.overview.useQuery()
  if (isLoading) return <AdminLoading />
  const metrics = [
    { label: 'المنتجات النشطة', value: data?.activeProducts || 0, note: `${data?.products || 0} إجمالي المنتجات`, icon: Package, to: '/admin.html/products' },
    { label: 'الأقسام', value: data?.categories || 0, note: 'أقسام المتجر والتصنيفات', icon: Tags, to: '/admin.html/categories' },
    { label: 'التخفيضات النشطة', value: data?.activeDiscounts || 0, note: 'قواعد السعر المطبقة', icon: Percent, to: '/admin.html/discounts' },
    { label: 'الطلبات الجديدة', value: data?.newOrders || 0, note: 'طلبات واتساب التي تحتاج متابعة', icon: ClipboardList, to: '/admin.html/orders' },
  ]
  return <div className="admin-page">
    <div className="admin-page-heading"><div><h1>صباح الخير، إدارة فرشة</h1><p>كل ما يحتاجه المتجر من المنتجات والأسعار إلى الطلبات والمحتوى.</p></div><Link className="admin-button" to="/admin.html/products/new"><Plus size={17} />إضافة منتج</Link></div>
    <section className="admin-metrics" aria-label="ملخص المتجر">{metrics.map((metric) => <Link to={metric.to} className="admin-metric" key={metric.label}><div><span>{metric.label}</span><strong>{metric.value}</strong><small>{metric.note}</small></div><metric.icon size={23} strokeWidth={1.5} /></Link>)}</section>
    <div className="admin-dashboard-grid">
      <section className="admin-panel"><div className="admin-panel-heading"><div><h2>أحدث الطلبات</h2><p>طلبات العملاء المرسلة إلى واتساب</p></div><Link to="/admin.html/orders">عرض الكل <ArrowLeft size={15} /></Link></div>
        {data?.recentOrders.length ? <div className="admin-order-list">{data.recentOrders.map((order) => <Link to="/admin.html/orders" className="admin-order-row" key={order.id}><div><strong>{order.orderNumber}</strong><span>{order.items.map((item) => `${item.name} × ${item.qty}`).join('، ')}</span></div><div><strong>{formatPrice(order.total)}</strong><span className={`admin-status ${order.status}`}>{order.status === 'new' ? 'جديد' : order.status === 'contacted' ? 'تم التواصل' : order.status === 'completed' ? 'مكتمل' : 'ملغى'}</span></div></Link>)}</div> : <div className="admin-empty"><ClipboardList size={30} /><h3>لا توجد طلبات بعد</h3><p>ستظهر هنا طلبات واتساب الجديدة تلقائياً.</p></div>}
      </section>
      <aside className="admin-panel admin-quick-panel"><div className="admin-panel-heading"><div><h2>إجراءات سريعة</h2><p>اختصارات للعمل اليومي</p></div></div><div className="admin-quick-links"><Link to="/admin.html/products/new"><Plus size={18} /><span><strong>منتج جديد</strong><small>أضف صوراً وخيارات وسعراً</small></span><ArrowLeft size={16} /></Link><Link to="/admin.html/discounts"><Percent size={18} /><span><strong>إنشاء تخفيض</strong><small>على منتج أو قسم أو المتجر</small></span><ArrowLeft size={16} /></Link><Link to="/admin.html/content"><Store size={18} /><span><strong>تعديل واجهة المتجر</strong><small>الصور والنصوص ووسائل التواصل</small></span><ArrowLeft size={16} /></Link></div></aside>
    </div>
  </div>
}
