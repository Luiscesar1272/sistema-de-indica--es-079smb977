import { Outlet } from 'react-router-dom'
import logoImg from '@/assets/editedimage1780681866880-d9677.png'

export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="h-16 bg-white border-b flex items-center justify-center shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 flex items-center justify-center">
            <img src={logoImg} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <span className="font-bold text-slate-800 text-xl tracking-tight">
            Sistema de Indicações
          </span>
        </div>
      </header>
      <main className="flex-1 container max-w-4xl py-12 px-4">
        <Outlet />
      </main>
    </div>
  )
}
