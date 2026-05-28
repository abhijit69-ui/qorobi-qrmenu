import Navbar from '@/components/layout/navbar';
import Footer from '@/components/layout/footer';
import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Terms of Service — ${SITE.name}`,
  description: 'Terms of Service for Qorobi. Read about account terms, subscription billing, acceptable use, and legal agreements.',
};

export default function TermsPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-24 prose prose-invert">
        <h1>Terms of Service</h1>
        <p className="lead">Last updated: May 2026</p>

        <h2>1. Acceptance of Terms</h2>
        <p>
          By accessing or using Qorobi (&ldquo;the Service&rdquo;), you agree to be bound by these Terms of Service.
          If you do not agree, do not use the Service.
        </p>

        <h2>2. Description of Service</h2>
        <p>
          Qorobi provides a SaaS platform for digital QR menus, restaurant ordering, and analytics.
          The Service is provided &ldquo;as is&rdquo; and Qorobi is not responsible for restaurant operations,
          food quality, or customer interactions.
        </p>

        <h2>3. Account Registration and Security</h2>
        <p>
          You are responsible for maintaining the confidentiality of your account credentials and for all
          activity under your account. You must notify us immediately at{' '}
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a> of any unauthorized use.
        </p>

        <h2>4. Subscription and Billing</h2>
        <p>
          Qorobi offers subscription plans with recurring billing. Payments are processed by Paddle
          as Merchant of Record. By subscribing, you authorize Paddle to charge the applicable fees
          on your chosen billing cycle. All fees are non-refundable except as stated in our{' '}
          <a href="/refund">Refund Policy</a>.
        </p>
        <p>
          Subscriptions automatically renew until canceled. You can cancel at any time from your
          Billing dashboard. Your plan remains active until the end of the current billing period.
        </p>

        <h2>5. Free Trial</h2>
        <p>
          Growth plan trials are 14 days, no credit card required. At the end of the trial, your
          account will switch to read-only mode unless you add a payment method. Your data is never
          deleted during this period.
        </p>

        <h2>6. Acceptable Use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Use the Service for any illegal purpose or in violation of any applicable laws</li>
          <li>Upload or display content that is unlawful, harmful, or infringes on others&apos; rights</li>
          <li>Attempt to gain unauthorized access to any part of the Service</li>
          <li>Use the Service to send spam or abuse other users</li>
          <li>Interfere with or disrupt the integrity or performance of the Service</li>
        </ul>

        <h2>7. Intellectual Property</h2>
        <p>
          Qorobi owns the platform, software, and branding. You retain all rights to your menu data,
          business information, and content you upload. You grant Qorobi a license to host and display
          your content solely for the purpose of providing the Service.
        </p>

        <h2>8. Limitation of Liability</h2>
        <p>
          To the maximum extent permitted by law, Qorobi shall not be liable for any indirect,
          incidental, special, consequential, or punitive damages resulting from your use of the
          Service. Our total liability shall not exceed the amount you paid us in the 12 months
          preceding the claim.
        </p>

        <h2>9. Governing Law</h2>
        <p>
          These terms are governed by the laws of India. Any disputes shall be resolved through
          binding arbitration, with the exclusive jurisdiction of courts in India.
        </p>

        <h2>10. Changes to Terms</h2>
        <p>
          We reserve the right to modify these terms at any time. We will notify you of material
          changes via email or through the Service. Continued use after changes constitutes acceptance.
        </p>

        <h2>11. Contact</h2>
        <p>
          For questions about these terms, contact us at{' '}
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
        </p>
      </main>
      <Footer />
    </>
  );
}
