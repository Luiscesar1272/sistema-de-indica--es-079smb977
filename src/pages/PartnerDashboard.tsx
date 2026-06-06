import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { getReferralsByCustomer } from '@/services/referrals'
import { RecordModel } from 'pocketbase'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Copy, Gift, Users, LogOut, FileText, TrendingUp } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import logoImg from '@/assets/editedimage1780681866880-d9677.png'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export default function PartnerDashboard() {
  const [customer, setCustomer] = useState<RecordModel | null>(null)
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const { toast } = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    const authData = localStorage.getItem('partnerAuth')
    if (!authData) {
      navigate('/partner/login')
      return
    }
    try {
      const parsed = JSON.parse(authData)
      setCustomer(parsed)
      pb.collection('customers')
        .getOne(parsed.id)
        .then((c) => setCustomer(c))
      getReferralsByCustomer(parsed.id).then(setReferrals)
    } catch (e) {
      navigate('/partner/login')
    }
  }, [navigate])

  const copyLink = () => {
    if (!customer) return
    const url = `${window.location.origin}/ref/${customer.referral_code}`
    navigator.clipboard.writeText(url)
    toast({ title: 'Link copiado!', description: 'Envie para seus amigos.' })
  }

  const handleLogout = () => {
    localStorage.removeItem('partnerAuth')
    navigate('/partner/login')
  }

  const chartData = useMemo(() => {
    const months: Record<string, number> = {}

    for (let i = 5; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      months[format(d, 'MMM/yy', { locale: ptBR })] = 0
    }

    referrals.forEach((r) => {
      if (r.status === 'converted') {
        try {
          const monthStr = format(parseISO(r.created), 'MMM/yy', { locale: ptBR })
          if (months[monthStr] !== undefined) {
            months[monthStr] += r.conversion_value || 0
          }
        } catch (e) {
          // ignore parsing error
        }
      }
    })

    return Object.keys(months).map((k) => ({
      name: k,
      value: months[k],
    }))
  }, [referrals])

  if (!customer)
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-12">
      <header className="h-20 bg-white border-b flex items-center justify-between px-4 sm:px-8 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 flex items-center justify-center p-1 bg-slate-50 rounded-lg">
            <img src={logoImg} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <span className="font-bold text-slate-800 text-xl tracking-tight hidden sm:block">
            Portal do Parceiro
          </span>
        </div>
        <Button
          variant="ghost"
          onClick={handleLogout}
          className="text-slate-500 hover:text-red-600"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sair
        </Button>
      </header>

      <main className="max-w-5xl mx-auto mt-8 px-4 space-y-8 animate-slide-up">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-slate-800">
            Olá, {customer.name.split(' ')[0]}! 👋
          </h1>
          <p className="text-slate-500 text-lg">
            Acompanhe suas comissões e baixe seus comprovantes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-0 shadow-elevation bg-gradient-to-br from-primary to-teal-500 text-white">
            <CardContent className="p-8">
              <div className="flex items-center gap-4 mb-4 opacity-80">
                <Gift className="w-8 h-8" />
                <h3 className="font-semibold text-lg">Comissões Pagas</h3>
              </div>
              <p className="text-5xl font-bold tracking-tight">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                  customer.total_rewards || 0,
                )}
              </p>
              <p className="mt-4 text-sm opacity-90">Total de recompensas recebidas até agora!</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-elevation">
            <CardContent className="p-8 flex flex-col justify-center h-full">
              <h3 className="font-semibold text-lg text-slate-800 mb-2">Seu link exclusivo</h3>
              <p className="text-sm text-slate-500 mb-6">
                Compartilhe este link com sua rede. Você ganha quando eles compram!
              </p>
              <div className="flex gap-2">
                <div className="bg-slate-100 p-3 rounded-lg flex-1 text-sm text-slate-600 truncate border">
                  {window.location.origin}/ref/{customer.referral_code}
                </div>
                <Button onClick={copyLink} className="shadow-md h-auto px-6">
                  <Copy className="w-4 h-4 mr-2" /> Copiar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          <Card className="border-0 shadow-elevation">
            <CardContent className="p-8">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h3 className="font-semibold text-lg text-slate-800">
                  Desempenho de Vendas Convertidas
                </h3>
              </div>
              <div className="h-72">
                <ChartContainer
                  config={{ value: { label: 'Valor (R$)', color: 'hsl(var(--primary))' } }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis
                        dataKey="name"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        fontSize={12}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val) => `R$ ${val}`}
                        fontSize={12}
                        width={80}
                      />
                      <ChartTooltip
                        content={<ChartTooltipContent />}
                        cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                      />
                      <Bar
                        dataKey="value"
                        fill="var(--color-value)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={50}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-12">
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            Seu Histórico de Indicações ({referrals.length})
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
                    className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between hover:bg-slate-50 transition-colors gap-4"
                  >
                    <div>
                      <p className="font-semibold text-slate-800 text-lg">{r.referred_name}</p>
                      <p className="text-sm text-slate-500">
                        {new Date(r.created).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {r.status === 'converted' && r.commission_status === 'paid' && (
                        <span className="px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-sm font-semibold flex items-center gap-2">
                          Comissão Paga
                          {r.receipt_file && (
                            <a
                              href={pb.files.getURL(r, r.receipt_file)}
                              target="_blank"
                              rel="noreferrer"
                              className="bg-white/80 p-1 rounded hover:bg-white transition-colors"
                              title="Baixar Comprovante"
                            >
                              <FileText className="w-4 h-4" />
                            </a>
                          )}
                          {!r.receipt_file && r.receipt_url && (
                            <a
                              href={r.receipt_url}
                              target="_blank"
                              rel="noreferrer"
                              className="bg-white/80 p-1 rounded hover:bg-white transition-colors"
                              title="Ver Comprovante"
                            >
                              <FileText className="w-4 h-4" />
                            </a>
                          )}
                        </span>
                      )}
                      {r.status === 'converted' && r.commission_status !== 'paid' && (
                        <span className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                          Aguardando Pagamento
                        </span>
                      )}
                      {r.status === 'pending' && (
                        <span className="px-3 py-1.5 bg-orange-100 text-orange-700 rounded-full text-sm font-semibold">
                          Em Negociação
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
      </main>
    </div>
  )
}
