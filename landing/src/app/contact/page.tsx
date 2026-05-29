import Navbar from '@/components/layout/navbar';
import Footer from '@/components/layout/footer';
import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Contact — ${SITE.name}`,
  description: 'Get in touch with Qorobi support. Email, WhatsApp, and Telegram available.',
};

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-24">
        <h1 className="text-3xl font-bold text-[#1F2937] mb-4">Contact &amp; Support</h1>
        <p className="text-[#6B7280] mb-8">
          We&apos;re here to help. Reach us through any of the channels below.
        </p>

        <div className="space-y-4">
          <div className="rounded-xl border border-[#E8DFD1] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1F2937] mb-1">Email</h2>
            <a
              href="mailto:support.qorobi@gmail.com"
              className="text-sm text-[#D97706] hover:text-[#C68A2B] transition-colors"
            >
              support.qorobi@gmail.com
            </a>
            <p className="text-xs text-[#9CA3AF] mt-1">
              We typically respond within 24 hours.
            </p>
          </div>

          <div className="rounded-xl border border-[#E8DFD1] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1F2937] mb-2">WhatsApp — 24/7 Support</h2>
            <div className="space-y-2">
              <a
                href="https://wa.me/919395411663"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm text-[#D97706] hover:text-[#C68A2B] transition-colors"
              >
                +91 93954 11663
              </a>
              <a
                href="https://wa.me/919365761325"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm text-[#D97706] hover:text-[#C68A2B] transition-colors"
              >
                +91 93657 61325
              </a>
            </div>
            <p className="text-xs text-[#9CA3AF] mt-2">Available 24/7 for urgent issues.</p>
          </div>

          <div className="rounded-xl border border-[#E8DFD1] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1F2937] mb-1">Telegram</h2>
            <a
              href="https://t.me/helpqorobi"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-[#D97706] hover:text-[#C68A2B] transition-colors"
            >
              t.me/helpqorobi
            </a>
            <p className="text-xs text-[#9CA3AF] mt-1">
              Join our support channel for quick help.
            </p>
          </div>

          <div className="rounded-xl border border-[#E8DFD1] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1F2937] mb-1">Billing &amp; Refunds</h2>
            <p className="text-sm text-[#6B7280]">
              For billing questions or refund requests, email{' '}
              <a href="mailto:support.qorobi@gmail.com" className="text-[#D97706] hover:text-[#C68A2B]">
                support.qorobi@gmail.com
              </a>{' '}
              with your registered email address. See our{' '}
              <a href="/refund" className="text-[#D97706] hover:text-[#C68A2B]">Refund Policy</a>{' '}
              for details.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
