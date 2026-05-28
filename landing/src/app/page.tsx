import Navbar from '@/components/layout/navbar';
import Footer from '@/components/layout/footer';
import HeroSection from '@/components/sections/hero';
import SocialProofSection from '@/components/sections/social-proof';
import ProblemSection from '@/components/sections/problem';
import HowItWorksSection from '@/components/sections/how-it-works';
import FeaturesSection from '@/components/sections/features';
import PricingSection from '@/components/sections/pricing';
import DemoSection from '@/components/sections/demo';
import TestimonialsSection from '@/components/sections/testimonials';
import FAQSection from '@/components/sections/faq';
import CTASection from '@/components/sections/cta';
import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';

export const metadata: Metadata = {
  title: `${SITE.name} — ${SITE.tagline}`,
  description: SITE.description,
  openGraph: {
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    url: SITE.url,
    siteName: SITE.name,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
  },
};

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <SocialProofSection />
        <ProblemSection />
        <HowItWorksSection />
        <FeaturesSection />
        <PricingSection />
        <DemoSection />
        <TestimonialsSection />
        <FAQSection />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
