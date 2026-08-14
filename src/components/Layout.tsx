import { Outlet, Link, useLocation } from 'react-router-dom'
import { Home, Users, Megaphone, Settings, LogOut, Bell, Search, Menu } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import Logo from '@/components/Logo'
import Footer from '@/components/Footer'

function AppSidebar() {
  const location = useLocation()
  const { signOut } = useAuth()

  const navItems = [
    { title: 'Dashboard', url: '/dashboard', icon: Home },
    { title: 'Clientes', url: '/customers', icon: Users },
    { title: 'Indicações', url: '/referrals', icon: Megaphone },
    { title: 'Configurações', url: '/settings', icon: Settings },
  ]

  return (
    <Sidebar variant="sidebar" collapsible="icon">
      <div className="flex h-16 items-center justify-center p-4 border-b border-sidebar-border/20">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 flex items-center justify-center bg-white rounded-md overflow-hidden p-0.5">
            <Logo className="w-full h-full" />
          </div>
          <span className="font-bold text-base text-white truncate group-data-[collapsible=icon]:hidden">
            Sistema de <span className="text-lime-400">Indicações</span>
          </span>
        </div>
      </div>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="mt-4 gap-2">
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location.pathname === item.url}
                    tooltip={item.title}
                    className="h-12"
                  >
                    <Link to={item.url}>
                      <item.icon className="h-5 w-5" />
                      <span className="text-base font-medium">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <div className="mt-auto p-4 border-t border-sidebar-border/20">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Sair"
              onClick={signOut}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive h-12"
            >
              <LogOut className="h-5 w-5" />
              <span className="text-base font-medium">Sair</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </div>
    </Sidebar>
  )
}

function Topbar() {
  const { user } = useAuth()
  const { isMobile } = useSidebar()

  return (
    <header className="h-20 flex items-center justify-between px-6 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10 sticky top-0">
      <div className="flex items-center gap-4 flex-1">
        {isMobile && <SidebarTrigger className="shrink-0" />}
        <div className="relative w-full max-w-md hidden md:flex items-center">
          <Search className="absolute left-3 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Pesquisar propriedades, tarefas, etc..."
            className="pl-10 bg-white border-none shadow-sm rounded-full h-10 w-full focus-visible:ring-primary/20"
          />
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full bg-orange-100 text-orange-600 hover:bg-orange-200"
          >
            <Bell className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex items-center gap-3 border-l pl-6">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-sm font-semibold">{user?.name || 'Administrador'}</span>
            <span className="text-xs text-muted-foreground">Admin</span>
          </div>
          <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
            <AvatarImage src={`https://img.usecurling.com/ppl/thumbnail?seed=${user?.id || '1'}`} />
            <AvatarFallback>AD</AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  )
}

export default function Layout() {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen bg-slate-50 w-full animate-fade-in">
        <AppSidebar />
        <main className="flex-1 flex flex-col min-w-0">
          <Topbar />
          <div className="flex-1 overflow-auto flex flex-col justify-between">
            <div className="flex-1">
              <Outlet />
            </div>
            <Footer />
          </div>
        </main>
      </div>
    </SidebarProvider>
  )
}
