import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ReactNode } from 'react'

export interface SortableItem {
  id: string
}

interface SortableGridProps<T extends SortableItem> {
  items: T[]
  disabled?: boolean
  className?: string
  onReorder: (items: T[]) => void
  renderItem: (item: T) => ReactNode
}

function SortableCell({
  id,
  disabled,
  children,
}: {
  id: string
  disabled?: boolean
  children: ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id, disabled })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.7 : 1,
      }}
      className="touch-manipulation"
      {...attributes}
      {...listeners}
    >
      {children}
    </div>
  )
}

export function SortableGrid<T extends SortableItem>({
  items,
  disabled = false,
  className = 'grid grid-cols-3 gap-3',
  onReorder,
  renderItem,
}: SortableGridProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex((item) => item.id === active.id)
    const newIndex = items.findIndex((item) => item.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    onReorder(arrayMove(items, oldIndex, newIndex))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((item) => item.id)} strategy={rectSortingStrategy}>
        <div className={className}>
          {items.map((item) => (
            <SortableCell key={item.id} id={item.id} disabled={disabled}>
              {renderItem(item)}
            </SortableCell>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
