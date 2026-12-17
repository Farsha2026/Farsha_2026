import { useMemo, useState } from 'react'
import { ClipboardList, ExternalLink, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { trpc } from '../providers/trpc'
import { formatPrice } from '../data'
import AdminLoading from './AdminLoading'

const statusLabels = { new: 'جديد', contacted: 'تم التواصل', completed: 'مكتمل', cancelled: 'ملغى' }

export default function OrdersPage() {
  const query = trpc.admin.orders.useQuery()
  const [status, setStatus] = useState('all')
  const [selected, setSelected] = useState<number | null>(null)
  const utils = trpc.useUtils()
  const update = trpc.admin.updateOrderStatus.useMutation({ onSuccess: () => { void utils.admin.orders.invalidate(); void utils.admin.overview.invalidate(); toast.success('تم تحديث حالة الطلب') }, onError: (error) => toast.error(error.message) })
  const orders = useMemo(() => (query.data || []).filter((order) => status === 'all' || order.status === status), [query.data, status])

  return <div className="admin-page">
    <div className="admin-page-heading"><div><h1>الطلبات</h1><p>طلبات واتساب المسجلة من الموقع، مع المنتجات والروابط والكميات.</p></div><select className="admin-heading-select" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="تصفية الطلبات"><option value="all">كل الطلبات</option>{Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></div>
    {query.isLoading ? <AdminLoading /> : <section className="admin-panel admin-table-panel"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>الطلب</th><th>التاريخ</th><th>المنتجات</th><th>الإجمالي</th><th>الحالة</th><th>التفاصيل</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id} className={selected === order.id ? 'is-selected' : ''}><td><strong dir="ltr">{order.orderNumber}</strong><small className="admin-table-subtitle">{order.language === 'he' ? 'עברית' : 'العربية'}</small></td><td>{new Date(order.createdAt).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' })}</td><td>{order.items.reduce((sum, item) => sum + item.qty, 0)} قطعة</td><td><strong>{formatPrice(order.total)}</strong></td><td><select className={`admin-order-status ${order.status}`} value={order.status} onChange={(event) => update.mutate({ id: order.id, status: event.target.value as typeof order.status })} aria-label={`حالة ${order.orderNumber}`}>{Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></td><td><button className="admin-button secondary small" onClick={() => setSelected(selected === order.id ? null : order.id)}>{selected === order.id ? 'إخفاء' : 'عرض'}</button></td></tr>)}</tbody></table></div>{selected && (() => { const order = orders.find((item) => item.id === selected); if (!order) return null; return <div className="admin-order-details"><div className="admin-panel-heading"><div><h2>تفاصيل {order.orderNumber}</h2><p>تم تسجيل الطلب قبل فتح واتساب.</p></div><a className="admin-button secondary" href={`https://wa.me/?text=${encodeURIComponent(`متابعة الطلب ${order.orderNumber}`)}`} target="_blank" rel="noreferrer"><MessageCircle size={16} />متابعة واتساب</a></div><div className="admin-order-items">{order.items.map((item, index) => <article key={`${item.productId}-${index}`}>{item.imageUrl && <img src={item.imageUrl} alt={item.name} />}<div><strong>{item.name}</strong><span>{[item.color, item.size].filter(Boolean).join(' · ') || 'بدون خيارات إضافية'}</span><small>الكمية: {item.qty} · {formatPrice(item.price)}</small></div>{item.productUrl && <a href={item.productUrl} target="_blank" rel="noreferrer" aria-label={`فتح ${item.name}`}><ExternalLink size={18} /></a>}</article>)}</div><div className="admin-order-total"><span>الإجمالي المبدئي</span><strong>{formatPrice(order.total)}</strong></div></div> })()}{!orders.length && <div className="admin-empty"><ClipboardList size={30} /><h3>لا توجد طلبات هنا</h3><p>عند إرسال العميل طلباً إلى واتساب سيظهر تلقائياً.</p></div>}</section>}
  </div>
}
