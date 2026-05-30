'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useClerk, useUser } from '@clerk/nextjs';
import { useTheme } from 'next-themes';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBag,
  BarChart3,
  GitBranch,
  Settings,
  QrCode,
  Crown,
  ChevronsUpDown,
  ChevronUp,
  Store,
  X,
  Plus,
  CreditCard,
  LogOut,
  UserCircle,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { useBranchStore } from '@/stores/branch-store';
import {
  useBusinesses,
  useBranches,
  useCurrentBusiness,
  useCurrentBranch,
} from '@/hooks/use-businesses';
import { useCurrentPlan } from '@/hooks/use-feature';
import { useOrders } from '@/hooks/use-orders';
import { Skeleton } from '@/components/ui/skeleton';
import { InstallAppButton } from '@/components/dashboard/install-app-button';

const navItems = [
  { title: 'Overview', href: '/overview', icon: LayoutDashboard },
  { title: 'Menu Builder', href: '/menu', icon: UtensilsCrossed },
  { title: 'Orders', href: '/orders', icon: ShoppingBag },
  { title: 'Analytics', href: '/analytics', icon: BarChart3 },
  { title: 'Branches', href: '/branches', icon: GitBranch },
  { title: 'QR Codes', href: '/qr-codes', icon: QrCode },
  { title: 'Billing', href: '/billing', icon: CreditCard },
  { title: 'Settings', href: '/settings', icon: Settings },
];

function ThemeLogo() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const src = mounted && resolvedTheme === 'dark' ? '/snail-dash-dark.svg' : '/snail.svg';
  return (
    <Image
      src={src}
      alt='Qorobi'
      width={32}
      height={32}
      className='w-8 h-8'
    />
  );
}

