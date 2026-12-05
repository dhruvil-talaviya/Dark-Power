import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center px-6">
      <div className="max-w-md text-center space-y-5">
        <p className="text-xs uppercase tracking-[0.28em] text-[#946B4A]">404 — Dark Power</p>
        <h1 className="font-serif text-4xl text-[#472807]">Flavor Not Found</h1>
        <p className="text-sm text-[#946B4A] leading-relaxed">
          The page or seasonal tasting box you are looking for may have moved or sold out for the
          season.
        </p>
        <div className="flex justify-center gap-4 pt-2">
          <Link
            href="/"
            className="px-6 py-3 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-[0.18em] hover:bg-[#946B4A]"
          >
            Return Home
          </Link>
          <Link
            href="/products"
            className="px-6 py-3 border border-[#472807] text-[#472807] text-xs uppercase tracking-[0.18em] hover:bg-[#FFDEC1]"
          >
            Browse Boutique
          </Link>
        </div>
      </div>
    </div>
  );
}
