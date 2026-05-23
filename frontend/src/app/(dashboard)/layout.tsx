import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { AppSidebar } from '@/components/dashboard/app-sidebar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';

async function checkOnboardingComplete(userId: string): Promise<boolean> {
  try {
    // We call our own API from the server to check if owner has businesses
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/businesses`,
      {
        headers: {
          // Server-side we use the Clerk secret key to get a token
          // For now we just check if the request succeeds
        },
        cache: 'no-store',
      },
    );
    return response.ok;
  } catch {
    return false;
  }
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  );
}
