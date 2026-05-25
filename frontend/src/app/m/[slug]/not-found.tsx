export default function MenuNotFound() {
  return (
    <div className='min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 text-center'>
      <p className='text-6xl mb-6'>🍽️</p>
      <h1 className='text-xl font-bold text-gray-900 mb-2'>Menu not found</h1>
      <p className='text-gray-500 text-sm max-w-xs'>
        This menu link is no longer active or doesn&apos;t exist. Please ask the
        restaurant for an updated QR code.
      </p>
    </div>
  );
}
