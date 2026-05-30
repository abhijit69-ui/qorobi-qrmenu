import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/m(.*)',
  '/kitchen(.*)',
  '/cashier(.*)',
  '/api/onboarding-complete',
  '/terms',
  '/privacy',
]);

export default clerkMiddleware(async (auth, req) => {
  if (isPublicRoute(req)) {
    return NextResponse.next();
  }

  const { userId, sessionClaims } = await auth();

  if (!userId) {
    return NextResponse.redirect(new URL('/sign-in', req.url));
  }

  const metadata = (sessionClaims?.metadata ?? {}) as Record<string, unknown>;
  const subscriptionActive = metadata.subscriptionActive === true;
  const onboardingComplete = metadata.onboardingComplete === true;
  const pathname = req.nextUrl.pathname;

  // No active subscription — redirect to /subscribe
  if (!subscriptionActive && !pathname.startsWith('/subscribe')) {
    return NextResponse.redirect(new URL('/subscribe', req.url));
  }

  // Has subscription but trying to access /subscribe — skip to onboarding or dashboard
  if (subscriptionActive && pathname.startsWith('/subscribe')) {
    return NextResponse.redirect(new URL(onboardingComplete ? '/overview' : '/onboarding', req.url));
  }

  // Subscribed but onboarding not done — redirect to onboarding
  if (subscriptionActive && !onboardingComplete && !pathname.startsWith('/onboarding')) {
    return NextResponse.redirect(new URL('/onboarding', req.url));
  }

  // Fully onboarded but trying to access onboarding — redirect to overview
  if (onboardingComplete && pathname.startsWith('/onboarding')) {
    return NextResponse.redirect(new URL('/overview', req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)',
  ],
};
