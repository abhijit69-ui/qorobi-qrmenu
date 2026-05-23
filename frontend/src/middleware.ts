import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/m(.*)',
]);

const isProtectedRoute = createRouteMatcher([
  '/overview(.*)',
  '/menu(.*)',
  '/orders(.*)',
  '/analytics(.*)',
  '/branches(.*)',
  '/settings(.*)',
  '/onboarding(.*)',
]);

export default clerkMiddleware(async (auth, req) => {
  // Allow public routes through immediately
  if (isPublicRoute(req)) {
    return NextResponse.next();
  }

  // For protected routes, check auth
  if (isProtectedRoute(req)) {
    const { userId } = await auth();

    // No session at all — redirect to sign in
    if (!userId) {
      const signInUrl = new URL('/sign-in', req.url);
      signInUrl.searchParams.set('redirect_url', req.url);
      return NextResponse.redirect(signInUrl);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)',
  ],
};
