import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center px-6">
      <div className="max-w-md text-center space-y-5">
        <p className="text-xs tracking-wide text-[#946B4A]">404 — Dark Power</p>
        <h1 className="font-serif text-4xl text-[#472807]">Page Not Found</h1>
        <p className="text-sm text-[#946B4A] leading-relaxed">
          The page or gift box you are looking for may have moved or is currently unavailable.
        </p>
        <div className="flex justify-center gap-4 pt-2">
          <Link
            href="/"
            className="px-6 py-3 bg-[#472807] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#946B4A]"
          >
            Return Home
          </Link>
          <Link
            href="/products"
            className="px-6 py-3 border border-[#472807] text-[#472807] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#FFDEC1]"
          >
            Browse Products
          </Link>
        </div>
      </div>
    </div>
  );
}
