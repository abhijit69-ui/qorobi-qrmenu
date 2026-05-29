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
      <main className="mx-auto max-w-3xl px-6 py-24 prose prose-gray max-w-none">
        <h1>Terms of Service</h1>
        <p className="lead">Last updated: May 28, 2026</p>

        <h2>Introduction</h2>
        <p>Welcome to Qorobi.</p>
        <p>These Terms of Service (&quot;Terms&quot;) govern your access to and use of Qorobi&apos;s services, including our website, dashboard, QR menu system, and related software services.</p>
        <p>By using Qorobi, you agree to these Terms.</p>

        <h2>Operator Information</h2>
        <p>Qorobi is operated by:</p>
        <p>
          Abhijit Nath<br />
          Dekapara, Borjhar, Guwahati, Assam 781015, India<br />
          Contact: <a href="mailto:support.qorobi@gmail.com">support.qorobi@gmail.com</a>
        </p>

        <h2>Description of Service</h2>
        <p>Qorobi is a SaaS platform that helps restaurants and hospitality businesses manage:</p>
        <ul>
          <li>Multilingual QR menus</li>
          <li>Menu updates</li>
          <li>Restaurant branding</li>
          <li>Analytics</li>
          <li>Optional operational ordering workflows</li>
          <li>Kitchen display systems</li>
          <li>Related restaurant operational tools</li>
        </ul>
        <p>Qorobi does not process restaurant customer payments directly.</p>

        <h2>Account Registration</h2>
        <p>To access certain features, users may need to create an account.</p>
        <p>You agree to:</p>
        <ul>
          <li>provide accurate information</li>
          <li>maintain account security</li>
          <li>keep login credentials confidential</li>
          <li>use the service lawfully</li>
        </ul>
        <p>You are responsible for all activity under your account.</p>

        <h2>Subscription &amp; Billing</h2>
        <p>Qorobi operates on recurring subscription plans. Subscriptions may include:</p>
        <ul>
          <li>monthly billing</li>
          <li>annual billing</li>
          <li>free trial periods</li>
        </ul>
        <p>Billing is processed by Paddle, our Merchant of Record. Prices, plan limits, and features may change over time.</p>

        <h2>Cancellation</h2>
        <p>Users may cancel subscriptions at any time through the Paddle customer portal or available account management settings.</p>
        <p>Cancellation prevents future renewals but does not automatically generate refunds except as described in the Refund Policy.</p>

        <h2>Subscription Expiry</h2>
        <p>If a subscription expires, is canceled, or becomes unpaid:</p>
        <ul>
          <li>dashboard functionality may become limited or read-only</li>
          <li>certain operational features may be disabled</li>
          <li>public restaurant menus may remain accessible in limited or archive mode</li>
        </ul>
        <p>Qorobi reserves the right to suspend or terminate access for unpaid accounts.</p>

        <h2>User Content</h2>
        <p>Restaurant owners retain ownership of content uploaded to Qorobi, including menu items, images, logos, and branding materials.</p>
        <p>By uploading content, you grant Qorobi a limited license to host, process, display, and deliver such content as necessary to provide the service.</p>
        <p>Users are responsible for ensuring uploaded content does not violate applicable laws or third-party rights.</p>

        <h2>Acceptable Use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>use Qorobi for unlawful purposes</li>
          <li>attempt unauthorized access</li>
          <li>disrupt platform functionality</li>
          <li>upload malicious software</li>
          <li>abuse or exploit the service</li>
          <li>infringe intellectual property rights</li>
        </ul>
        <p>We reserve the right to suspend accounts that violate these Terms.</p>

        <h2>Availability</h2>
        <p>Qorobi is provided on an &quot;as available&quot; basis. We do not guarantee uninterrupted or error-free operation at all times. Scheduled maintenance, outages, or third-party infrastructure failures may occasionally affect availability.</p>

        <h2>Limitation of Liability</h2>
        <p>To the maximum extent permitted by law, Qorobi and its operator shall not be liable for:</p>
        <ul>
          <li>indirect damages</li>
          <li>loss of profits</li>
          <li>business interruption</li>
          <li>data loss</li>
          <li>operational disruptions</li>
        </ul>
        <p>Use of the service is at your own risk.</p>

        <h2>Third-Party Services</h2>
        <p>Qorobi relies on third-party providers including hosting, authentication, analytics, storage, and billing providers. We are not responsible for outages or failures caused by third-party services.</p>

        <h2>Modifications to Service</h2>
        <p>We may modify, suspend, or discontinue parts of the service at any time. We may also update these Terms periodically. Continued use of Qorobi constitutes acceptance of updated Terms.</p>

        <h2>Governing Law</h2>
        <p>These Terms shall be governed by the laws of India. Any disputes shall be subject to the jurisdiction of courts located in Assam, India.</p>

        <h2>Contact</h2>
        <p>Questions regarding these Terms may be sent to: <a href="mailto:support.qorobi@gmail.com">support.qorobi@gmail.com</a></p>
      </main>
      <Footer />
    </>
  );
}
