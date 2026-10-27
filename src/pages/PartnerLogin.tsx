import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import Logo from '@/components/Logo'
import Footer from '@/components/Footer'
import pb from '@/lib/pocketbase/client'
import { useSeo, SITE_URL } from '@/hooks/use-seo'

export default function PartnerLogin() {
  useSeo({
    title: 'Acesso do Parceiro | Sistema de Indicações',
    description:
      'Acesse o Portal do Parceiro do Sistema de Indicações para acompanhar suas comissões, indicações, materiais de divulgação e histórico.',
    canonicalUrl: `${SITE_URL}/partner/login`,
    noindex: false,
    ogType: 'website',
  })
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isRecovering, setIsRecovering] = useState(false)
  const navigate = useNavigate()
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isRecovering) return
    setError('')
    setIsLoading(true)
    try {
      const res = await pb.send('/backend/v1/partner/login', {
        method: 'POST',
        body: JSON.stringify({ email, code }),
      })
      if (res && res.customer) {
        localStorage.setItem('partnerAuth', JSON.stringify(res.customer))
        navigate('/partner/dashboard', { replace: true })
      }
    } catch (err) {
      setError('Credenciais inválidas ou cadastro ainda não aprovado.')
    } finally {
      setIsLoading(false)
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
            <CardTitle className="text-2xl font-bold text-slate-900">Portal do Parceiro</CardTitle>
            <CardDescription>Acesse suas comissões e acompanhe seus indicados</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12"
                  placeholder="Seu e-mail cadastrado"
                />
              </div>
              {!isRecovering && (
                <div className="space-y-2 animate-fade-in">
                  <Label htmlFor="code">Código de Acesso</Label>
                  <Input
                    id="code"
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="h-12"
                    placeholder="Seu código exclusivo (ex: PARCEIRO123)"
                  />
                </div>
              )}
              {error && <p className="text-sm text-red-500 font-medium">{error}</p>}

              {!isRecovering ? (
                <>
                  <Button
                    type="submit"
                    className="w-full h-12 text-base shadow-md"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Entrando...' : 'Entrar'}
                  </Button>
                  <div className="text-center mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setIsRecovering(true)
                        setError('')
                      }}
                      className="text-sm text-primary hover:underline"
                    >
                      Esqueci meu código de parceiro
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4 animate-fade-in">
                  <Button
                    type="button"
                    onClick={async () => {
                      if (!email) {
                        setError('Preencha seu e-mail para recuperar.')
                        return
                      }
                      setIsLoading(true)
                      try {
                        await pb.send('/backend/v1/partner/recover', {
                          method: 'POST',
                          body: JSON.stringify({ email }),
                        })
                        toast({
                          title: 'Recuperação solicitada',
                          description:
                            'Se o e-mail estiver cadastrado, você receberá seu código em instantes.',
                        })
                        setIsRecovering(false)
                      } catch (err) {
                        toast({
                          title: 'Erro',
                          description: 'Não foi possível solicitar a recuperação.',
                          variant: 'destructive',
                        })
                      } finally {
                        setIsLoading(false)
                      }
                    }}
                    className="w-full h-12 text-base shadow-md"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Enviando...' : 'Recuperar Código'}
                  </Button>
                  <div className="text-center mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setIsRecovering(false)
                        setError('')
                      }}
                      className="text-sm text-slate-500 hover:underline"
                    >
                      Voltar para o login
                    </button>
                  </div>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  )
}
