export default function AdminLoading({ label = 'جارٍ تحميل البيانات…' }: { label?: string }) {
  return <div className="admin-inline-loading"><span className="admin-skeleton-line" /><span className="admin-skeleton-line short" /><p>{label}</p></div>
}
