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
    <LegalLayout title='Refund Policy' lastUpdated='May 28, 2026'>
      <h2 id='overview'>Overview</h2>
      <p>
        Qorobi offers subscription-based SaaS services for restaurants and
        hospitality businesses.
      </p>
      <p>
        Payments are processed securely by Paddle, our Merchant of Record.
      </p>

      <h2 id='refund-eligibility'>Refund Eligibility</h2>
      <p>
        First-time subscription purchases are eligible for a refund if requested
        within <strong>7 days</strong> of the initial payment date.
      </p>
      <p>
        Refund requests submitted after the 7-day period may not be eligible for
        refunds.
      </p>

      <h2 id='free-trial'>Free Trial</h2>
      <p>
        The Growth plan includes a <strong>14-day free trial</strong>. A valid payment method is required to start the trial, but you will not be charged until the trial period ends.
      </p>
      <p>
        You will only be charged when the trial ends and you choose to continue.
        You are responsible for canceling before the trial ends if you do not
        wish to continue with a paid subscription.
      </p>

      <h2 id='renewals'>Renewals</h2>
      <p>
        Subscription renewals, recurring charges, upgrades, and partial billing
        periods are generally non-refundable.
      </p>

      <h2 id='cancellation'>Cancellation</h2>
      <p>
        Users may cancel subscriptions at any time through the Paddle customer
        portal or available billing settings.
      </p>
      <p>
        Cancellation prevents future renewals but does not automatically trigger
        refunds.
      </p>

      <h2 id='abuse-fraud-prevention'>Abuse &amp; Fraud Prevention</h2>
      <p>Qorobi reserves the right to deny refund requests in cases involving:</p>
      <ul>
        <li>abuse of the platform</li>
        <li>repeated refund requests</li>
        <li>fraudulent activity</li>
        <li>policy violations</li>
      </ul>

      <h2 id='processing-time'>Processing Time</h2>
      <p>
        Approved refunds may take several business days to appear depending on
        the payment provider or financial institution.
      </p>

      <h2 id='contact'>Contact</h2>
      <p>
        To request a refund, contact:{' '}
        <a href='mailto:support.qorobi@gmail.com'>
          support.qorobi@gmail.com
        </a>
      </p>
    </LegalLayout>
  );
}
