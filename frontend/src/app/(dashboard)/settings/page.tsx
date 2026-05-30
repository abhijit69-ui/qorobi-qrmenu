'use client';

import { useAuth } from '@clerk/nextjs';
import { LogOut } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/page-header';
import { Button } from '@/components/ui/button';
import { ProfileSection } from '@/components/settings/profile-section';
import { BusinessSection } from '@/components/settings/business-section';
import { SubscriptionSection } from '@/components/settings/subscription-section';
import { PublicMenuSection } from '@/components/settings/public-menu-section';
import { DangerZoneSection } from '@/components/settings/danger-zone-section';
import { ProFeaturesSection } from '@/components/settings/pro-features-section';
import { AppearanceSection } from '@/components/settings/appearance-section';
import { CashierAccessSection } from '@/components/settings/cashier-access-section';
import { KitchenAccessSection } from '@/components/settings/kitchen-access-section';
import { DisplayViewSection } from '@/components/settings/display-view-section';

export default function SettingsPage() {
  const { signOut } = useAuth();

  return (
    <div className='flex flex-col h-screen overflow-hidden'>
      <PageHeader
        title='Settings'
        description='Manage your account and business preferences.'
        actions={
          <Button
            variant='outline'
            size='sm'
            onClick={() => signOut({ redirectUrl: '/' })}
          >
            <LogOut className='w-3.5 h-3.5 mr-1.5' />
            Sign Out
          </Button>
        }
      />

      <div className='flex-1 overflow-y-auto'>
        <div className='max-w-5xl mx-auto px-6 py-8'>
          <div className='grid grid-cols-1 lg:grid-cols-3 gap-4 lg:grid-rows-[auto_auto_auto]'>
            <div className='lg:col-span-2 h-full'>
              <ProfileSection />
            </div>
            <div className='lg:col-span-1 h-full'>
              <SubscriptionSection />
            </div>
            <div className='lg:col-span-1 h-full'>
              <BusinessSection />
            </div>
            <div className='lg:col-span-1 h-full'>
              <AppearanceSection />
            </div>
            <div className='lg:col-span-1 h-full'>
              <PublicMenuSection />
            </div>
            <div className='lg:col-span-3 h-full'>
              <DisplayViewSection />
            </div>
            <div className='lg:col-span-3 h-full'>
              <CashierAccessSection />
            </div>
            <div className='lg:col-span-3 h-full'>
              <KitchenAccessSection />
            </div>
            <div className='lg:col-span-3 h-full'>
              <ProFeaturesSection />
            </div>
            <div className='lg:col-span-3 h-full'>
              <DangerZoneSection />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
