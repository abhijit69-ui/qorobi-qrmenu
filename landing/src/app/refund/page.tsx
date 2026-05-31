import LegalLayout from '@/components/layout/legal-layout';
import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Refund Policy — ${SITE.name}`,
  description:
    'Refund Policy for Qorobi. Learn about our 14-day free trial, cancellation, and refund process.',
};

export default function RefundPage() {
  return (
    <LegalLayout title='Refund Policy' lastUpdated='May 31, 2026'>
      <h2 id='overview'>Overview</h2>
      <p>
        Qorobi offers subscription-based SaaS services for restaurants and
        hospitality businesses.
      </p>
      <p>Payments are processed securely by Paddle, our Merchant of Record.</p>

      <h2 id='refunds'>Refunds</h2>
      <p>
        Customers may request a refund within <strong>14 days</strong> of the
        initial payment date.
      </p>
      <p>
        Refund requests can be submitted using the contact information provided
        below.
      </p>

      <h2 id='free-trial'>Free Trial</h2>
      <p>
        The Growth plan includes a <strong>14-day free trial</strong>. A valid
        payment method may be required to start the trial. You will not be
        charged until the trial period ends.
      </p>
      <p>
        You may cancel your subscription before the trial ends to avoid being
        charged.
      </p>

      <h2 id='cancellation'>Cancellation</h2>
      <p>
        Users may cancel subscriptions at any time through the Paddle customer
        portal or available billing settings.
      </p>
      <p>Cancellation will stop future subscription renewals.</p>

      <h2 id='processing-time'>Processing Time</h2>
      <p>
        Approved refunds may take several business days to appear depending on
        the payment provider or financial institution.
      </p>

      <h2 id='contact'>Contact</h2>
      <p>
        To request a refund, contact:{' '}
        <a href='mailto:support.qorobi@gmail.com'>support.qorobi@gmail.com</a>
      </p>
    </LegalLayout>
  );
}
