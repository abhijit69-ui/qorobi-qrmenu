import Navbar from '@/components/layout/navbar';
import Footer from '@/components/layout/footer';
import PricingSection from '@/components/sections/pricing';
import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Pricing — ${SITE.name}`,
  description: 'Simple, transparent pricing for every restaurant size. Start free, no credit card required.',
};

export default function PricingPage() {
  return (
    <>
      <Navbar />
      <main className="pt-24">
        <PricingSection />
      </main>
      <Footer />
    </>
  );
}
