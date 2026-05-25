export default function MenuLoading() {
  return (
    <div className='min-h-screen bg-gray-50 animate-pulse'>
      {/* Header skeleton */}
      <div className='h-28 bg-gray-300' />
      <div className='h-12 bg-white border-b' />

      {/* Content skeleton */}
      <div className='max-w-lg mx-auto px-4 py-6 space-y-8'>
        {[1, 2].map((cat) => (
          <div key={cat} className='space-y-3'>
            <div className='h-5 w-32 bg-gray-200 rounded-full' />
            {[1, 2, 3].map((item) => (
              <div key={item} className='flex gap-3 p-4 rounded-2xl bg-white'>
                <div className='w-20 h-20 rounded-xl bg-gray-200 shrink-0' />
                <div className='flex-1 space-y-2'>
                  <div className='h-4 bg-gray-200 rounded w-3/4' />
                  <div className='h-3 bg-gray-100 rounded w-full' />
                  <div className='h-3 bg-gray-100 rounded w-2/3' />
                  <div className='h-4 bg-gray-200 rounded w-20 mt-2' />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
