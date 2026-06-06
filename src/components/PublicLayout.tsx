import { Outlet } from 'react-router-dom'
import logoImg from '@/assets/editedimage1780762493698-824ae.png'

export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="h-20 bg-white border-b flex items-center justify-center shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 flex items-center justify-center p-1 bg-slate-50 rounded-lg">
            <img src={logoImg} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <span className="font-bold text-slate-800 text-2xl tracking-tight">
            Indique e Ganhe Rodapex
          </span>
        </div>
      </header>
      <main className="flex-1 container max-w-4xl py-12 px-4">
        <Outlet />
      </main>
    </div>
  )
}
