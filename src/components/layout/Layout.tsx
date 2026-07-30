import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'

export default function Layout() {
  return (
    <div className="flex flex-col min-h-screen min-h-[100dvh]" style={{ backgroundColor: 'var(--earth-50)' }}>
      <div className="dark:bg-gray-950 flex flex-col min-h-screen min-h-[100dvh]">
        <Navbar />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 text-gray-800 dark:text-gray-100 px-safe">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  )
}
