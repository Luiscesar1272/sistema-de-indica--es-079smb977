import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getCustomerByCode } from '@/services/customers'
import { createReferral } from '@/services/referrals'
import { logInvalidRoute } from '@/services/activity_logs'
import pb from '@/lib/pocketbase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { PartyPopper, MessageCircle, User } from 'lucide-react'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { useToast } from '@/hooks/use-toast'
import { useSeo, SITE_URL } from '@/hooks/use-seo'

export default function ReferralLanding() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const [referrer, setReferrer] = useState<any>(null)
  const [error, setError] = useState(false)
  const [success, setSuccess] = useState(false)
  const [formData, setFormData] = useState({ name: '', email: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  // Dynamic canonical URL preserving the exact access route (/ref/:code or /i/:code)
  const currentPath =
    typeof window !== 'undefined' ? window.location.pathname : `/ref/${code || ''}`
  const canonicalUrl = `${SITE_URL}${currentPath}`

  const pageTitle = referrer
    ? referrer.indicated_company
      ? `${referrer.name} indica ${referrer.indicated_company} | Sistema de Indicações`
      : `Indicação de ${referrer.name} | Sistema de Indicações`
    : 'Página de Indicação | Sistema de Indicações'

  const pageDescription = referrer
    ? `${referrer.name} indicou você! Cadastre-se agora pelo link exclusivo e garanta benefícios e atendimento especial.${referrer.indicated_company ? ` Recomendação de ${referrer.indicated_company}.` : ''}`
    : 'Receba benefícios exclusivos cadastrando-se através de uma indicação no Sistema de Indicações.'

  const photoFullUrl = referrer?.photo_url
    ? referrer.photo_url.startsWith('http')
      ? referrer.photo_url
      : import.meta.env.VITE_POCKETBASE_URL.replace(/\/$/, '') + referrer.photo_url
    : undefined

  useSeo({
    title: pageTitle,
    description: pageDescription,
    canonicalUrl: code ? canonicalUrl : undefined,
    noindex: false,
    ogType: 'profile',
    ogImage: photoFullUrl,
  })

  useEffect(() => {
    if (!code) return
    getCustomerByCode(code)
      .then((c) => {
        setReferrer(c)

        const tracked = sessionStorage.getItem(`tracked_${code}`)
        if (!tracked) {
          pb.send(`/backend/v1/track-click/${code}`, { method: 'POST' }).catch(() => {})
          sessionStorage.setItem(`tracked_${code}`, 'true')
        }
      })
      .catch(() => {
        setError(true)
        logInvalidRoute(window.location.pathname, document.referrer)
        navigate('/seja-um-parceiro', { replace: true })
      })
  }, [code, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!referrer) return
    setLoading(true)
    try {
      await createReferral({
        referrer_id: referrer.id,
        referred_name: formData.name,
        referred_email: formData.email,
        referred_phone: formData.phone,
        status: 'pending',
      })
      setSuccess(true)
    } catch (err) {
      const errors = extractFieldErrors(err)
      if (errors.referred_email) {
        toast({ title: errors.referred_email, variant: 'destructive' })
      } else {
        toast({ title: 'Ocorreu um erro ao enviar. Tente novamente.', variant: 'destructive' })
      }
    }
    setLoading(false)
  }

  if (error) return null

  if (!referrer) return <div className="text-center py-20 text-slate-500">Carregando...</div>

  // The hook returns a relative file URL (/api/files/...); make it absolute so
  // it resolves against the PocketBase backend (different origin than the app).
  const photoUrl = referrer.photo_url
    ? referrer.photo_url.startsWith('http')
      ? referrer.photo_url
      : import.meta.env.VITE_POCKETBASE_URL.replace(/\/$/, '') + referrer.photo_url
    : ''

  // Build a wa.me link from the partner's phone (Brazilian format assumed).
  const whatsappLink = (() => {
    const raw = (referrer.phone || '').replace(/\D/g, '')
    if (!raw) return ''
    // If no country code, assume Brazil (55).
    const normalized = raw.length <= 11 ? '55' + raw : raw
    const msg = encodeURIComponent(`Olá ${referrer.name}! Vim através da sua página de indicação.`)
    return `https://wa.me/${normalized}?text=${msg}`
  })()

  if (success) {
    return (
      <div className="max-w-md mx-auto text-center space-y-6 animate-slide-up mt-10 p-4">
        <div className="w-24 h-24 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-8 shadow-sm">
          <PartyPopper className="w-12 h-12" />
        </div>
        <h1 className="text-3xl font-bold text-slate-800">Inscrição Confirmada!</h1>
        <p className="text-slate-600 text-lg">
          Obrigado por se cadastrar através da indicação de{' '}
          <strong className="text-primary">{referrer.name}</strong>. Nossa equipe entrará em contato
          em breve.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto animate-fade-in-up mt-10 p-4">
      <div className="text-center mb-8">
        <Avatar className="w-24 h-24 mx-auto mb-4 ring-4 ring-primary/10 shadow-md">
          {referrer.photo_url ? <AvatarImage src={photoUrl} alt={referrer.name} /> : null}
          <AvatarFallback className="bg-primary/10 text-primary">
            <User className="w-10 h-10" />
          </AvatarFallback>
        </Avatar>
        <h1 className="text-4xl font-extrabold text-slate-800 mb-4 tracking-tight leading-tight break-words">
          Você foi indicado por <span className="text-primary">{referrer.name}</span>!
        </h1>
        {referrer.indicated_company && (
          <p className="text-lg text-slate-700 font-medium mb-2">
            Indicação de{' '}
            <span className="text-primary font-semibold">{referrer.indicated_company}</span>
          </p>
        )}
        {referrer.referral_message && (
          <p className="text-base text-slate-600 italic bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 my-4">
            “{referrer.referral_message}”
          </p>
        )}
        <p className="text-lg text-slate-500">
          Cadastre-se agora para garantir um benefício exclusivo na sua primeira compra.
        </p>
        {whatsappLink && (
          <Button
            asChild
            variant="outline"
            className="mt-4 border-green-500 text-green-600 hover:bg-green-50 hover:text-green-700"
          >
            <a href={whatsappLink} target="_blank" rel="noreferrer" className="break-words">
              <MessageCircle className="w-4 h-4 mr-2" />
              Falar com {referrer.name} no WhatsApp
            </a>
          </Button>
        )}
      </div>

      <Card className="shadow-xl border-t-4 border-t-primary border-x-0 border-b-0 rounded-2xl overflow-hidden bg-white">
        <CardContent className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-base font-semibold">Seu Nome Completo</Label>
              <Input
                required
                className="h-12 text-base bg-slate-50 border-slate-200 focus-visible:ring-primary"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-base font-semibold">Email (Opcional)</Label>
              <Input
                type="email"
                className="h-12 text-base bg-slate-50 border-slate-200 focus-visible:ring-primary"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-base font-semibold">WhatsApp (Opcional)</Label>
              <Input
                className="h-12 text-base bg-slate-50 border-slate-200 focus-visible:ring-primary"
                placeholder="(11) 99999-9999"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <Button
              type="submit"
              className="w-full h-14 text-lg font-bold shadow-lg mt-4"
              disabled={loading}
            >
              {loading ? 'Enviando...' : 'Garantir Benefício'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
