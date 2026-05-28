export const metadata = { title: 'Privacy Policy — Qorobi' };

export default function PrivacyPage() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-16 prose prose-neutral">
      <h1>Privacy Policy</h1>
      <p className="text-sm text-gray-500">Last updated: May 2026</p>

      <h2>1. Information We Collect</h2>
      <p>
        <strong>Account data:</strong> name, email address, and business information you provide
        during registration and onboarding.
      </p>
      <p>
        <strong>Menu and order data:</strong> menu items, categories, and order details you create
        through the Service.
      </p>
      <p>
        <strong>Analytics data:</strong> anonymised scan counts, page views, and visitor metrics
        collected from your public menu pages. Customer IPs are hashed and never stored in plain text.
      </p>
      <p>
        <strong>Payment data:</strong> billing is handled by Paddle. We do not store card numbers
        or payment credentials.
      </p>

      <h2>2. How We Use Your Information</h2>
      <ul>
        <li>To provide and improve the Service</li>
        <li>To send transactional emails (order confirmations, billing notifications)</li>
        <li>To detect and prevent abuse</li>
        <li>To comply with legal obligations</li>
      </ul>

      <h2>3. Data Sharing</h2>
      <p>
        We do not sell your data. We share data only with service providers necessary to operate
        the Service (Clerk for authentication, Paddle for billing, Cloudinary for image storage,
        Upstash for caching, Resend for email delivery).
      </p>

      <h2>4. Data Retention</h2>
      <p>
        Your data is retained while your account is active. On account deletion, all data is
        permanently removed within 30 days.
      </p>

      <h2>5. Your Rights</h2>
      <p>
        You may request access to, correction of, or deletion of your personal data at any time
        by contacting us at <a href="mailto:privacy@qorobi.io">privacy@qorobi.io</a>.
      </p>

      <h2>6. Cookies</h2>
      <p>
        We use essential cookies for authentication (Clerk session). We do not use advertising
        or tracking cookies.
      </p>

      <h2>7. Contact</h2>
      <p>
        Privacy questions: <a href="mailto:privacy@qorobi.io">privacy@qorobi.io</a>
      </p>
    </main>
  );
}
