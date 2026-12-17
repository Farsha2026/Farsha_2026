import { useRef, useState } from 'react'
import { Images, LoaderCircle, Trash2, UploadCloud } from 'lucide-react'
import { toast } from 'sonner'
import { trpc } from '../providers/trpc'
import { prepareImage } from './ImageField'
import AdminImage from './AdminImage'
import AdminLoading from './AdminLoading'

export default function MediaPage() {
  const query = trpc.storage.list.useQuery()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const utils = trpc.useUtils()
  const upload = trpc.storage.upload.useMutation()
  const remove = trpc.storage.remove.useMutation({ onSuccess: () => { void utils.storage.list.invalidate(); toast.success('تم حذف الصورة') }, onError: (error) => toast.error(error.message) })

  const selectFile = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 12 * 1024 * 1024) { toast.error('اختر صورة صالحة أصغر من 12MB'); return }
    setUploading(true)
    try {
      const prepared = await prepareImage(file)
      await upload.mutateAsync({ name: prepared.name, contentBase64: prepared.contentBase64, contentType: prepared.contentType })
      await utils.storage.list.invalidate()
      toast.success('تمت إضافة الصورة إلى المكتبة')
    } catch (error) { toast.error(error instanceof Error ? error.message : 'تعذر رفع الصورة') }
    finally { setUploading(false); if (inputRef.current) inputRef.current.value = '' }
  }

  return <div className="admin-page">
    <div className="admin-page-heading"><div><h1>مكتبة الصور</h1><p>الصور المرفوعة للمنتجات والأقسام وواجهة المتجر.</p></div><button className="admin-button" disabled={uploading} onClick={() => inputRef.current?.click()}>{uploading ? <LoaderCircle className="spin" size={17} /> : <UploadCloud size={17} />}{uploading ? 'جارٍ الرفع…' : 'رفع صورة'}</button><input ref={inputRef} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void selectFile(event.target.files?.[0])} /></div>
    {query.isLoading ? <AdminLoading /> : <section className="admin-media-grid">{query.data?.map((file) => <article className="admin-media-card" key={file.key}><div className="admin-media-image"><AdminImage src={file.key} alt={file.name} /></div><div><strong title={file.name}>{file.name.split('/').pop()}</strong><span>{Math.max(1, Math.round(file.size / 1024))} KB · {new Date(file.createdAt).toLocaleDateString('ar')}</span><button className="admin-icon-button danger" onClick={() => { if (window.confirm('حذف الصورة من المكتبة؟ تأكد أنها غير مستخدمة في منتج أو قسم.')) remove.mutate({ key: file.key }) }} aria-label={`حذف ${file.name}`}><Trash2 size={16} /></button></div></article>)}</section>}
    {!query.isLoading && !query.data?.length && <div className="admin-empty"><Images size={30} /><h3>مكتبة الصور فارغة</h3><p>ارفع أول صورة لاستخدامها في المنتجات والأقسام.</p></div>}
  </div>
}
