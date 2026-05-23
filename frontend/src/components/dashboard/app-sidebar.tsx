'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBag,
  BarChart3,
  GitBranch,
  Settings,
  QrCode,
  Crown,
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
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { Badge } from '@/components/ui/badge';

const navItems = [
  {
    title: 'Overview',
    href: '/overview',
    icon: LayoutDashboard,
  },
  {
    title: 'Menu Builder',
    href: '/menu',
    icon: UtensilsCrossed,
  },
  {
    title: 'Orders',
    href: '/orders',
    icon: ShoppingBag,
    badge: 'New',
  },
  {
    title: 'Analytics',
    href: '/analytics',
    icon: BarChart3,
  },
  {
    title: 'Branches',
    href: '/branches',
    icon: GitBranch,
  },
  {
    title: 'QR Codes',
    href: '/qr-codes',
    icon: QrCode,
  },
  {
    title: 'Settings',
    href: '/settings',
    icon: Settings,
  },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar>
      {/* Header — Logo */}
      <SidebarHeader className='p-4'>
        <div className='flex items-center gap-3'>
          <div className='w-8 h-8 rounded-lg bg-primary flex items-center justify-center'>
            <span className='text-primary-foreground font-bold text-sm'>S</span>
          </div>
          <div>
            <p className='font-semibold text-sm'>Servora</p>
            <p className='text-xs text-muted-foreground'>
              Restaurant Management
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      {/* Navigation */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={pathname === item.href}>
                    <Link href={item.href} className='flex items-center gap-3'>
                      <item.icon className='w-4 h-4' />
                      <span>{item.title}</span>
                      {item.badge && (
                        <Badge
                          variant='secondary'
                          className='ml-auto text-xs py-0 px-1.5 bg-primary/10 text-primary'
                        >
                          {item.badge}
                        </Badge>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer — Upgrade + User */}
      <SidebarFooter className='p-4 space-y-3'>
        {/* Upgrade prompt */}
        <div className='rounded-lg bg-primary/10 border border-primary/20 p-3 space-y-2'>
          <div className='flex items-center gap-2'>
            <Crown className='w-4 h-4 text-primary' />
            <span className='text-xs font-semibold text-primary'>
              Upgrade to Growth
            </span>
          </div>
          <p className='text-xs text-muted-foreground'>
            Unlock ordering, advanced analytics, and more.
          </p>
          <Link
            href='/settings/billing'
            className='block w-full text-center text-xs bg-primary text-primary-foreground rounded-md py-1.5 font-medium hover:bg-primary/90 transition-colors'
          >
            Upgrade Now
          </Link>
        </div>

        <SidebarSeparator />

        {/* User button from Clerk */}
        <div className='flex items-center gap-3'>
          <UserButton />
          <div className='flex-1 min-w-0'>
            <p className='text-sm font-medium truncate'>My Account</p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
