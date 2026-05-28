import Navbar from '@/components/layout/navbar';
import Footer from '@/components/layout/footer';
import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Refund Policy — ${SITE.name}`,
  description: 'Refund Policy for Qorobi. Learn about our 14-day free trial, cancellation, and refund process.',
};

export default function RefundPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-24 prose prose-invert">
        <h1>Refund Policy</h1>
        <p className="lead">Last updated: May 2026</p>

        <h2>Billing and Merchant of Record</h2>
        <p>
          All billing is handled by <strong>Paddle</strong> as Merchant of Record. Paddle processes
          payments, handles tax compliance (VAT, GST, SST), and manages invoicing. Your payment data
          is handled securely by Paddle — we never see or store your card details.
        </p>

        <h2>Free Trial</h2>
        <p>
          The Growth plan includes a <strong>14-day free trial</strong> with no credit card required.
          You won&apos;t be charged until the trial ends. You can cancel at any time during the trial
          period with no obligation.
        </p>

        <h2>Subscription Cancellation</h2>
        <p>
          You can cancel your subscription at any time from the Billing page in your dashboard.
          Your plan stays active until the end of the current billing period — there are no partial
          refunds for unused time within a billing period.
        </p>

        <h2>Refund Requests</h2>
        <p>
          If you believe you were charged in error or are unsatisfied with the Service, contact us at{' '}
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a> within 7 days of the charge. We will review
          your request and, if approved, process a refund through Paddle. Refunds typically appear in
          5–10 business days depending on your payment method and bank.
        </p>

        <h2>Non-Refundable Items</h2>
        <ul>
          <li>Partial months of service are non-refundable</li>
          <li>Setup or customization fees (if applicable) are non-refundable</li>
        </ul>

        <h2>Contact</h2>
        <p>
          For refund requests or billing questions, email{' '}
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
          We typically respond within 24 hours.
        </p>
      </main>
      <Footer />
    </>
  );
}
