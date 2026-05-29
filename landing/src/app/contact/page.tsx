import Navbar from '@/components/layout/navbar';
import Footer from '@/components/layout/footer';
import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Contact — ${SITE.name}`,
  description: 'Get in touch with Qorobi. We typically respond within 24 hours.',
};

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-24">
        <h1 className="text-3xl font-bold text-[#1F2937] mb-4">Contact</h1>
        <p className="text-[#6B7280] mb-8">
          Have a question, feedback, or need help? We&apos;d love to hear from you.
        </p>

        <div className="space-y-6">
          <div className="rounded-xl border border-[#E8DFD1] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1F2937] mb-1">Email</h2>
            <a
              href={`mailto:${SITE.email}`}
              className="text-sm text-[#D97706] hover:text-[#C68A2B] transition-colors"
            >
              {SITE.email}
            </a>
            <p className="text-xs text-[#9CA3AF] mt-1">
              We typically respond within 24 hours.
            </p>
          </div>

          <div className="rounded-xl border border-[#E8DFD1] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1F2937] mb-1">Support</h2>
            <p className="text-sm text-[#6B7280]">
              For billing and account issues, include your registered email so we can help you faster.
              Pro plan customers get priority support with faster response times.
            </p>
          </div>

          <div className="rounded-xl border border-[#E8DFD1] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1F2937] mb-1">Sales</h2>
            <p className="text-sm text-[#6B7280]">
              Interested in Qorobi for your restaurant group? We offer customized onboarding and
              dedicated support for multi-location businesses. Reach out to discuss your needs.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
