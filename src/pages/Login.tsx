import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import Logo from '@/components/Logo'
import Footer from '@/components/Footer'
import { useSeo } from '@/hooks/use-seo'

export default function Login() {
  useSeo({
    title: 'Login Administrativo | Sistema de Indicações',
    description: 'Acesso restrito para administradores do Sistema de Indicações.',
    noindex: true,
  })

  const [email, setEmail] = useState('cesar@rodapex.com.br')
  const [password, setPassword] = useState('Skip@Pass')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    const { error: signInError } = await signIn(email, password)
    setIsLoading(false)
    if (signInError) {
      setError('Credenciais inválidas.')
    } else {
      navigate('/', { replace: true })
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 font-sans">
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-xl border-0 animate-fade-in-up bg-white">
          <CardHeader className="text-center pb-6">
            <div className="w-28 h-28 mx-auto mb-2 flex items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-sm">
              <Logo className="w-full h-full" />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900">Acesso ao Painel</CardTitle>
            <CardDescription>Entre com suas credenciais de gestor</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12"
                />
              </div>
              {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
              <Button
                type="submit"
                className="w-full h-12 text-base shadow-md"
                disabled={isLoading}
              >
                {isLoading ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  )
}
