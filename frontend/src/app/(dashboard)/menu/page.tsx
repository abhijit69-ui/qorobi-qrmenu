'use client';

import { useState, useCallback, useEffect } from 'react';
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
  arrayMove,
} from '@dnd-kit/sortable';
import { PageHeader } from '@/components/dashboard/page-header';
import { CategoryList } from '@/components/menu/category-list';
import { ItemCard } from '@/components/menu/item-card';
import { ItemEditor } from '@/components/menu/item-editor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Plus, Search, Eye } from 'lucide-react';
import { useBranchStore } from '@/stores/branch-store';
import {
  useCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  useReorderCategories,
  useItems,
  useCreateItem,
  useUpdateItem,
  useDeleteItem,
  useToggleAvailability,
  useUploadMenuImage,
  useFullMenu,
  useReorderItems,
} from '@/hooks/use-menu';
import type { Category, MenuItem } from '@/types/api';
import type { SaveItemData } from '@/components/menu/item-editor';

export default function MenuPage() {
  const { currentBranch } = useBranchStore();
  const branchId = currentBranch?.id ?? null;
  const currency = currentBranch?.currency ?? 'USD';

  // UI state
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null,
  );
  const [editingItem, setEditingItem] = useState<MenuItem | null | undefined>(
    undefined,
  );
  // undefined = panel closed, null = new item, MenuItem = edit item
  const [searchQuery, setSearchQuery] = useState('');
  const [addCategoryOpen, setAddCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null,
  );
  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);

  // Sensors for drag and drop
  const sensors = useSensors(useSensor(PointerSensor));

  // Queries
  const { data: categories = [], isLoading: loadingCategories } =
    useCategories(branchId);

  // Fetch full menu once on load to get accurate counts for all categories immediately
  const { data: fullMenu } = useFullMenu(branchId);

  // Derive activeCategory BEFORE useItems so we can pass the right categoryId.
  // selectedCategory is null on first render — fall back to first category.
  const activeCategory =
    selectedCategory ?? (categories.length > 0 ? categories[0] : null);

  const { data: items = [], isLoading: loadingItems } = useItems(
    branchId,
    activeCategory?.id ?? null,
  );

  // Visited counts accumulate as categories are clicked — used as fallback
  // when fullMenu hasn't loaded yet or after mutations invalidate fullMenu.
  const [visitedCountsMap, setVisitedCountsMap] = useState<
    Record<string, number>
  >({});

  useEffect(() => {
    if (activeCategory && !loadingItems) {
      setVisitedCountsMap((prev) => ({
        ...prev,
        [activeCategory.id]: items.length,
      }));
    }
  }, [activeCategory?.id, items.length, loadingItems, activeCategory]);

  // Build counts — prefer fullMenu (accurate from first render), fall back to visited counts
  const itemCounts = categories.reduce(
    (acc, cat) => {
      const fullMenuCat = fullMenu?.find((c) => c.id === cat.id);
      const count = fullMenuCat?.items?.length ?? visitedCountsMap[cat.id] ?? 0;
      return { ...acc, [cat.id]: count };
    },
    {} as Record<string, number>,
  );

  // Mutations
  const createCategory = useCreateCategory(branchId!);
  const updateCategory = useUpdateCategory(branchId!);
  const deleteCategory = useDeleteCategory(branchId!);
  const reorderCategories = useReorderCategories(branchId!);
  const createItem = useCreateItem(branchId!, activeCategory?.id ?? '');
  const updateItem = useUpdateItem(branchId!, activeCategory?.id ?? '');
  const deleteItem = useDeleteItem(branchId!, activeCategory?.id ?? '');
  const toggleAvailability = useToggleAvailability(
    branchId!,
    activeCategory?.id ?? '',
  );
  const reorderItemsMutation = useReorderItems(
    branchId!,
    activeCategory?.id ?? '',
  );
  const uploadImage = useUploadMenuImage(branchId!);

  const filteredItems = items.filter((item) => {
    if (!searchQuery) return true;
    const name = item.name['en'] ?? Object.values(item.name)[0] ?? '';
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Handlers
  const handleSaveItem = useCallback(
    async (data: SaveItemData) => {
      // Upload image to Cloudinary only on save (deferred upload)
      let imageUrl = data.image_url;
      if (data.image_file) {
        imageUrl = await uploadImage.mutateAsync(data.image_file);
      }

      const createPayload = {
        ...data,
        image_url: imageUrl,
        description: data.description ?? undefined,
      };
      delete (createPayload as Record<string, unknown>).image_file;

      if (editingItem) {
        await updateItem.mutateAsync({ itemId: editingItem.id, data: { ...data, image_url: imageUrl } });
      } else {
        await createItem.mutateAsync(createPayload);
      }
      setEditingItem(undefined);
    },
    [editingItem, createItem, updateItem, uploadImage],
  );

  const handleSaveCategory = async () => {
    if (editingCategory) {
      await updateCategory.mutateAsync({
        categoryId: editingCategory.id,
        data: { name: { en: newCategoryName } },
      });
    } else {
      const newCategory = await createCategory.mutateAsync({
        en: newCategoryName,
      });
      setSelectedCategory(newCategory);
    }
    setAddCategoryOpen(false);
    setEditingCategory(null);
    setNewCategoryName('');
  };

  const handleItemReorder = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    // Use the full items list (not filteredItems) so we always send
    // all IDs — the backend requires the complete ordered set
    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(items, oldIndex, newIndex);
    reorderItemsMutation.mutate(reordered.map((i) => i.id));
  };

  const isEditorOpen = editingItem !== undefined;

  return (
    <div className='flex flex-col h-screen'>
      <PageHeader
        title='Menu Builder'
        description='Create and manage your menu items in real-time.'
        actions={
          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              className='text-xs gap-1.5'
              onClick={() =>
                window.open(`/m/${currentBranch?.slug}?preview=1`, '_blank')
              }
            >
              <Eye className='w-3.5 h-3.5' />
              Preview Menu
            </Button>
            <Button
              size='sm'
              className='text-xs gap-1.5'
              onClick={() => setEditingItem(null)}
              disabled={!activeCategory}
            >
              <Plus className='w-3.5 h-3.5' />
              Add Item
            </Button>
          </div>
        }
      />

      {/* Main layout */}
      <div className='flex flex-1 overflow-hidden'>
        {/* Categories panel — hidden on mobile */}
        <div className='hidden md:flex w-56 lg:w-64 border-r flex-col shrink-0'>
          {loadingCategories ? (
            <div className='p-3 space-y-2'>
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className='h-10 rounded-lg' />
              ))}
            </div>
          ) : (
            <CategoryList
              categories={categories}
              selectedId={activeCategory?.id ?? null}
              onSelect={setSelectedCategory}
              onAdd={() => {
                setEditingCategory(null);
                setNewCategoryName('');
                setAddCategoryOpen(true);
              }}
              onEdit={(cat) => {
                setEditingCategory(cat);
                setNewCategoryName(cat.name['en'] ?? '');
                setAddCategoryOpen(true);
              }}
              onDelete={setDeletingCategory}
              onReorder={(ids) => reorderCategories.mutate(ids)}
              itemCounts={itemCounts}
            />
          )}
        </div>

        {/* Items panel */}
        <div
          className={`flex flex-col flex-1 overflow-hidden transition-all duration-200 ${
            isEditorOpen ? 'lg:mr-80 xl:mr-96' : ''
          }`}
        >
          {/* Items toolbar */}
          <div className='flex items-center gap-3 px-4 py-3 border-b shrink-0'>
            {activeCategory && (
              <div>
                <h2 className='text-sm font-semibold'>
                  {activeCategory.name['en'] ??
                    Object.values(activeCategory.name)[0]}
                </h2>
                <p className='text-xs text-muted-foreground'>
                  {items.length} items
                </p>
              </div>
            )}
            <div className='flex-1' />
            <div className='relative w-48 lg:w-64'>
              <Search className='absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground' />
              <Input
                placeholder='Search items...'
                className='h-8 pl-8 text-xs'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Items list */}
          <div className='flex-1 overflow-y-auto p-4'>
            {!activeCategory ? (
              <div className='flex flex-col items-center justify-center h-full text-center'>
                <p className='text-sm font-medium text-muted-foreground'>
                  No category selected
                </p>
                <p className='text-xs text-muted-foreground mt-1'>
                  Create a category first to add menu items
                </p>
                <Button
                  size='sm'
                  variant='outline'
                  className='mt-3 text-xs'
                  onClick={() => setAddCategoryOpen(true)}
                >
                  <Plus className='w-3.5 h-3.5 mr-1' />
                  Add Category
                </Button>
              </div>
            ) : loadingItems ? (
              <div className='space-y-3'>
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className='h-20 rounded-lg' />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className='flex flex-col items-center justify-center h-full text-center'>
                <p className='text-sm font-medium text-muted-foreground'>
                  {searchQuery ? 'No items match your search' : 'No items yet'}
                </p>
                {!searchQuery && (
                  <Button
                    size='sm'
                    variant='outline'
                    className='mt-3 text-xs'
                    onClick={() => setEditingItem(null)}
                  >
                    <Plus className='w-3.5 h-3.5 mr-1' />
                    Add first item
                  </Button>
                )}
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleItemReorder}
              >
                <SortableContext
                  items={filteredItems.map((i) => i.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className='space-y-2'>
                    {filteredItems.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        currency={currency}
                        onEdit={setEditingItem}
                        onDelete={setDeletingItem}
                        onToggle={(item) => toggleAvailability.mutate(item.id)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </div>

        {/* Item editor — slide in panel on desktop */}
        {isEditorOpen && (
          <div className='hidden lg:flex fixed right-0 top-0 bottom-0 w-80 xl:w-96 border-l bg-background z-20 flex-col shadow-xl mt-14'>
            <ItemEditor
              item={editingItem}
              categories={categories}
              selectedCategoryId={activeCategory?.id ?? ''}
              currency={currency}
              isLoading={createItem.isPending || updateItem.isPending || uploadImage.isPending}
              onSave={handleSaveItem}
              onDelete={
                editingItem ? () => setDeletingItem(editingItem) : undefined
              }
              onClose={() => setEditingItem(undefined)}
            />
          </div>
        )}
      </div>

      {/* Add/Edit Category Dialog */}
      <Dialog
        open={addCategoryOpen}
        onOpenChange={(open) => {
          setAddCategoryOpen(open);
          if (!open) {
            setEditingCategory(null);
            setNewCategoryName('');
          }
        }}
      >
        <DialogContent className='sm:max-w-sm'>
          <DialogHeader>
            <DialogTitle className='text-sm'>
              {editingCategory ? 'Rename Category' : 'New Category'}
            </DialogTitle>
          </DialogHeader>
          <Input
            placeholder='e.g. Starters, Drinks, Desserts'
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveCategory();
            }}
            autoFocus
          />
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setAddCategoryOpen(false)}
            >
              Cancel
            </Button>
            <Button
              size='sm'
              disabled={!newCategoryName.trim()}
              onClick={handleSaveCategory}
            >
              {editingCategory ? 'Save' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Category Confirmation */}
      <AlertDialog
        open={!!deletingCategory}
        onOpenChange={(open) => !open && setDeletingCategory(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{' '}
              <strong>
                {deletingCategory?.name['en'] ??
                  Object.values(deletingCategory?.name ?? {})[0]}
              </strong>{' '}
              and all its items. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className='bg-destructive text-destructive-foreground hover:bg-destructive/90'
              onClick={() => {
                if (deletingCategory) {
                  deleteCategory.mutate(deletingCategory.id);
                  if (selectedCategory?.id === deletingCategory.id) {
                    setSelectedCategory(null);
                  }
                  setDeletingCategory(null);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Item Confirmation */}
      <AlertDialog
        open={!!deletingItem}
        onOpenChange={(open) => !open && setDeletingItem(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Item?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{' '}
              <strong>
                {deletingItem?.name['en'] ??
                  Object.values(deletingItem?.name ?? {})[0]}
              </strong>
              . This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className='bg-destructive text-destructive-foreground hover:bg-destructive/90'
              onClick={() => {
                if (deletingItem) {
                  deleteItem.mutate(deletingItem.id);
                  if (editingItem?.id === deletingItem.id) {
                    setEditingItem(undefined);
                  }
                  setDeletingItem(null);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
