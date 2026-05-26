'use client';

import { memo } from 'react';
import {
  GripVertical,
  MoreHorizontal,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import type { MenuItem } from '@/types/api';
import Image from 'next/image';

interface ItemCardProps {
  item: MenuItem;
  currency: string;
  onEdit: (item: MenuItem) => void;
  onDelete: (item: MenuItem) => void;
  onToggle: (itemId: string) => void;
}

export const ItemCard = memo(function ItemCard({
  item,
  currency,
  onEdit,
  onDelete,
  onToggle,
}: ItemCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const name = item.name['en'] ?? Object.values(item.name)[0] ?? 'Untitled';
  const description =
    item.description?.['en'] ?? Object.values(item.description ?? {})[0];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors group',
        isDragging && 'shadow-lg',
      )}
    >
      {/* Drag handle */}
      <button
        {...attributes}
        {...listeners}
        className='cursor-grab active:cursor-grabbing touch-none shrink-0 text-muted-foreground'
      >
        <GripVertical className='w-4 h-4' />
      </button>

      {/* Image */}
      {item.image_url ? (
        <Image
          src={item.image_url}
          alt={name}
          width={48}
          height={48}
          className='w-12 h-12 rounded-lg object-cover shrink-0'
        />
      ) : (
        <div className='w-12 h-12 rounded-lg bg-muted flex items-center justify-center shrink-0'>
          <span className='text-lg'>🍽️</span>
        </div>
      )}

      {/* Info */}
      <div className='flex-1 min-w-0'>
        <div className='flex items-center gap-2'>
          <p className='text-sm font-medium truncate'>{name}</p>
          {!item.is_available && (
            <Badge
              variant='secondary'
              className='text-xs bg-red-500/10 text-red-600 border-0 shrink-0'
            >
              Sold Out
            </Badge>
          )}
          {item.tags && item.tags.length > 0 && (
            <div className='hidden sm:flex gap-1'>
              {item.tags.slice(0, 2).map((tag) => (
                <Badge
                  key={tag}
                  variant='outline'
                  className='text-xs py-0 px-1.5 h-4'
                >
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
        {description && (
          <p className='text-xs text-muted-foreground truncate mt-0.5'>
            {description}
          </p>
        )}
        {item.prep_time_min && (
          <p className='text-xs text-muted-foreground mt-0.5'>
            ⏱ {item.prep_time_min} min
          </p>
        )}
      </div>

      {/* Price */}
      <p className='text-sm font-semibold shrink-0'>
        {formatCurrency(item.price, currency)}
      </p>

      {/* Availability toggle */}
      <Switch
        checked={item.is_available}
        onCheckedChange={() => onToggle(item.id)}
        className='shrink-0'
      />

      {/* Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className='opacity-100 xl:opacity-0 xl:group-hover:opacity-100 transition-opacity shrink-0 text-muted-foreground'>
            <MoreHorizontal className='w-4 h-4' />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-36'>
          <DropdownMenuItem onClick={() => onEdit(item)}>
            <Pencil className='w-3.5 h-3.5 mr-2' />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onToggle(item.id)}>
            {item.is_available ? (
              <>
                <EyeOff className='w-3.5 h-3.5 mr-2' />
                Mark Sold Out
              </>
            ) : (
              <>
                <Eye className='w-3.5 h-3.5 mr-2' />
                Mark Available
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className='text-destructive focus:text-destructive'
            onClick={() => onDelete(item)}
          >
            <Trash2 className='w-3.5 h-3.5 mr-2' />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
});
