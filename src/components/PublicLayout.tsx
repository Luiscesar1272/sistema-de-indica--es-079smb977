import { Outlet } from 'react-router-dom'

export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="h-16 bg-white border-b flex items-center justify-center shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-md">
            I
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
