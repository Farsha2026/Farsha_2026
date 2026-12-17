import { useRef, useState } from 'react'
import { LoaderCircle, Trash2, UploadCloud } from 'lucide-react'
import { toast } from 'sonner'
import { trpc } from '../providers/trpc'
import AdminImage from './AdminImage'

export function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export default function ImageField({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const upload = trpc.storage.upload.useMutation()

  const selectFile = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { toast.error('اختر ملف صورة صالحاً'); return }
    if (file.size > 12 * 1024 * 1024) { toast.error('الصورة يجب أن تكون أصغر من 12MB'); return }
    setUploading(true)
    try {
      const result = await upload.mutateAsync({ name: file.name, contentBase64: await fileToBase64(file), contentType: file.type })
      onChange(result.key)
      toast.success('تم رفع الصورة وحفظها')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر رفع الصورة')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return <div className="admin-image-field">
    <div className="admin-image-preview">{value ? <AdminImage src={value} alt={label} /> : <UploadCloud size={24} />}</div>
    <div className="admin-image-actions">
      <strong>{label}</strong>
      <span>{value ? 'الصورة محفوظة ويمكن استبدالها أو حذفها.' : 'PNG أو JPG أو WEBP، حتى 12MB.'}</span>
      <div><button type="button" className="admin-button secondary" disabled={uploading} onClick={() => inputRef.current?.click()}>{uploading ? <LoaderCircle className="spin" size={16} /> : <UploadCloud size={16} />}{uploading ? 'جارٍ الرفع…' : value ? 'استبدال الصورة' : 'رفع صورة'}</button>{value && <button type="button" className="admin-icon-button danger" onClick={() => onChange('')} aria-label={`حذف ${label}`}><Trash2 size={16} /></button>}</div>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(event) => void selectFile(event.target.files?.[0])} />
    </div>
  </div>
}
