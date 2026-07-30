export default function Footer() {
  return (
    <footer className="border-t-2 border-green-100 dark:border-green-900/30 bg-white dark:bg-gray-900 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {/* Barn / pasture icon */}
          <svg viewBox="0 0 18 18" fill="none" className="w-4 h-4 text-green-600" aria-hidden="true">
            <circle cx="12" cy="4.5" r="2" fill="currentColor" />
            <path d="M3 15 C3 11 6 8 9 8 C12 8 14 10 14 13 L14 15 Z" fill="currentColor" opacity="0.8" />
          </svg>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
            © {new Date().getFullYear()} <span className="text-green-700 dark:text-green-400 font-bold">FlockVestAI</span>
            <span className="text-gray-400 dark:text-gray-500"> — Empowering Young Agri-Investors</span>
          </p>
        </div>
        <p className="text-xs text-amber-600 dark:text-amber-500 font-medium tracking-wide uppercase">
          Built for the next generation of poultry &amp; livestock farmers
        </p>
      </div>
    </footer>
  )
}
