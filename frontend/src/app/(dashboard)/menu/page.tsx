'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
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
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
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
import { Plus, Search, Eye, Pencil, Loader2 } from 'lucide-react';
import { useCurrentBranch } from '@/hooks/use-businesses';
import { useIsMobile } from '@/hooks/use-mobile';
import { MenuExportButton } from '@/components/menu/menu-export-button';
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
import { toast } from 'sonner';

export default function MenuPage() {
  const currentBranch = useCurrentBranch();
  const branchId = currentBranch?.id ?? null;
  const currency = currentBranch?.currency ?? 'USD';
  const isMobile = useIsMobile();

  // ── UI state ─────────────────────────────────────────────────────
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null,
  );
  const [editingItem, setEditingItem] = useState<MenuItem | null | undefined>(
    undefined,
  );
  // undefined = panel closed · null = new item · MenuItem = edit mode
  const [searchQuery, setSearchQuery] = useState('');
  // Debounced version — used by the filter so we don't re-filter (and
  // re-render the items list) on every keystroke. The visible input
  // value still updates immediately for responsive typing.
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 150);
    return () => clearTimeout(t);
  }, [searchQuery]);
  const [addCategoryOpen, setAddCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null,
  );
  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);
  const [manageCategoriesOpen, setManageCategoriesOpen] = useState(false);

  // ── Hydration-safe layout gating ──────────────────────────────────
  // On SSR + first client render, render both mobile & desktop trees
  // with their existing CSS hide classes (no hydration mismatch, no
  // layout flash). After mount, render only the active tree so we
  // don't pay double for DnD providers + ItemCard list rendering.
  const [hasMounted, setHasMounted] = useState(false);
  useEffect(() => {
    setHasMounted(true);
  }, []);
  const showMobile = !hasMounted || isMobile;
  const showDesktop = !hasMounted || !isMobile;

  // ── DnD sensors — PointerSensor covers mouse & touch (pen too) ───
  // TouchSensor added explicitly for better mobile long-press activation
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
  );

  // ── Queries ───────────────────────────────────────────────────────
  const { data: categories = [], isLoading: loadingCategories } =
    useCategories(branchId);
  const { data: fullMenu } = useFullMenu(branchId);

  const activeCategory =
    selectedCategory ?? (categories.length > 0 ? categories[0] : null);

  const { data: items = [], isLoading: loadingItems } = useItems(
    branchId,
    activeCategory?.id ?? null,
  );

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

  // Counts for category badges. Prefer fullMenu (accurate from first
  // render once it loads); fall back to visited-counts as we navigate.
  // Wrapped in useMemo to avoid rebuilding the object on every render
  // (and to avoid the O(N²) spread that was here before).
  const itemCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of categories) {
      const fullMenuCat = fullMenu?.find((c) => c.id === cat.id);
      counts[cat.id] =
        fullMenuCat?.items?.length ?? visitedCountsMap[cat.id] ?? 0;
    }
    return counts;
  }, [categories, fullMenu, visitedCountsMap]);

  // ── Mutations ─────────────────────────────────────────────────────
  const slug = currentBranch?.slug;
  const createCategory = useCreateCategory(branchId ?? '', slug);
  const updateCategory = useUpdateCategory(branchId ?? '', slug);
  const deleteCategory = useDeleteCategory(branchId ?? '', slug);
  const reorderCategories = useReorderCategories(branchId ?? '', slug);
  const createItem = useCreateItem(branchId ?? '', activeCategory?.id ?? '', slug);
  const updateItem = useUpdateItem(branchId ?? '', activeCategory?.id ?? '', slug);
  const deleteItem = useDeleteItem(branchId ?? '', activeCategory?.id ?? '', slug);
  const toggleAvailability = useToggleAvailability(
    branchId ?? '',
    activeCategory?.id ?? '',
    slug,
  );
  const reorderItemsMutation = useReorderItems(
    branchId ?? '',
    activeCategory?.id ?? '',
    slug,
  );
  const uploadImage = useUploadMenuImage(branchId ?? '');

  // Memoized so the items list doesn't re-filter on every render.
  // Recomputes only when items or the debounced search term change.
  const filteredItems = useMemo(() => {
    if (!debouncedSearch) return items;
    const q = debouncedSearch.toLowerCase();
    return items.filter((item) => {
      const name = item.name['en'] ?? Object.values(item.name)[0] ?? '';
      return name.toLowerCase().includes(q);
    });
  }, [items, debouncedSearch]);

  // ── Handlers ──────────────────────────────────────────────────────
  const handleSaveItem = useCallback(
    async (data: SaveItemData) => {
      if (!branchId) return;
      try {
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
          await updateItem.mutateAsync({
            itemId: editingItem.id,
            data: { ...data, image_url: imageUrl },
          });
        } else {
          await createItem.mutateAsync(createPayload);
        }
        setEditingItem(undefined);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Failed to save item');
      }
    },
    [editingItem, createItem, updateItem, uploadImage],
  );

  const handleSaveCategory = async () => {
    if (!branchId) return;
    // Re-entry guard — prevents duplicate categories from rapid clicks
    // or repeated Enter-key presses while the request is in flight.
    if (createCategory.isPending || updateCategory.isPending) return;
    if (!newCategoryName.trim()) return;

    try {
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
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save category');
    }
  };

  const handleItemReorder = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(items, oldIndex, newIndex);
    reorderItemsMutation.mutate(reordered.map((i) => i.id));
  };

  const isEditorOpen = editingItem !== undefined;

  const openAddItem = () => {
    if (activeCategory) setEditingItem(null);
  };

  // ── Shared ItemEditor props ───────────────────────────────────────
  const editorProps = {
    item: editingItem,
    categories,
    selectedCategoryId: activeCategory?.id ?? '',
    currency,
    isLoading:
      createItem.isPending || updateItem.isPending || uploadImage.isPending,
    onSave: handleSaveItem,
    onDelete: editingItem ? () => setDeletingItem(editingItem) : undefined,
    onClose: () => setEditingItem(undefined),
  };

  return (
    <div className='flex flex-col h-screen'>
      {/* ── Page header ─────────────────────────────────────────── */}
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
              {/* Label hidden on very small screens to save space */}
              <span className='hidden xs:inline'>Preview Menu</span>
              <span className='xs:hidden'>Preview</span>
            </Button>
            {branchId && (
              <MenuExportButton
                branchId={branchId}
                branchName={currentBranch?.name ?? 'Menu'}
                currency={currency}
                menuData={fullMenu}
              />
            )}
          </div>
        }
      />

      {/* ══════════════════════════════════════════════════════════════
          MOBILE LAYOUT  (hidden on lg+)
      ══════════════════════════════════════════════════════════════ */}
      {showMobile && (
      <div className='flex flex-col flex-1 overflow-hidden lg:hidden'>
        {/* Categories label + Edit / New buttons */}
        <div className='flex items-center justify-between px-4 pt-3 pb-1 shrink-0'>
          <p className='text-[11px] font-medium text-muted-foreground uppercase tracking-wider'>
            Categories
          </p>
          <div className='flex items-center gap-1.5'>
            {categories.length > 0 && (
              <Button
                variant='ghost'
                size='sm'
                className='h-7 text-xs gap-1 px-2'
                onClick={() => setManageCategoriesOpen(true)}
              >
                <Pencil className='w-3 h-3' />
                Edit
              </Button>
            )}
            <Button
              variant='outline'
              size='sm'
              className='h-7 text-xs gap-1'
              onClick={() => {
                setEditingCategory(null);
                setNewCategoryName('');
                setAddCategoryOpen(true);
              }}
            >
              <Plus className='w-3 h-3' />
              New
            </Button>
          </div>
        </div>

        {/* Horizontal category chips */}
        <div className='px-4 pb-3 shrink-0'>
          {loadingCategories ? (
            <div className='flex gap-2'>
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className='h-8 w-24 rounded-full' />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <p className='text-xs text-muted-foreground py-1'>
              No categories yet — tap New to add one.
            </p>
          ) : (
            <div className='flex gap-2 overflow-x-auto pb-1 scrollbar-none'>
              {categories.map((cat) => {
                const isActive = activeCategory?.id === cat.id;
                const count = itemCounts[cat.id] ?? 0;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-foreground border border-border hover:bg-muted/70'
                    }`}
                  >
                    {cat.name['en'] ?? Object.values(cat.name)[0]}
                    <span
                      className={`text-[11px] rounded-full px-1.5 ${
                        isActive
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Section label + search + Add Item row */}
        {activeCategory && (
          <div className='px-4 pb-3 space-y-2 shrink-0'>
            <div className='flex items-baseline gap-2'>
              <p className='text-sm font-semibold'>
                {activeCategory.name['en'] ??
                  Object.values(activeCategory.name)[0]}
              </p>
              <p className='text-xs text-muted-foreground'>
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </p>
            </div>
            <div className='flex items-center gap-2'>
              <div className='relative flex-1'>
                <Search className='absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground' />
                <Input
                  placeholder='Search items...'
                  className='h-9 pl-8 text-sm'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button
                size='sm'
                className='h-9 text-sm gap-1.5 shrink-0'
                onClick={openAddItem}
                disabled={!activeCategory}
              >
                <Plus className='w-4 h-4' />
                Add Item
              </Button>
            </div>
          </div>
        )}

        {/* Items list */}
        <div className='flex-1 overflow-y-auto px-4 pb-4'>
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
            <div className='flex flex-col items-center justify-center h-full text-center pt-10'>
              <p className='text-sm font-medium text-muted-foreground'>
                {searchQuery ? 'No items match your search' : 'No items yet'}
              </p>
              {!searchQuery && (
                <Button
                  size='sm'
                  variant='outline'
                  className='mt-3 text-xs'
                  onClick={openAddItem}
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
                      onToggle={toggleAvailability.mutate}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          DESKTOP LAYOUT  (hidden below lg)
      ══════════════════════════════════════════════════════════════ */}
      {showDesktop && (
      <div className='hidden lg:flex flex-1 overflow-hidden'>
        {/* Categories sidebar */}
        <div className='hidden lg:flex w-56 xl:w-64 border-r flex-col shrink-0'>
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
          {/* Toolbar */}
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
            <div className='relative w-48 xl:w-64'>
              <Search className='absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground' />
              <Input
                placeholder='Search items...'
                className='h-8 pl-8 text-xs'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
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
                        onToggle={toggleAvailability.mutate}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </div>

        {/* Desktop: fixed right panel */}
        {isEditorOpen && (
          <div className='fixed right-0 top-0 bottom-0 w-80 xl:w-96 border-l bg-background z-20 flex flex-col shadow-xl mt-14'>
            <ItemEditor {...editorProps} />
          </div>
        )}
      </div>
      )}

      {/* ── Mobile: bottom sheet editor ──────────────────────────── */}
      <Sheet
        open={isMobile && isEditorOpen}
        onOpenChange={(open) => {
          if (!open) setEditingItem(undefined);
        }}
      >
        <SheetContent
          side='bottom'
          // Remove the default SheetContent close button padding & radius so we
          // can render the ItemEditor header flush inside the sheet.
          className='p-0 data-[side=bottom]:h-[92svh] rounded-t-2xl flex flex-col overflow-hidden lg:hidden'
        >
          {/* Visually hidden title/description for screen readers — Radix
              Dialog requires a Title for a11y. The visible header lives
              inside the ItemEditor below. */}
          <SheetTitle className='sr-only'>
            {editingItem ? 'Edit Menu Item' : 'Add Menu Item'}
          </SheetTitle>
          <SheetDescription className='sr-only'>
            {editingItem
              ? 'Update the details of an existing menu item.'
              : 'Fill in the details to add a new item to your menu.'}
          </SheetDescription>
          {/* Drag pill — indicates swipe-to-dismiss */}
          <div className='flex justify-center pt-2.5 pb-1 shrink-0'>
            <div className='w-9 h-1 rounded-full bg-muted-foreground/25' />
          </div>
          {/* Reuse the exact same ItemEditor — no changes needed */}
          <ItemEditor {...editorProps} />
        </SheetContent>
      </Sheet>

      {/* ── Mobile: manage categories bottom sheet ─────────────── */}
      <Sheet
        open={manageCategoriesOpen}
        onOpenChange={setManageCategoriesOpen}
      >
        <SheetContent
          side='bottom'
          // Hide the built-in close X — the inner CategoryList header
          // already has an Add (+) action at top-right; the close affordance
          // here is the drag pill / backdrop tap to keep things uncluttered.
          showCloseButton={false}
          className='p-0 data-[side=bottom]:h-[80svh] rounded-t-2xl flex flex-col overflow-hidden lg:hidden'
        >
          {/* a11y: required Title + Description for Radix Dialog */}
          <SheetTitle className='sr-only'>Manage Categories</SheetTitle>
          <SheetDescription className='sr-only'>
            Reorder, rename, or delete your menu categories. Drag the handle
            to reorder.
          </SheetDescription>
          {/* Drag pill — visual swipe-to-dismiss cue */}
          <div className='flex justify-center pt-2.5 pb-1 shrink-0'>
            <div className='w-9 h-1 rounded-full bg-muted-foreground/25' />
          </div>
          {/* Reuse the same CategoryList — selecting a category also
              closes the sheet so the user lands on the chosen list. */}
          <CategoryList
            categories={categories}
            selectedId={activeCategory?.id ?? null}
            onSelect={(cat) => {
              setSelectedCategory(cat);
              setManageCategoriesOpen(false);
            }}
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
        </SheetContent>
      </Sheet>

      {/* ── Add / Edit Category Dialog (shared mobile + desktop) ── */}
      <Dialog
        open={addCategoryOpen}
        onOpenChange={(open) => {
          // Don't allow closing while a save is in flight — prevents the
          // dialog vanishing mid-request and confusing the user.
          if (
            !open &&
            (createCategory.isPending || updateCategory.isPending)
          ) {
            return;
          }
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
            disabled={createCategory.isPending || updateCategory.isPending}
            autoFocus
          />
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setAddCategoryOpen(false)}
              disabled={createCategory.isPending || updateCategory.isPending}
            >
              Cancel
            </Button>
            <Button
              size='sm'
              disabled={
                !newCategoryName.trim() ||
                createCategory.isPending ||
                updateCategory.isPending
              }
              onClick={handleSaveCategory}
            >
              {(createCategory.isPending || updateCategory.isPending) && (
                <Loader2 className='w-3.5 h-3.5 animate-spin mr-1' />
              )}
              {editingCategory ? 'Save' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Category Confirmation ──────────────────────────── */}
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
                  if (selectedCategory?.id === deletingCategory.id)
                    setSelectedCategory(null);
                  setDeletingCategory(null);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Delete Item Confirmation ──────────────────────────────── */}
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
                  if (editingItem?.id === deletingItem.id)
                    setEditingItem(undefined);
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
