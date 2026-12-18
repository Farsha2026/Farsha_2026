import { BarChart3, Eye, MessageCircle, ShoppingBag, Globe, MonitorSmartphone, Link2, TrendingUp } from 'lucide-react'
import { trpc } from '../providers/trpc'
import AdminLoading from './AdminLoading'

const DEVICE_LABELS: Record<string, string> = {
  'iphone-ipad': 'آيفون / آيباد',
  'android': 'أندرويد',
  'mobile-other': 'جوال آخر',
  'desktop': 'كمبيوتر',
}

const PAGE_LABELS: [RegExp, string][] = [
  [/^\/(he)?\/?$/, 'الرئيسية'],
  [/^\/(he)?\/category\//, 'صفحة قسم'],
  [/^\/(he)?\/product\//, 'صفحة منتج'],
  [/^\/(he)?\/design/, 'أداة التصميم'],
  [/^\/(he)?\/about/, 'من نحن'],
]

function pageLabel(path: string) {
  for (const [pattern, label] of PAGE_LABELS) if (pattern.test(path)) return label
  return path.replace(/^\/he/, '') || 'الرئيسية'
}

export default function StatsPage() {
  const { data, isLoading } = trpc.analytics.stats.useQuery()
  if (isLoading || !data) return <AdminLoading />
  const maxViews = Math.max(1, ...data.series.map((d) => d.views))
  const metrics = [
    { label: 'زيارات اليوم', value: data.today.views, note: `${data.today.whatsapp} نقرة واتساب اليوم`, icon: Eye },
    { label: 'زيارات آخر 7 أيام', value: data.week.views, note: `${data.week.whatsapp} نقرة واتساب`, icon: TrendingUp },
    { label: 'زيارات آخر 30 يوم', value: data.month.views, note: `${data.month.whatsapp} نقرة واتساب`, icon: BarChart3 },
    { label: 'الطلبات آخر 30 يوم', value: data.month.orders, note: `${data.month.totalOrders} إجمالي الطلبات`, icon: ShoppingBag },
  ]
  return <div className="admin-page">
    <div className="admin-page-heading"><div><h1>إحصاءات الموقع</h1><p>حركة الزوار والمنتجات الأكثر اهتمامًا — تُحدَّث لحظيًا ولا تجمع أي بيانات شخصية.</p></div></div>
    <section className="admin-metrics" aria-label="ملخص الإحصاءات">{metrics.map((metric) => <div className="admin-metric" key={metric.label}><div><span>{metric.label}</span><strong>{metric.value}</strong><small>{metric.note}</small></div><metric.icon size={23} strokeWidth={1.5} /></div>)}</section>

    <section className="admin-panel stats-panel">
      <div className="admin-panel-heading"><div><h2>الزيارات — آخر 14 يومًا</h2><p>عدد زيارات الصفحات يوميًا</p></div></div>
      {data.series.length ? <div className="stats-chart" dir="ltr">
        {data.series.map((day) => <div className="stats-bar-col" key={day.date} title={`${day.date}: ${day.views} زيارة، ${day.whatsapp} واتساب`}>
          <span className="stats-bar-value">{day.views || ''}</span>
          <div className="stats-bar" style={{ height: `${Math.max(3, (day.views / maxViews) * 100)}%` }} />
          <span className="stats-bar-date">{day.date.slice(8)}</span>
        </div>)}
      </div> : <div className="admin-empty"><BarChart3 size={30} /><h3>لا توجد بيانات بعد</h3><p>تبدأ الأرقام بالظهور مع أول زيارة بعد التحديث.</p></div>}
    </section>

    <div className="stats-grid">
      <section className="admin-panel stats-panel">
        <div className="admin-panel-heading"><div><h2>المنتجات الأكثر مشاهدة</h2><p>آخر 30 يومًا</p></div><Eye size={18} /></div>
        {data.topProducts.length ? <ol className="stats-list">{data.topProducts.map((item) => <li key={item.id}><span>{item.name}</span><strong>{item.count}</strong></li>)}</ol> : <p className="stats-empty-note">لا مشاهدات مسجلة بعد.</p>}
      </section>
      <section className="admin-panel stats-panel">
        <div className="admin-panel-heading"><div><h2>الأكثر طلبًا عبر واتساب</h2><p>نقرات زر واتساب من صفحة المنتج</p></div><MessageCircle size={18} /></div>
        {data.topWhatsappProducts.length ? <ol className="stats-list">{data.topWhatsappProducts.map((item) => <li key={item.id}><span>{item.name}</span><strong>{item.count}</strong></li>)}</ol> : <p className="stats-empty-note">لا نقرات مسجلة بعد.</p>}
      </section>
      <section className="admin-panel stats-panel">
        <div className="admin-panel-heading"><div><h2>الصفحات الأكثر زيارة</h2><p>آخر 30 يومًا</p></div><Globe size={18} /></div>
        {data.topPages.length ? <ol className="stats-list">{data.topPages.map((item) => <li key={item.path}><span>{pageLabel(item.path)}</span><strong>{item.count}</strong></li>)}</ol> : <p className="stats-empty-note">لا زيارات مسجلة بعد.</p>}
      </section>
      <section className="admin-panel stats-panel">
        <div className="admin-panel-heading"><div><h2>الأجهزة</h2><p>آخر 30 يومًا</p></div><MonitorSmartphone size={18} /></div>
        {data.devices.length ? <ol className="stats-list">{data.devices.map((item) => <li key={item.device}><span>{DEVICE_LABELS[item.device] || item.device}</span><strong>{item.count}</strong></li>)}</ol> : <p className="stats-empty-note">لا بيانات بعد.</p>}
      </section>
      <section className="admin-panel stats-panel">
        <div className="admin-panel-heading"><div><h2>مصادر الزيارات</h2><p>من أين وصل الزوار</p></div><Link2 size={18} /></div>
        {data.refs.length ? <ol className="stats-list" dir="ltr">{data.refs.map((item) => <li key={item.host}><span>{item.host === 'direct' ? 'مباشر / تطبيقات' : item.host}</span><strong>{item.count}</strong></li>)}</ol> : <p className="stats-empty-note">لا بيانات بعد.</p>}
      </section>
    </div>
  </div>
}
