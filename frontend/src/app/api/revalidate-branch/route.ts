import { auth } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Internal-only route for dashboard use.
 * Requires an active Clerk session — no shared secret needed client-side.
 * Called after a branch config save to immediately flush the ISR cache for /m/[slug].
 */
export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { slug } = await req.json();
  if (!slug || typeof slug !== 'string') {
    return NextResponse.json({ error: 'Missing slug' }, { status: 400 });
  }

  revalidatePath(`/m/${slug}`);
  return NextResponse.json({ revalidated: true });
}
