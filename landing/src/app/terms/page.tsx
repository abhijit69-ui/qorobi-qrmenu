import LegalLayout, { type TocItem } from '@/components/layout/legal-layout';
import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';

const toc: TocItem[] = [
  { id: 'introduction', label: 'Introduction' },
  { id: 'operator-information', label: 'Operator Information' },
  { id: 'description-of-service', label: 'Description of Service' },
  { id: 'account-registration', label: 'Account Registration' },
  { id: 'subscription-billing', label: 'Subscription & Billing' },
  { id: 'cancellation', label: 'Cancellation' },
  { id: 'subscription-expiry', label: 'Subscription Expiry' },
  { id: 'user-content', label: 'User Content' },
  { id: 'acceptable-use', label: 'Acceptable Use' },
  { id: 'availability', label: 'Availability' },
  { id: 'limitation-of-liability', label: 'Limitation of Liability' },
  { id: 'third-party-services', label: 'Third-Party Services' },
  { id: 'modifications-to-service', label: 'Modifications to Service' },
  { id: 'governing-law', label: 'Governing Law' },
  { id: 'contact', label: 'Contact' },
];

export const metadata: Metadata = {
  title: `Terms of Service — ${SITE.name}`,
  description:
    'Terms of Service for Qorobi. Read about account terms, subscription billing, acceptable use, and legal agreements.',
};

export default function TermsPage() {
  return (
    <LegalLayout
      title='Terms of Service'
      lastUpdated='May 28, 2026'
      toc={toc}
    >
      <h2 id='introduction'>Introduction</h2>
      <p>Welcome to Qorobi.</p>
      <p>
        These Terms of Service (&quot;Terms&quot;) govern your access to and use
        of Qorobi&apos;s services, including our website, dashboard, QR menu
        system, and related software services.
      </p>
      <p>By using Qorobi, you agree to these Terms.</p>

      <h2 id='operator-information'>Operator Information</h2>
      <div className='legal-business-info'>
        <p>Qorobi is operated by:</p>
        <p>
          Abhijit Nath<br />
          Dekapara, Borjhar, Guwahati, Assam 781015, India<br />
          Contact:{' '}
          <a href='mailto:support.qorobi@gmail.com'>
            support.qorobi@gmail.com
          </a>
        </p>
      </div>

      <h2 id='description-of-service'>Description of Service</h2>
      <p>
        Qorobi is a SaaS platform that helps restaurants and hospitality
        businesses manage:
      </p>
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

      <h2 id='account-registration'>Account Registration</h2>
      <p>To access certain features, users may need to create an account.</p>
      <p>You agree to:</p>
      <ul>
        <li>provide accurate information</li>
        <li>maintain account security</li>
        <li>keep login credentials confidential</li>
        <li>use the service lawfully</li>
      </ul>
      <p>You are responsible for all activity under your account.</p>

      <h2 id='subscription-billing'>Subscription &amp; Billing</h2>
      <p>
        Qorobi operates on recurring subscription plans. Subscriptions may
        include:
      </p>
      <ul>
        <li>monthly billing</li>
        <li>annual billing</li>
        <li>free trial periods</li>
      </ul>
      <p>
        Billing is processed by Paddle, our Merchant of Record. Prices, plan
        limits, and features may change over time.
      </p>

      <h2 id='cancellation'>Cancellation</h2>
      <p>
        Users may cancel subscriptions at any time through the Paddle customer
        portal or available account management settings.
      </p>
      <p>
        Cancellation prevents future renewals but does not automatically
        generate refunds except as described in the Refund Policy.
      </p>

      <h2 id='subscription-expiry'>Subscription Expiry</h2>
      <p>
        If a subscription expires, is canceled, or becomes unpaid:
      </p>
      <ul>
        <li>
          dashboard functionality may become limited or read-only
        </li>
        <li>certain operational features may be disabled</li>
        <li>
          public restaurant menus may remain accessible in limited or archive
          mode
        </li>
      </ul>
      <p>
        Qorobi reserves the right to suspend or terminate access for unpaid
        accounts.
      </p>

      <h2 id='user-content'>User Content</h2>
      <p>
        Restaurant owners retain ownership of content uploaded to Qorobi,
        including menu items, images, logos, and branding materials.
      </p>
      <p>
        By uploading content, you grant Qorobi a limited license to host,
        process, display, and deliver such content as necessary to provide the
        service.
      </p>
      <p>
        Users are responsible for ensuring uploaded content does not violate
        applicable laws or third-party rights.
      </p>

      <h2 id='acceptable-use'>Acceptable Use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>use Qorobi for unlawful purposes</li>
        <li>attempt unauthorized access</li>
        <li>disrupt platform functionality</li>
        <li>upload malicious software</li>
        <li>abuse or exploit the service</li>
        <li>infringe intellectual property rights</li>
      </ul>
      <p>
        We reserve the right to suspend accounts that violate these Terms.
      </p>

      <h2 id='availability'>Availability</h2>
      <p>
        Qorobi is provided on an &quot;as available&quot; basis. We do not
        guarantee uninterrupted or error-free operation at all times. Scheduled
        maintenance, outages, or third-party infrastructure failures may
        occasionally affect availability.
      </p>

      <h2 id='limitation-of-liability'>Limitation of Liability</h2>
      <p>
        To the maximum extent permitted by law, Qorobi and its operator shall
        not be liable for:
      </p>
      <ul>
        <li>indirect damages</li>
        <li>loss of profits</li>
        <li>business interruption</li>
        <li>data loss</li>
        <li>operational disruptions</li>
      </ul>
      <p>Use of the service is at your own risk.</p>

      <h2 id='third-party-services'>Third-Party Services</h2>
      <p>
        Qorobi relies on third-party providers including hosting,
        authentication, analytics, storage, and billing providers. We are not
        responsible for outages or failures caused by third-party services.
      </p>

      <h2 id='modifications-to-service'>Modifications to Service</h2>
      <p>
        We may modify, suspend, or discontinue parts of the service at any time.
        We may also update these Terms periodically. Continued use of Qorobi
        constitutes acceptance of updated Terms.
      </p>

      <h2 id='governing-law'>Governing Law</h2>
      <p>
        These Terms shall be governed by the laws of India. Any disputes shall
        be subject to the jurisdiction of courts located in Assam, India.
      </p>

      <h2 id='contact'>Contact</h2>
      <p>
        Questions regarding these Terms may be sent to:{' '}
        <a href='mailto:support.qorobi@gmail.com'>
          support.qorobi@gmail.com
        </a>
      </p>
    </LegalLayout>
  );
}
