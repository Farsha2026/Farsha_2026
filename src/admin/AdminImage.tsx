import { ImageOff } from 'lucide-react'
import { trpc } from '../providers/trpc'

export function isStorageKey(value: string) {
  return Boolean(value) && !value.startsWith('/') && !value.startsWith('http://') && !value.startsWith('https://')
}

export default function AdminImage({ src, alt = '', className = '' }: { src: string; alt?: string; className?: string }) {
  const stored = isStorageKey(src)
  const query = trpc.storage.url.useQuery({ key: src }, { enabled: stored, staleTime: 8 * 60 * 1000, retry: 1 })
  const url = stored ? query.data?.url : src
  if (!src || (stored && query.isLoading)) return <span className={`admin-image-placeholder ${className}`}><ImageOff size={20} /></span>
  if (!url) return <span className={`admin-image-placeholder ${className}`}><ImageOff size={20} /></span>
  return <img className={className} src={url} alt={alt} loading="lazy" />
}
