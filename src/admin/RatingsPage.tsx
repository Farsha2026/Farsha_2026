import { useMemo, useState } from 'react'
import { Check, ExternalLink, MessageSquare, Star, X } from 'lucide-react'
import { toast } from 'sonner'
import { trpc } from '../providers/trpc'
import AdminLoading from './AdminLoading'

const statusLabels = { pending: 'بانتظار المراجعة', approved: 'معتمد', rejected: 'مرفوض' }
type RatingStatus = keyof typeof statusLabels

export default function RatingsPage() {
  const query = trpc.ratings.list.useQuery()
  const [status, setStatus] = useState<'all' | RatingStatus>('pending')
  const utils = trpc.useUtils()
  const moderate = trpc.ratings.moderate.useMutation({
    onSuccess: (result, variables) => {
      void utils.ratings.list.invalidate()
      void utils.ratings.product.invalidate({ productId: result.productId })
      toast.success(variables.status === 'approved' ? 'تم اعتماد التقييم ونشره' : 'تم رفض التقييم')
    },
    onError: (error) => toast.error(error.message),
  })
  const ratings = useMemo(() => (query.data || []).filter((rating) => status === 'all' || rating.status === status), [query.data, status])
  const pendingCount = (query.data || []).filter((rating) => rating.status === 'pending').length

  return <div className="admin-page">
    <div className="admin-page-heading"><div><h1>تقييمات الزبائن</h1><p>راجع التقييمات والتعليقات قبل ظهورها في صفحة المنتج. لديك {pendingCount} تقييم بانتظار المراجعة.</p></div><select className="admin-heading-select" value={status} onChange={(event) => setStatus(event.target.value as typeof status)} aria-label="تصفية التقييمات"><option value="pending">بانتظار المراجعة</option><option value="approved">المعتمدة</option><option value="rejected">المرفوضة</option><option value="all">كل التقييمات</option></select></div>
    {query.isLoading ? <AdminLoading /> : ratings.length ? <div className="admin-ratings-list">{ratings.map((rating) => <article className="admin-panel admin-rating-card" key={rating.id}>
      <div className="admin-rating-top"><div><div className="admin-rating-stars" aria-label={`${rating.rating} من 5`}>{[1, 2, 3, 4, 5].map((star) => <Star key={star} size={17} fill={star <= rating.rating ? 'currentColor' : 'none'} />)}</div><a className="admin-rating-product" href={`/product/${rating.productId}`} target="_blank" rel="noreferrer">{rating.productName}<ExternalLink size={14} /></a></div><span className={`admin-status ${rating.status}`}>{statusLabels[rating.status]}</span></div>
      {rating.comment ? <p className="admin-rating-comment">{rating.comment}</p> : <p className="admin-rating-no-comment"><MessageSquare size={15} />بدون تعليق</p>}
      <div className="admin-rating-bottom"><time>{new Date(rating.createdAt).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' })}</time><div className="admin-row-actions">{rating.status !== 'approved' && <button className="admin-button small" disabled={moderate.isPending} onClick={() => moderate.mutate({ id: rating.id, status: 'approved' })}><Check size={16} />اعتماد ونشر</button>}{rating.status !== 'rejected' && <button className="admin-button secondary small danger" disabled={moderate.isPending} onClick={() => moderate.mutate({ id: rating.id, status: 'rejected' })}><X size={16} />رفض</button>}</div></div>
    </article>)}</div> : <div className="admin-empty"><Star size={30} /><h3>{status === 'pending' ? 'لا توجد تقييمات بانتظار المراجعة' : 'لا توجد تقييمات هنا'}</h3><p>عندما يرسل الزبائن تقييمات جديدة ستظهر هنا للمراجعة.</p></div>}
  </div>
}
