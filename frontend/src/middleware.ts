import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/m(.*)',
  '/kitchen(.*)',
  '/api/onboarding-complete',
]);

export default clerkMiddleware(async (auth, req) => {
  if (isPublicRoute(req)) {
    return NextResponse.next();
  }

  const { userId, sessionClaims } = await auth();

  // Not signed in — redirect to sign in
  if (!userId) {
    const signInUrl = new URL('/sign-in', req.url);
    return NextResponse.redirect(signInUrl);
  }

  const onboardingComplete =
    (sessionClaims?.metadata as Record<string, unknown>)?.onboardingComplete ===
    true;

  // Signed in but onboarding not done — redirect to onboarding
  // unless they're already on the onboarding page
  if (!onboardingComplete && !req.nextUrl.pathname.startsWith('/onboarding')) {
    return NextResponse.redirect(new URL('/onboarding', req.url));
  }

  // Onboarding done but trying to access onboarding again — redirect to overview
  if (onboardingComplete && req.nextUrl.pathname.startsWith('/onboarding')) {
    return NextResponse.redirect(new URL('/overview', req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)',
  ],
};
