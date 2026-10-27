import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Settings,
  LogOut,
  Search,
  Bell,
  ClipboardList,
  BarChart,
  Mail,
  PanelRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { RightPanel } from './RightPanel'
import Logo from '@/components/Logo'
import Footer from '@/components/Footer'
import { useSeo } from '@/hooks/use-seo'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const RIGHT_PANEL_KEY = 'admin:rightPanelVisible'

export default function AdminLayout() {
  useSeo({
    title: 'Painel Administrativo | Sistema de Indicações',
    description: 'Área restrita de gestão do Sistema de Indicações.',
    noindex: true,
  })
  const { user, isAuthenticated, signOut, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [rightPanelVisible, setRightPanelVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true
    const stored = window.localStorage.getItem(RIGHT_PANEL_KEY)
    return stored === null ? true : stored === 'true'
  })

  useEffect(() => {
    window.localStorage.setItem(RIGHT_PANEL_KEY, String(rightPanelVisible))
  }, [rightPanelVisible])

  if (loading)
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>

  if (!isAuthenticated) {
    navigate('/login', { replace: true })
    return null
  }

  const navItems = [
    { href: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/customers', icon: Users, label: 'Clientes' },
    { href: '/referrals', icon: UserPlus, label: 'Indicações' },
    { href: '/reports', icon: BarChart, label: 'Relatórios' },
    { href: '/activity-logs', icon: ClipboardList, label: 'Logs de Atividade' },
    { href: '/notifications', icon: Mail, label: 'Notificações' },
    { href: '/settings', icon: Settings, label: 'Configurações' },
  ]

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Slim Sidebar */}
      <nav className="w-24 bg-sidebar flex-shrink-0 flex flex-col items-center py-8 gap-8 border-r border-sidebar-border z-10 shadow-lg print:hidden">
        <Link
          to="/"
          className="w-16 h-16 flex items-center justify-center rounded-2xl bg-white shadow-xl overflow-hidden p-1.5 hover:scale-105 transition-transform"
          title="Sistema de Indicações"
        >
          <Logo className="w-full h-full" />
        </Link>
        <div className="flex-1 flex flex-col gap-4 mt-8 w-full px-4">
          {navItems.map((item) => {
            const isActive =
              location.pathname === item.href ||
              (item.href !== '/' && location.pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'h-14 w-full rounded-xl flex items-center justify-center transition-all duration-300 group',
                  isActive
                    ? 'bg-primary text-white shadow-md'
                    : 'text-sidebar-foreground/60 hover:bg-primary/20 hover:text-white',
                )}
                title={item.label}
              >
                <item.icon
                  className={cn(
                    'w-6 h-6 transition-transform group-hover:scale-110',
                    isActive && 'text-white',
                  )}
                />
              </Link>
            )
          })}
        </div>
        <button
          onClick={signOut}
          className="h-12 w-12 rounded-xl flex items-center justify-center text-sidebar-foreground/60 hover:bg-red-500/20 hover:text-red-500 transition-colors"
          title="Sair"
        >
          <LogOut className="w-6 h-6" />
        </button>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative print:overflow-visible">
        <header className="h-20 px-8 flex justify-between items-center bg-white/50 backdrop-blur-md border-b sticky top-0 z-10 shrink-0 print:hidden">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/60" />
            <Input
              placeholder="Pesquisar clientes, tarefas, etc..."
              className="pl-10 bg-white border-none shadow-sm rounded-full h-10 focus-visible:ring-primary/50"
            />
          </div>
          <div className="flex items-center gap-6">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={rightPanelVisible ? 'Ocultar atividades' : 'Mostrar atividades'}
              aria-pressed={rightPanelVisible}
              title={
                rightPanelVisible ? 'Ocultar painel de atividades' : 'Mostrar painel de atividades'
              }
              onClick={() => setRightPanelVisible((v) => !v)}
              className={cn(
                'hidden lg:flex text-slate-400 hover:text-primary hover:bg-primary/10',
                rightPanelVisible && 'text-primary bg-primary/10',
              )}
            >
              <PanelRight className="w-5 h-5" />
            </Button>
            <button className="relative text-slate-400 hover:text-primary transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full border-2 border-white"></span>
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 outline-none hover:opacity-80 transition-opacity">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-semibold text-slate-800">
                      {user?.name || 'Administrador'}
                    </p>
                    <p className="text-xs text-slate-500">Gestor</p>
                  </div>
                  <Avatar className="w-10 h-10 border-2 border-primary/20 shadow-md">
                    <AvatarImage
                      src={
                        user?.avatar
                          ? pb.files.getURL(user, user.avatar)
                          : `https://img.usecurling.com/ppl/thumbnail?seed=${user?.id}`
                      }
                    />
                    <AvatarFallback>{user?.name?.charAt(0) || 'A'}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="cursor-pointer">
                    Perfil
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} className="text-red-600 cursor-pointer">
                  <LogOut className="w-4 h-4 mr-2" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <div className="p-8 overflow-y-auto flex-1 h-full print:overflow-visible print:h-auto print:p-0 flex flex-col justify-between">
          <div className="flex-1">
            <Outlet />
          </div>
          <Footer />
        </div>
      </main>

      {/* Activity Panel */}
      {rightPanelVisible && (
        <div className="print:hidden">
          <RightPanel />
        </div>
      )}
    </div>
  )
}
