import LegalLayout, { type TocItem } from '@/components/layout/legal-layout';
import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';

const toc: TocItem[] = [
  { id: 'introduction', label: 'Introduction' },
  { id: 'business-information', label: 'Business Information' },
  { id: 'information-we-collect', label: 'Information We Collect' },
  { id: 'analytics-tracking', label: 'Analytics & Tracking' },
  { id: 'cookies-local-storage', label: 'Cookies & Local Storage' },
  { id: 'payment-processing', label: 'Payment Processing' },
  { id: 'third-party-services', label: 'Third-Party Services' },
  { id: 'uploaded-content', label: 'Uploaded Content' },
  { id: 'data-retention', label: 'Data Retention' },
  { id: 'data-security', label: 'Data Security' },
  { id: 'childrens-privacy', label: "Children's Privacy" },
  { id: 'international-users', label: 'International Users' },
  {
    id: 'changes-to-privacy-policy',
    label: 'Changes to This Privacy Policy',
  },
  { id: 'contact', label: 'Contact' },
];

export const metadata: Metadata = {
  title: `Privacy Policy — ${SITE.name}`,
  description:
    'Privacy Policy for Qorobi. Learn how we collect, use, and protect your data.',
};

export default function PrivacyPage() {
  return (
    <LegalLayout
      title='Privacy Policy'
      lastUpdated='May 28, 2026'
      toc={toc}
    >
      <h2 id='introduction'>Introduction</h2>
      <p>Welcome to Qorobi.</p>
      <p>
        Qorobi is a restaurant operations and multilingual QR menu SaaS platform
        operated by Abhijit Nath (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;).
        This Privacy Policy explains how we collect, use, store, and protect
        information when you use our website, dashboard, and services.
      </p>
      <p>
        By using Qorobi, you agree to the practices described in this Privacy
        Policy.
      </p>

      <h2 id='business-information'>Business Information</h2>
      <div className='legal-business-info'>
        <p>
          Qorobi<br />
          Operated by Abhijit Nath<br />
          Dekapara, Borjhar, Guwahati, Assam 781015, India<br />
          Support Email:{' '}
          <a href='mailto:support.qorobi@gmail.com'>
            support.qorobi@gmail.com
          </a>
        </p>
      </div>

      <h2 id='information-we-collect'>Information We Collect</h2>

      <h3>Information Provided by Restaurant Owners</h3>
      <p>
        When restaurant owners create an account or use Qorobi, we may collect:
      </p>
      <ul>
        <li>Name</li>
        <li>Email address</li>
        <li>Restaurant/business information</li>
        <li>Branch details</li>
        <li>Uploaded logos and menu images</li>
        <li>Subscription and billing information</li>
        <li>Support communications</li>
      </ul>

      <h3>Public Customer Menu Usage Data</h3>
      <p>
        When customers scan QR codes and browse menus, we may collect limited
        technical information such as:
      </p>
      <ul>
        <li>Device type</li>
        <li>Browser type</li>
        <li>Language preference</li>
        <li>Approximate region</li>
        <li>Anonymous analytics identifiers</li>
        <li>Menu interaction data</li>
      </ul>
      <p>
        We do not require customers to create accounts to browse restaurant
        menus.
      </p>

      <h2 id='analytics-tracking'>Analytics &amp; Tracking</h2>
      <p>
        Qorobi uses analytics systems to improve platform performance and
        restaurant insights. Analytics may include:
      </p>
      <ul>
        <li>QR scan counts</li>
        <li>Menu item views</li>
        <li>Language usage statistics</li>
        <li>Visitor activity trends</li>
        <li>Session-level interaction analytics</li>
      </ul>
      <p>
        We use privacy-conscious methods where reasonably possible, including
        hashed identifiers and aggregated analytics.
      </p>

      <h2 id='cookies-local-storage'>Cookies &amp; Local Storage</h2>
      <p>
        Qorobi may use cookies, local storage, and similar technologies to:
      </p>
      <ul>
        <li>Maintain user sessions</li>
        <li>Improve performance</li>
        <li>Remember preferences</li>
        <li>Provide analytics</li>
        <li>Enhance user experience</li>
      </ul>
      <p>
        By using Qorobi, you consent to the use of these technologies.
      </p>

      <h2 id='payment-processing'>Payment Processing</h2>
      <p>
        Payments and subscription billing are processed securely by Paddle, our
        Merchant of Record.
      </p>
      <p>
        Qorobi does not directly store or process full payment card information.
      </p>
      <p>
        Paddle may collect billing-related information including payment method
        details, billing address, tax information, and transaction records in
        accordance with their own policies.
      </p>

      <h2 id='third-party-services'>Third-Party Services</h2>
      <p>
        Qorobi uses trusted third-party service providers to operate the
        platform, including but not limited to:
      </p>
      <ul>
        <li>
          <strong>Clerk</strong> — authentication services
        </li>
        <li>
          <strong>Neon</strong> — database hosting
        </li>
        <li>
          <strong>Upstash</strong> — Redis infrastructure and caching
        </li>
        <li>
          <strong>Cloudinary</strong> — image hosting and uploads
        </li>
        <li>
          <strong>Paddle</strong> — subscription billing and payment processing
        </li>
        <li>
          <strong>Vercel</strong> — frontend hosting
        </li>
        <li>
          <strong>Railway and/or Render</strong> — backend hosting
          infrastructure
        </li>
      </ul>
      <p>
        These providers may process limited information necessary for providing
        their services.
      </p>

      <h2 id='uploaded-content'>Uploaded Content</h2>
      <p>
        Restaurant owners may upload restaurant logos, food images, menu images,
        and branding assets.
      </p>
      <p>
        Restaurant owners are responsible for ensuring they have the legal right
        to upload and use such content.
      </p>

      <h2 id='data-retention'>Data Retention</h2>
      <p>
        We retain information for as long as necessary to provide the service,
        maintain platform functionality, comply with legal obligations, resolve
        disputes, and enforce agreements.
      </p>
      <p>
        We may delete inactive or expired accounts and associated data after
        reasonable retention periods.
      </p>

      <h2 id='data-security'>Data Security</h2>
      <p>
        We implement reasonable technical and organizational measures to protect
        information from unauthorized access, loss, misuse, or disclosure.
      </p>
      <p>However, no internet-based service can guarantee absolute security.</p>

      <h2 id='childrens-privacy'>Children&apos;s Privacy</h2>
      <p>
        Qorobi&apos;s public restaurant menus may be accessed by users of any
        age. However, restaurant owner accounts and subscription services are
        intended for business and operational use.
      </p>

      <h2 id='international-users'>International Users</h2>
      <p>
        Qorobi may process and store data using infrastructure located in
        multiple countries through our service providers. By using Qorobi, you
        consent to such processing and transfers.
      </p>

      <h2 id='changes-to-privacy-policy'>
        Changes to This Privacy Policy
      </h2>
      <p>
        We may update this Privacy Policy from time to time. Updated versions
        will be posted on this page with a revised &quot;Last updated&quot;
        date.
      </p>
      <p>
        Continued use of Qorobi after changes constitutes acceptance of the
        updated policy.
      </p>

      <h2 id='contact'>Contact</h2>
      <p>
        For privacy-related questions or requests, contact:{' '}
        <a href='mailto:support.qorobi@gmail.com'>
          support.qorobi@gmail.com
        </a>
      </p>
    </LegalLayout>
  );
}
