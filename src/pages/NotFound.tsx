/* 404 Page - Displays when a user attempts to access a non-existent route - translate to the language of the user */
import { useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { logInvalidRoute } from '@/services/activity_logs'
import { Button } from '@/components/ui/button'
import { useSeo } from '@/hooks/use-seo'

const NotFound = () => {
  useSeo({
    title: 'Página Não Encontrada | Sistema de Indicações',
    description: 'A página solicitada não foi encontrada.',
    noindex: true,
  })

  const location = useLocation()

  useEffect(() => {
    logInvalidRoute(location.pathname, document.referrer)
    console.error('404 Error: User attempted to access non-existent route:', location.pathname)
  }, [location.pathname])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="text-center space-y-4">
        <h1 className="text-6xl font-bold text-slate-800">404</h1>
        <p className="text-xl text-slate-600">Página não encontrada</p>
        <div className="pt-4">
          <Button asChild>
            <a href="/">Voltar para o Início</a>
          </Button>
        </div>
      </div>
    </div>
  )
}

export default NotFound
