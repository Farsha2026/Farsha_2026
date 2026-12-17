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

const MAX_IMAGE_EDGE = 1600

async function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function prepareImage(file: File): Promise<{ contentBase64: string; contentType: string; name: string }> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('no-canvas')
    context.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()
    for (const type of ['image/webp', 'image/jpeg']) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82))
      if (blob && blob.type === type) {
        const extension = type === 'image/webp' ? 'webp' : 'jpg'
        return {
          contentBase64: await blobToBase64(blob),
          contentType: type,
          name: file.name.replace(/\.[a-z0-9]+$/i, '') + '.' + extension,
        }
      }
    }
    throw new Error('no-encoder')
  } catch {
    return { contentBase64: await fileToBase64(file), contentType: file.type, name: file.name }
  }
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
      const prepared = await prepareImage(file)
      const result = await upload.mutateAsync({ name: prepared.name, contentBase64: prepared.contentBase64, contentType: prepared.contentType })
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
