import { initializePaddle, type Paddle } from '@paddle/paddle-js';

let paddleInstance: Paddle | null = null;
let initPromise: Promise<Paddle | null> | null = null;

/**
 * Get or initialize the Paddle.js singleton.
 * Safe to call multiple times — only initializes once.
 */
export async function getPaddle(): Promise<Paddle | null> {
  if (paddleInstance) return paddleInstance;
  if (initPromise) return initPromise;

  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
  if (!token) {
    console.warn('[Paddle] NEXT_PUBLIC_PADDLE_CLIENT_TOKEN not set');
    return null;
  }

  const environment =
    process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === 'production'
      ? 'production'
      : 'sandbox';

  initPromise = initializePaddle({
    token,
    environment,
  }).then((paddle) => {
    paddleInstance = paddle ?? null;
    return paddleInstance;
  });

  return initPromise;
}

/**
 * Open the Paddle.js checkout overlay for a given transaction ID.
 * Call after POST /me/billing/checkout returns the transaction_id.
 */
export async function openCheckout(transactionId: string) {
  const paddle = await getPaddle();
  if (!paddle) {
    console.error('[Paddle] Not initialized');
    return;
  }
  paddle.Checkout.open({ transactionId });
}
