'use client';

import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { Category } from '@/types/api';

interface CategoryListProps {
  categories: Category[];
  selectedId: string | null;
  onSelect: (category: Category) => void;
  onAdd: () => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  onReorder: (orderedIds: string[]) => void;
  itemCounts: Record<string, number>;
}

function SortableCategoryItem({
  category,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
  itemCount,
}: {
  category: Category;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  itemCount: number;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 rounded-lg px-3 py-2.5 cursor-pointer group transition-colors',
        isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
      )}
      onClick={onSelect}
    >
      <button
        {...attributes}
        {...listeners}
        className='cursor-grab active:cursor-grabbing touch-none shrink-0'
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className='w-3.5 h-3.5 opacity-40' />
      </button>

      <span className='flex-1 text-sm font-medium truncate'>
        {category.name['en'] ?? Object.values(category.name)[0]}
      </span>

      <Badge
        variant='secondary'
        className={cn(
          'text-xs px-1.5 py-0 h-5 shrink-0',
          isSelected
            ? 'bg-primary-foreground/20 text-primary-foreground border-0'
            : 'bg-muted-foreground/10',
        )}
      >
        {itemCount}
      </Badge>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className='opacity-100 xl:opacity-0 xl:group-hover:opacity-100 transition-opacity shrink-0 p-1 -m-1'
            onClick={(e) => e.stopPropagation()}
            aria-label='Category options'
          >
            <MoreHorizontal className='w-4 h-4' />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-36'>
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
          >
            <Pencil className='w-3.5 h-3.5 mr-2' />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            className='text-destructive focus:text-destructive'
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <Trash2 className='w-3.5 h-3.5 mr-2' />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function CategoryList({
  categories,
  selectedId,
  onSelect,
  onAdd,
  onEdit,
  onDelete,
  onReorder,
  itemCounts,
}: CategoryListProps) {
  const sensors = useSensors(useSensor(PointerSensor));

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = categories.findIndex((c) => c.id === active.id);
    const newIndex = categories.findIndex((c) => c.id === over.id);
    const reordered = arrayMove(categories, oldIndex, newIndex);
    onReorder(reordered.map((c) => c.id));
  }

  return (
    <div className='flex flex-col h-full'>
      <div className='flex items-center justify-between px-3 py-2 border-b'>
        <h3 className='text-sm font-semibold'>Categories</h3>
        <Button
          size='sm'
          variant='ghost'
          className='h-7 w-7 p-0'
          onClick={onAdd}
        >
          <Plus className='w-4 h-4' />
        </Button>
      </div>

      <div className='flex-1 overflow-y-auto p-2 space-y-0.5'>
        {categories.length === 0 ? (
          <div className='text-center py-8'>
            <p className='text-xs text-muted-foreground'>No categories yet</p>
            <Button
              size='sm'
              variant='outline'
              className='mt-2 text-xs h-7'
              onClick={onAdd}
            >
              Add first category
            </Button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={categories.map((c) => c.id)}
              strategy={verticalListSortingStrategy}
            >
              {categories.map((category) => (
                <SortableCategoryItem
                  key={category.id}
                  category={category}
                  isSelected={selectedId === category.id}
                  onSelect={() => onSelect(category)}
                  onEdit={() => onEdit(category)}
                  onDelete={() => onDelete(category)}
                  itemCount={itemCounts[category.id] ?? 0}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      <div className='px-3 py-2 border-t'>
        <p className='text-xs text-muted-foreground text-center'>
          Drag to reorder
        </p>
      </div>
    </div>
  );
}
