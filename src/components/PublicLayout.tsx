import { Outlet } from 'react-router-dom'
import Logo from '@/components/Logo'
import Footer from '@/components/Footer'

export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="h-20 bg-white border-b flex items-center justify-center shadow-sm px-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 flex items-center justify-center p-1 bg-slate-50 rounded-xl shadow-inner">
            <Logo className="w-full h-full" />
          </div>
          <span className="font-bold text-slate-900 text-2xl tracking-tight">
            Sistema de <span className="text-lime-600">Indicações</span>
          </span>
        </div>
      </header>
      <main className="flex-1 container max-w-4xl py-12 px-4 flex flex-col justify-between">
        <div className="flex-1">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  )
}
