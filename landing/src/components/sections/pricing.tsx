'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PLANS, SITE } from '@/lib/constants';
import { fadeInUp, staggerContainer } from '@/lib/animation';

const comparisonRows = [
  { label: 'Branches', starter: '1', growth: '3', pro: '10' },
  { label: 'Menu items', starter: '75', growth: 'Unlimited', pro: 'Unlimited' },
  { label: 'Languages', starter: '3', growth: '6', pro: '6' },
  { label: 'Ordering system', starter: '—', growth: '✓', pro: '✓' },
  { label: 'Kitchen display', starter: '—', growth: '✓', pro: '✓' },
  { label: 'Advanced analytics', starter: '—', growth: '✓', pro: '✓' },
  { label: 'White-label', starter: '—', growth: '—', pro: '✓' },
  { label: 'Custom domain', starter: '—', growth: '—', pro: '✓' },
  { label: 'Priority support', starter: '—', growth: '—', pro: '✓' },
];

export default function PricingSection() {
  const [annual, setAnnual] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);

  return (
    <section id="pricing" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          className="text-center mb-10"
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            Simple pricing, no surprises
          </h2>
          <p className="mt-4 text-zinc-400">
            Start free. Upgrade when you grow.
          </p>
        </motion.div>

        {/* Toggle */}
        <motion.div
          className="flex items-center justify-center gap-4 mb-12"
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <span className={`text-sm ${!annual ? 'text-white' : 'text-zinc-500'}`}>Monthly</span>
          <button
            onClick={() => setAnnual(!annual)}
            className={`relative h-7 w-12 rounded-full transition-colors ${
              annual ? 'bg-purple-600' : 'bg-zinc-700'
            }`}
            aria-label="Toggle annual pricing"
          >
            <motion.span
              className="absolute top-1 left-1 h-5 w-5 rounded-full bg-white"
              animate={{ x: annual ? 20 : 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            />
          </button>
          <span className={`text-sm ${annual ? 'text-white' : 'text-zinc-500'}`}>
            Annual
            <span className="ml-1.5 rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] font-medium text-purple-300">
              Save 2 months
            </span>
          </span>
        </motion.div>

        {/* Plan Cards */}
        <motion.div
          className="grid gap-6 lg:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
        >
          {PLANS.map((plan) => {
            const price = annual ? plan.annualPrice : plan.monthlyPrice;
            const period = annual ? '/year' : '/month';

            return (
              <motion.div
                key={plan.key}
                variants={fadeInUp}
                className={`relative rounded-2xl border p-8 transition-all duration-300 hover:shadow-lg ${
                  plan.highlighted
                    ? 'border-violet-500/50 bg-violet-950/10 shadow-lg shadow-purple-600/10'
                    : 'border-white/5 bg-[#111]'
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-purple-600 px-3 py-1 text-[10px] font-semibold text-white">
                    Most Popular
                  </div>
                )}
                {plan.badge && plan.highlighted && (
                  <div className="absolute -top-3 right-4 rounded-full bg-green-500/20 px-2.5 py-0.5 text-[10px] font-medium text-green-400">
                    {plan.badge}
                  </div>
                )}

                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
                  <p className="text-sm text-zinc-400 mt-1">{plan.description}</p>
                </div>

                <div className="mb-6">
                  <span className="text-4xl font-bold text-white">
                    ${price}
                  </span>
                  <span className="text-sm text-zinc-500 ml-1.5">{period}</span>
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-purple-400" />
                      <span className="text-sm text-zinc-300">{feature}</span>
                    </li>
                  ))}
                </ul>

                <a
                  href={`${SITE.appUrl}/sign-up?plan=${plan.key}&cycle=${annual ? 'annual' : 'monthly'}`}
                >
                  <Button
                    variant={plan.highlighted ? 'default' : 'outline'}
                    className={`w-full h-11 rounded-xl text-sm font-medium ${
                      plan.highlighted
                        ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/25 hover:bg-purple-500'
                        : 'border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                    }`}
                  >
                    {plan.cta}
                  </Button>
                </a>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Comparison table */}
        <motion.div
          className="mt-12"
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <button
            onClick={() => setComparisonOpen(!comparisonOpen)}
            className="mx-auto flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors"
          >
            <span>Compare plans in detail</span>
            <motion.span
              animate={{ rotate: comparisonOpen ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              ↓
            </motion.span>
          </button>

          <AnimatePresence>
            {comparisonOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="overflow-hidden mt-6"
              >
                <div className="rounded-xl border border-white/5 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/5 bg-zinc-900/50">
                        <th className="text-left px-4 py-3 text-zinc-400 font-medium">Feature</th>
                        <th className="text-center px-4 py-3 text-zinc-300 font-medium">Starter</th>
                        <th className="text-center px-4 py-3 text-purple-300 font-medium">Growth</th>
                        <th className="text-center px-4 py-3 text-zinc-300 font-medium">Pro</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonRows.map((row) => (
                        <tr key={row.label} className="border-b border-white/5 last:border-0">
                          <td className="px-4 py-3 text-zinc-300">{row.label}</td>
                          <td className="px-4 py-3 text-center text-zinc-500">{row.starter}</td>
                          <td className="px-4 py-3 text-center text-zinc-300">{row.growth}</td>
                          <td className="px-4 py-3 text-center text-zinc-300">{row.pro}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
