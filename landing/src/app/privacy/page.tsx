import Navbar from '@/components/layout/navbar';
import Footer from '@/components/layout/footer';
import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Privacy Policy — ${SITE.name}`,
  description: 'Privacy Policy for Qorobi. Learn how we collect, use, and protect your data.',
};

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-24 prose prose-invert">
        <h1>Privacy Policy</h1>
        <p className="lead">Last updated: May 2026</p>

        <h2>1. Information We Collect</h2>
        <p>We collect the following data:</p>
        <ul>
          <li><strong>Account data:</strong> email address, name, and authentication identifiers (via Clerk)</li>
          <li><strong>Business data:</strong> restaurant name, address, phone, menu content, and branding</li>
          <li><strong>Analytics data:</strong> anonymized scan events (hashed IP, visitor ID, language, referrer), item views, and page visits</li>
          <li><strong>Billing data:</strong> subscription plan, payment history (processed by Paddle — we never see or store card details)</li>
        </ul>

        <h2>2. How We Use Your Data</h2>
        <ul>
          <li>To deliver and improve the Service (menus, ordering, analytics)</li>
          <li>To process billing and manage subscriptions</li>
          <li>To send transactional emails (order confirmations, trial expiry reminders)</li>
          <li>To analyze usage patterns and improve product features</li>
          <li>To detect and prevent abuse or unauthorized access</li>
        </ul>

        <h2>3. Third-Party Processors</h2>
        <p>We use the following third-party services to operate the platform:</p>
        <ul>
          <li><strong>Clerk</strong> — authentication and user management</li>
          <li><strong>Paddle</strong> — billing, payment processing, tax compliance (Merchant of Record)</li>
          <li><strong>Cloudinary</strong> — image hosting and optimization</li>
          <li><strong>Sentry</strong> — error tracking and performance monitoring</li>
          <li><strong>Upstash (Redis)</strong> — caching and real-time event queuing</li>
          <li><strong>Neon (PostgreSQL)</strong> — database hosting</li>
        </ul>
        <p>Each processor has been vetted for compliance with applicable data protection laws.</p>

        <h2>4. Data Retention</h2>
        <p>
          Account data is retained for the duration of your subscription and deleted within 30 days
          of account deletion. Analytics data is retained in aggregated form for up to 2 years for
          product improvement purposes. You can request deletion at any time.
        </p>

        <h2>5. Your Rights</h2>
        <p>You have the right to:</p>
        <ul>
          <li>Access the personal data we hold about you</li>
          <li>Correct any inaccurate data</li>
          <li>Request deletion of your data</li>
          <li>Withdraw consent where processing is based on consent</li>
          <li>Data portability</li>
        </ul>
        <p>
          To exercise these rights, email us at <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
          We will respond within 30 days.
        </p>

        <h2>6. GDPR and PDPA Compliance</h2>
        <p>
          Qorobi complies with the EU General Data Protection Regulation (GDPR) for users in the
          European Economic Area and the Personal Data Protection Act (PDPA) for users in Thailand,
          Singapore, Indonesia, Malaysia, Vietnam, and the UAE.
        </p>

        <h2>7. Data Selling</h2>
        <p>
          We do not sell your personal data to third parties. Period.
        </p>

        <h2>8. Security</h2>
        <p>
          We implement industry-standard security measures including encryption in transit (TLS 1.3),
          encryption at rest, and regular security audits. However, no online service is 100% secure,
          and we cannot guarantee absolute security.
        </p>

        <h2>9. Contact</h2>
        <p>
          For privacy-related inquiries, contact us at{' '}
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
        </p>
      </main>
      <Footer />
    </>
  );
}
