import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getCustomerByCode } from '@/services/customers'
import { getReferralsByCustomer } from '@/services/referrals'
import { RecordModel } from 'pocketbase'
import { useRealtime } from '@/hooks/use-realtime'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Copy, Gift, Users } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useSeo, SITE_URL } from '@/hooks/use-seo'

export default function ClientPanel() {
  const { code } = useParams<{ code: string }>()
  const [customer, setCustomer] = useState<RecordModel | null>(null)
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const [error, setError] = useState(false)
  const { toast } = useToast()

  const currentPath =
    typeof window !== 'undefined' ? window.location.pathname : `/client/${code || ''}`
  const canonicalUrl = `${SITE_URL}${currentPath}`

  const clientTitle = customer
    ? `Painel de Recompensas de ${customer.name} | Sistema de Indicações`
    : 'Painel do Cliente | Sistema de Indicações'

  const clientDescription = customer
    ? `Acompanhe suas indicações e recompensas com ${customer.name} no Sistema de Indicações.`
    : 'Acompanhe suas indicações e recompensas no Sistema de Indicações.'

  useSeo({
    title: clientTitle,
    description: clientDescription,
    canonicalUrl: code ? canonicalUrl : undefined,
    noindex: false,
    ogType: 'website',
  })

  const loadData = async () => {
    if (!code) return
    try {
      const cust = await getCustomerByCode(code)
      setCustomer(cust)
      const refs = await getReferralsByCustomer(cust.id)
      setReferrals(refs)
    } catch (err) {
      setError(true)
    }
  }

  useEffect(() => {
    loadData()
  }, [code])

  useRealtime('referrals', () => {
    loadData()
  })
  useRealtime('customers', () => {
    loadData()
  })

  const copyLink = () => {
    const url = `${window.location.origin}/indicar/${code}`
    navigator.clipboard.writeText(url)
    toast({ title: 'Link copiado!', description: 'Envie para seus amigos.' })
  }

  if (error) return <div className="text-center py-20 text-slate-500">Cliente não encontrado.</div>
  if (!customer) return <div className="text-center py-20">Carregando...</div>

  const converted = referrals.filter((r) => r.status === 'converted').length

  return (
    <div className="space-y-8 animate-slide-up">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-slate-800 break-words">Olá, {customer.name}! 👋</h1>
        <p className="text-slate-500 text-lg">Acompanhe suas indicações e recompensas.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-0 shadow-elevation bg-gradient-to-br from-primary to-teal-500 text-white">
          <CardContent className="p-8">
            <div className="flex items-center gap-4 mb-4 opacity-80">
              <Gift className="w-8 h-8" />
              <h3 className="font-semibold text-lg">Suas Recompensas</h3>
            </div>
            <p className="text-5xl font-bold tracking-tight">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                customer.total_rewards || 0,
              )}
            </p>
            <p className="mt-4 text-sm opacity-90">Continue indicando para ganhar mais!</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-elevation">
          <CardContent className="p-8 flex flex-col justify-center h-full">
            <h3 className="font-semibold text-lg text-slate-800 mb-2">Seu link exclusivo</h3>
            <p className="text-sm text-slate-500 mb-6">
              Compartilhe este link com amigos. Quando eles comprarem, você ganha!
            </p>
            <div className="flex gap-2">
              <div className="bg-slate-100 p-3 rounded-lg flex-1 text-sm text-slate-600 truncate border">
                {window.location.origin}/indicar/{code}
              </div>
              <Button onClick={copyLink} className="shadow-md h-auto px-6">
                <Copy className="w-4 h-4 mr-2" /> Copiar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-12">
        <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          Pessoas que você indicou ({referrals.length})
        </h3>

        <div className="bg-white rounded-2xl shadow-subtle overflow-hidden">
          {referrals.length === 0 ? (
            <div className="p-10 text-center text-slate-500">
              Você ainda não fez nenhuma indicação. Use o link acima para começar!
            </div>
          ) : (
            <div className="divide-y">
              {referrals.map((r) => (
                <div
                  key={r.id}
                  className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors"
                >
                  <div>
                    <p className="font-semibold text-slate-800 text-lg">{r.referred_name}</p>
                    <p className="text-sm text-slate-500">
                      {new Date(r.created).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <div>
                    {r.status === 'converted' && (
                      <span className="px-3 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                        Conversão Sucesso
                      </span>
                    )}
                    {r.status === 'pending' && (
                      <span className="px-3 py-1.5 bg-orange-100 text-orange-700 rounded-full text-sm font-semibold">
                        Aguardando Compra
                      </span>
                    )}
                    {r.status === 'lost' && (
                      <span className="px-3 py-1.5 bg-red-100 text-red-700 rounded-full text-sm font-semibold">
                        Não Converteu
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