export function AppSidebar() {
  const { isMobile, setOpenMobile } = useSidebar();

  const pathname = usePathname();
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();

  const currentBusiness = useCurrentBusiness();
  const currentBranch = useCurrentBranch();
  const currentPlan = useCurrentPlan();
  const setCurrentBusinessId = useBranchStore((s) => s.setCurrentBusinessId);
  const setCurrentBranchId = useBranchStore((s) => s.setCurrentBranchId);

  const { data: businesses, isLoading: loadingBusinesses } = useBusinesses();
  const { data: branches } = useBranches(currentBusiness?.id ?? null);

  // Live order count — pending/accepted/preparing orders that need attention
  const { data: orders } = useOrders(currentBranch?.id ?? null);
  const activeOrderCount = orders?.filter((o) =>
    ['pending_verification', 'accepted', 'preparing'].includes(o.status)
  ).length ?? 0;

  // ── Mobile UX: auto-close the drawer after any meaningful action
  // (page nav, branch switch, business switch, footer links). On
  // desktop this is a cheap no-op since the mobile state isn't read.
  const closeMobile = useCallback(() => {
    if (isMobile) setOpenMobile(false);
  }, [isMobile, setOpenMobile]);

  // Highlight the nav item for the current route OR any sub-route of
  // it, e.g. `/settings/billing` should still light up the Settings
  // item. The `+ '/'` boundary prevents `/menu` accidentally matching
  // a hypothetical `/menu-archive`.
  const isItemActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/');

  return (
    <Sidebar>
      {/* ── Logo ── */}
      <SidebarHeader className='px-4 py-4'>
        <div className='flex items-center gap-3'>
          <div className='w-8 h-8 rounded-lg flex items-center justify-center shrink-0'>
            <ThemeLogo />
          </div>
          <div className='flex-1 min-w-0'>
            <p className='font-semibold text-sm'>Qorobi</p>
            <p className='text-xs text-muted-foreground'>
              Restaurant Management
            </p>
          </div>
          {/* Close button — mobile only */}
          {isMobile && (
            <button
              onClick={() => setOpenMobile(false)}
              className='w-7 h-7 flex items-center justify-center rounded-md hover:bg-sidebar-accent transition-colors'
            >
              <X className='w-4 h-4 text-muted-foreground' />
            </button>
          )}
        </div>
      </SidebarHeader>

      {/* ── Branch Switcher ── */}
      <div className='px-3 pb-2'>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className='w-full flex items-center gap-3 rounded-lg bg-sidebar-accent px-3 py-2.5 hover:bg-sidebar-accent/80 transition-colors text-left border border-sidebar-border'>
              <div className='w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0'>
                <Store className='w-3.5 h-3.5 text-primary' />
              </div>
              <div className='flex-1 min-w-0'>
                {loadingBusinesses ? (
                  <>
                    <Skeleton className='h-3 w-24 mb-1' />
                    <Skeleton className='h-2.5 w-16' />
                  </>
                ) : (
                  <>
                    <p className='text-sm font-medium truncate'>
                      {currentBusiness?.name ?? 'Select Business'}
                    </p>
                    <p className='text-xs text-muted-foreground truncate'>
                      {currentBranch?.name ?? 'Select Branch'}
                    </p>
                  </>
                )}
              </div>
              <ChevronsUpDown className='w-4 h-4 text-muted-foreground shrink-0' />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className='w-64'
            side='bottom'
            align='start'
            sideOffset={4}
          >
            {/* Branches under current business */}
            {branches && branches.length > 0 && (
              <>
                <DropdownMenuLabel className='text-xs text-muted-foreground'>
                  {currentBusiness?.name}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {branches.map((branch) => (
                  <DropdownMenuItem
                    key={branch.id}
                    className='flex items-center gap-2 cursor-pointer'
                    onClick={() => {
                      setCurrentBranchId(branch.id);
                      closeMobile();
                    }}
                  >
                    <div
                      className='w-5 h-5 rounded shrink-0'
                      style={{ backgroundColor: branch.theme_color }}
                    />
                    <div>
                      <p className='text-sm font-medium'>{branch.name}</p>
                      {branch.address && (
                        <p className='text-xs text-muted-foreground'>
                          {branch.address}
                        </p>
                      )}
                    </div>
                    {currentBranch?.id === branch.id && (
                      <span className='ml-auto text-xs text-primary'>✓</span>
                    )}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
              </>
            )}

            {/* Other businesses */}
            {businesses && businesses.length > 1 && (
              <>
                <DropdownMenuLabel className='text-xs text-muted-foreground'>
                  Switch Business
                </DropdownMenuLabel>
                {businesses
                  .filter((b) => b.id !== currentBusiness?.id)
                  .map((business) => (
                    <DropdownMenuItem
                      key={business.id}
                      className='cursor-pointer'
                      onClick={() => {
                        setCurrentBusinessId(business.id);
                        closeMobile();
                      }}
                    >
                      <Store className='w-4 h-4 mr-2' />
                      {business.name}
                    </DropdownMenuItem>
                  ))}
                <DropdownMenuSeparator />
              </>
            )}

            <DropdownMenuItem asChild>
              <Link
                href='/branches'
                className='flex items-center gap-2 cursor-pointer text-xs text-muted-foreground'
                onClick={closeMobile}
              >
                <Plus className='w-3.5 h-3.5' />
                Manage branches
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* ── Navigation ── */}
      <SidebarContent className='px-3'>
        <SidebarGroup className='p-0'>
          <SidebarGroupContent>
            <SidebarMenu className='gap-0.5'>
              {navItems.map((item) => {
                const isOrders = item.href === '/orders';
                const showDot = isOrders && activeOrderCount > 0 && !isItemActive(item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isItemActive(item.href)}
                      size='default'
                      className='h-9 px-3'
                    >
                      <Link href={item.href} onClick={closeMobile}>
                        <item.icon className='w-4 h-4' />
                        <span>{item.title}</span>
                        {showDot && (
                          <span className='ml-auto flex items-center gap-1'>
                            <span className='h-2 w-2 rounded-full bg-red-500 animate-pulse' />
                            <span className='text-xs font-semibold text-red-500'>
                              {activeOrderCount}
                            </span>
                          </span>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* ── Footer ── */}
      <SidebarFooter className='px-3 py-4 gap-3'>
        {/* Upgrade prompt — hidden when on Pro (highest plan) */}
        {currentPlan !== 'pro' && (
          <div className='rounded-xl bg-primary/10 border border-primary/20 p-3 space-y-2'>
            <div className='flex items-center gap-2'>
              <Crown className='w-4 h-4 text-primary' />
              <span className='text-xs font-semibold text-primary'>
                {!currentPlan || currentPlan === 'starter'
                  ? 'Upgrade to Growth'
                  : 'Upgrade to Pro'}
              </span>
            </div>
            <p className='text-xs text-muted-foreground leading-relaxed'>
              {!currentPlan || currentPlan === 'starter'
                ? 'Unlock ordering, advanced analytics, and more.'
                : 'Get white-label branding and more branches.'}
            </p>
            <Link
              href='/billing'
              className='block w-full text-center text-xs bg-primary text-primary-foreground rounded-lg py-1.5 font-medium hover:bg-primary/90 transition-colors'
              onClick={closeMobile}
            >
              Upgrade Now
            </Link>
          </div>
        )}

        {/* Install App — only renders when browser deems the app installable */}
        <InstallAppButton />

        {/* User */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className='w-full flex items-center gap-3 rounded-lg border bg-sidebar-accent px-3 py-2.5 hover:bg-sidebar-accent/80 transition-colors text-left'>
              {user?.imageUrl ? (
                <Image
                  src={user.imageUrl}
                  alt={user.fullName ?? 'Avatar'}
                  width={28}
                  height={28}
                  className='w-7 h-7 rounded-md object-cover shrink-0'
                />
              ) : (
                <div className='w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0 text-xs font-semibold text-primary'>
                  {user?.firstName?.[0] ?? '?'}
                </div>
              )}
              <div className='flex-1 min-w-0'>
                <p className='text-sm font-medium truncate leading-tight'>
                  {user?.fullName ?? user?.firstName ?? 'My Account'}
                </p>
                <p className='text-xs text-muted-foreground truncate leading-tight'>
                  {user?.primaryEmailAddress?.emailAddress ?? ''}
                </p>
              </div>
              <ChevronUp className='w-3.5 h-3.5 text-muted-foreground shrink-0' />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side='top' align='start' className='w-56 mb-1'>
            <DropdownMenuItem
              className='cursor-pointer gap-2'
              onClick={() => openUserProfile()}
            >
              <UserCircle className='w-4 h-4' />
              Manage Account
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className='cursor-pointer gap-2 text-destructive focus:text-destructive'
              onClick={() => signOut({ redirectUrl: '/' })}
            >
              <LogOut className='w-4 h-4' />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
