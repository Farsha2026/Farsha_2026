import type { ReactNode } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'

export default function SortableRow({ id, disabled = false, label, children }: {
  id: string
  disabled?: boolean
  label: string
  children: ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled })
  return <tr ref={setNodeRef} className={`admin-sortable-row ${isDragging ? 'is-dragging' : ''} ${disabled ? 'is-sort-disabled' : ''}`} style={{ transform: CSS.Transform.toString(transform), transition }}>
    <td className="admin-drag-cell"><button type="button" className="admin-drag-handle" disabled={disabled} aria-label={label} title={disabled ? 'ألغِ عوامل التصفية لتفعيل الترتيب' : 'اسحب لتغيير الترتيب'} {...attributes} {...listeners}><GripVertical size={19} /></button></td>
    {children}
  </tr>
}
