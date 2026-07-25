export default function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-gray-500">
        <p>© {new Date().getFullYear()} FlockVestAI — Empowering Young Agri-Investors</p>
        <p className="text-xs">
          Built for the next generation of poultry &amp; livestock farmers
        </p>
      </div>
    </footer>
  )
}
