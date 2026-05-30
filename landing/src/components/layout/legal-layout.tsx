import Navbar from '@/components/layout/navbar';
import Footer from '@/components/layout/footer';

export interface TocItem {
  id: string;
  label: string;
}

interface LegalLayoutProps {
  title: string;
  lastUpdated?: string;
  toc?: TocItem[];
  children: React.ReactNode;
}

export default function LegalLayout({
  title,
  lastUpdated,
  toc,
  children,
}: LegalLayoutProps) {
  return (
    <>
      <Navbar />
      <main className='min-h-screen pt-32 pb-20'>
        <div className='mx-auto max-w-[720px] px-6'>
          {/* Page Header */}
          <div className='mb-14'>
            <h1 className='text-4xl font-bold tracking-tight text-[#1F2937] sm:text-[2.75rem] sm:leading-[1.1]'>
              {title}
            </h1>
            {lastUpdated && (
              <p className='mt-3 text-base text-[#6B7280]'>
                Last updated: {lastUpdated}
              </p>
            )}
          </div>

          {/* Table of Contents */}
          {toc && toc.length > 0 && (
            <div className='mb-14 rounded-xl border border-[#E8DFD1] bg-[#FCFAF7] p-6 sm:p-8'>
              <p className='mb-4 text-xs font-semibold uppercase tracking-widest text-[#9CA3AF]'>
                Contents
              </p>
              <nav className='space-y-2'>
                {toc.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className='block text-sm font-medium text-[#6B7280] transition-colors duration-150 hover:text-[#D97706]'
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>
          )}

          {/* Document Content */}
          <div className='legal-content'>{children}</div>
        </div>
      </main>
      <Footer />
    </>
  );
}
