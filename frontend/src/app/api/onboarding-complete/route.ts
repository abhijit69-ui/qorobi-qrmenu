import { auth, clerkClient } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

/**
 * Marks the current user's onboarding as complete.
 *
 * IMPORTANT: We use `updateUserMetadata` (which calls Clerk's
 * `PATCH /v1/users/{id}/metadata` and **merges** keys), NOT `updateUser`
 * with `publicMetadata: {...}` (which **replaces** the entire object).
 *
 * Why it matters: the Paddle webhook server-side sets
 * `publicMetadata.subscriptionActive = true` via the merging endpoint.
 * If we used the replacing endpoint here, we would silently wipe
 * `subscriptionActive` while writing `onboardingComplete`, and the
 * middleware would then bounce the user back to /subscribe right after
 * onboarding finished. Don't change this without re-reading TASK.md.
 */
export async function POST() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { onboardingComplete: true },
    });
  } catch (err) {
    console.error('[onboarding-complete] Clerk metadata update failed:', err);
    return NextResponse.json(
      { error: 'Failed to mark onboarding complete' },
      { status: 502 },
    );
  }

  return NextResponse.json({ success: true });
}
