import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPartnerReferrals } from '@/services/referrals'
import { getSettings } from '@/services/settings'
import { RecordModel } from 'pocketbase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Copy,
  Gift,
  Users,
  LogOut,
  FileText,
  TrendingUp,
  Star,
  Settings,
  Upload,
  CheckCircle2,
  MousePointerClick,
  Medal,
  Camera,
  Save,
  MessageCircle,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import PartnerBanners from '@/components/PartnerBanners'
import { Progress } from '@/components/ui/progress'
import pb from '@/lib/pocketbase/client'
import Logo from '@/components/Logo'
import Footer from '@/components/Footer'
import { useSeo } from '@/hooks/use-seo'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'

export default function PartnerDashboard() {
  useSeo({
    title: 'Painel do Parceiro | Sistema de Indicações',
    description: 'Área do parceiro para acompanhamento de resultados.',
    noindex: true,
  })

  const [customer, setCustomer] = useState<RecordModel | null>(null)
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const { toast } = useToast()
  const navigate = useNavigate()

  const [prefEmail, setPrefEmail] = useState(true)
  const [prefWhatsapp, setPrefWhatsapp] = useState(true)
  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [uploadingDoc, setUploadingDoc] = useState(false)

  const [referralMessage, setReferralMessage] = useState('')
  const [savingMessage, setSavingMessage] = useState(false)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  const [evalModalOpen, setEvalModalOpen] = useState(false)
  const [evalReferralId, setEvalReferralId] = useState<string | null>(null)
  const [evalRating, setEvalRating] = useState(0)
  const [evalComment, setEvalComment] = useState('')
  const [submittingEval, setSubmittingEval] = useState(false)

  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false)
  const [invoiceReferralId, setInvoiceReferralId] = useState<string | null>(null)
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null)
  const [submittingInvoice, setSubmittingInvoice] = useState(false)

  const [commissionPct, setCommissionPct] = useState<number | null>(null)

  useEffect(() => {
    getSettings().then((s) => {
      if (!s || !customer) return
      const tier = (customer.tier as string) || 'bronze'
      const pct =
        tier === 'gold'
          ? s.reward_amount_gold
          : tier === 'silver'
            ? s.reward_amount_silver
            : s.reward_amount_bronze
      setCommissionPct(pct ?? null)
    })
  }, [customer])

  useEffect(() => {
    const authData = localStorage.getItem('partnerAuth')
    if (!authData) {
      navigate('/partner/login')
      return
    }
    try {
      const parsed = JSON.parse(authData)
      setCustomer(parsed)
      pb.send(`/backend/v1/partner-profile/${parsed.referral_code}`, { method: 'GET' }).then(
        (c) => {
          setCustomer(c)
          setPrefEmail(c.pref_email !== false)
          setPrefWhatsapp(c.pref_whatsapp !== false)
          setReferralMessage(c.referral_message || '')
        },
      )
      getPartnerReferrals(parsed.referral_code).then(setReferrals)
    } catch (e) {
      navigate('/partner/login')
    }
  }, [navigate])

  const referralUrl = useMemo(() => {
    if (!customer) return ''
    return `${window.location.origin}/ref/${customer.referral_code}`
  }, [customer])

  const whatsappShareUrl = useMemo(() => {
    if (!customer) return ''
    const firstName = customer.name
    const company = customer.indicated_company || 'nossos serviços'
    const msg = `Olá! Sou ${firstName} e quero te indicar ${company}. Acesse meu link de indicação e garanta um benefício exclusivo na primeira compra: ${referralUrl}`
    return `https://wa.me/?text=${encodeURIComponent(msg)}`
  }, [customer, referralUrl])

  const statusInfo = (() => {
    const s = (customer?.status as string) || 'pending'
    if (s === 'active')
      return {
        label: 'Ativo',
        classes: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
      }
    if (s === 'rejected')
      return {
        label: 'Rejeitado',
        classes: 'bg-red-100 text-red-700 border-red-200',
        dot: 'bg-red-500',
      }
    return {
      label: 'Pendente',
      classes: 'bg-orange-100 text-orange-700 border-orange-200',
      dot: 'bg-orange-500',
    }
  })()

  const tierInfo = (() => {
    const stored = (customer?.tier as string) || ''
    const label = stored === 'gold' ? 'Ouro' : stored === 'silver' ? 'Prata' : 'Bronze'
    const classes =
      label === 'Ouro'
        ? 'bg-yellow-100 text-yellow-700 border-yellow-200'
        : label === 'Prata'
          ? 'bg-slate-200 text-slate-700 border-slate-300'
          : 'bg-orange-100 text-orange-700 border-orange-200'
    return { label, classes }
  })()

  const copyLink = async () => {
    if (!customer) return
    const firstName = customer.name
    const company = customer.indicated_company || 'nossos serviços'
    const text = `Olá! Sou ${firstName} e quero te indicar ${company}. Acesse meu link de indicação e garanta um benefício exclusivo na primeira compra: ${referralUrl}`
    try {
      await navigator.clipboard.writeText(text)
      toast({ title: 'Mensagem copiada!', description: 'Pronta para colar no WhatsApp.' })
    } catch (e) {
      toast({ title: 'Não foi possível copiar.', variant: 'destructive' })
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('partnerAuth')
    navigate('/partner/login')
  }

  // Tier progression is based ONLY on referrals converted in the current month.
  // The backend (partner-profile route) returns `monthly_conversions`.
  const gamification = useMemo(() => {
    const convertedCount =
      (customer?.monthly_conversions as number | undefined) ??
      referrals.filter((r) => r.status === 'converted').length
    // Monthly goals: Bronze 0–4, Prata 5–14, Ouro 15+.
    let tier = 'Bronze'
    let nextThreshold = 5
    let progressValue = 0

    if (convertedCount >= 15) {
      tier = 'Ouro'
      nextThreshold = convertedCount
      progressValue = 100
    } else if (convertedCount >= 5) {
      tier = 'Prata'
      nextThreshold = 15
      progressValue = (convertedCount / nextThreshold) * 100
    } else {
      tier = 'Bronze'
      nextThreshold = 5
      progressValue = (convertedCount / nextThreshold) * 100
    }

    return { convertedCount, tier, nextThreshold, progressValue }
  }, [referrals, customer])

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

  const handleToggleEmail = async (val: boolean) => {
    setPrefEmail(val)
    if (customer) {
      try {
        await pb.send(`/backend/v1/partner/customers/${customer.id}/preferences`, {
          method: 'POST',
          body: JSON.stringify({
            code: customer.referral_code,
            pref_email: val,
            pref_whatsapp: prefWhatsapp,
          }),
          headers: { 'Content-Type': 'application/json' },
        })
        toast({ title: 'Preferências de e-mail salvas!' })
      } catch (e) {
        toast({ title: 'Erro ao salvar preferências.', variant: 'destructive' })
      }
    }
  }

  const handleToggleWhatsapp = async (val: boolean) => {
    setPrefWhatsapp(val)
    if (customer) {
      try {
        await pb.send(`/backend/v1/partner/customers/${customer.id}/preferences`, {
          method: 'POST',
          body: JSON.stringify({
            code: customer.referral_code,
            pref_email: prefEmail,
            pref_whatsapp: val,
          }),
          headers: { 'Content-Type': 'application/json' },
        })
        toast({ title: 'Preferências de WhatsApp salvas!' })
      } catch (e) {
        toast({ title: 'Erro ao salvar preferências.', variant: 'destructive' })
      }
    }
  }

  const handleUploadDoc = async () => {
    if (!documentFile || !customer) return
    setUploadingDoc(true)
    try {
      const fd = new FormData()
      fd.append('document_file', documentFile)
      const res = await pb.send(`/backend/v1/partner/customers/${customer.id}/document`, {
        method: 'POST',
        body: fd,
        headers: { 'X-Partner-Code': customer.referral_code },
      })
      toast({ title: 'Documento enviado com sucesso!' })
      if (res?.customer) setCustomer(res.customer)
      setDocumentFile(null)
    } catch (e) {
      toast({ title: 'Erro ao enviar documento.', variant: 'destructive' })
    } finally {
      setUploadingDoc(false)
    }
  }

  const handleSaveMessage = async () => {
    if (!customer) return
    setSavingMessage(true)
    try {
      const res = await pb.send(`/backend/v1/partner/customers/${customer.id}/referral-message`, {
        method: 'POST',
        body: JSON.stringify({
          code: customer.referral_code,
          referral_message: referralMessage,
        }),
        headers: { 'Content-Type': 'application/json' },
      })
      toast({ title: 'Mensagem de indicação salva!' })
      if (res?.customer) setCustomer(res.customer)
    } catch (e) {
      toast({ title: 'Erro ao salvar mensagem.', variant: 'destructive' })
    } finally {
      setSavingMessage(false)
    }
  }

  const handleUploadPhoto = async () => {
    if (!photoFile || !customer) return
    setUploadingPhoto(true)
    try {
      const fd = new FormData()
      fd.append('photo', photoFile)
      const res = await pb.send(`/backend/v1/partner/customers/${customer.id}/photo`, {
        method: 'POST',
        body: fd,
        headers: { 'X-Partner-Code': customer.referral_code },
      })
      toast({ title: 'Foto atualizada com sucesso!' })
      if (res?.customer) setCustomer(res.customer)
      setPhotoFile(null)
    } catch (e) {
      toast({ title: 'Erro ao enviar foto.', variant: 'destructive' })
    } finally {
      setUploadingPhoto(false)
    }
  }

  const submitEval = async () => {
    if (!evalReferralId || !customer || evalRating === 0) return
    setSubmittingEval(true)
    try {
      await pb.send(`/backend/v1/partner/referrals/${evalReferralId}/evaluate`, {
        method: 'POST',
        body: JSON.stringify({
          code: customer.referral_code,
          rating: evalRating,
          comment: evalComment,
        }),
        headers: { 'Content-Type': 'application/json' },
      })
      toast({ title: 'Avaliação enviada com sucesso!' })
      setEvalModalOpen(false)
      const refs = await getPartnerReferrals(customer.referral_code)
      setReferrals(refs)
    } catch (e) {
      toast({ title: 'Erro ao avaliar', variant: 'destructive' })
    } finally {
      setSubmittingEval(false)
    }
  }

  const submitInvoice = async () => {
    if (!invoiceReferralId || !customer || !invoiceFile) return
    setSubmittingInvoice(true)
    try {
      const fd = new FormData()
      fd.append('invoice_file', invoiceFile)
      await pb.send(`/backend/v1/partner/referrals/${invoiceReferralId}/invoice`, {
        method: 'POST',
        body: fd,
        headers: { 'X-Partner-Code': customer.referral_code },
      })
      toast({ title: 'Nota Fiscal enviada com sucesso!' })
      setInvoiceModalOpen(false)
      const refs = await getPartnerReferrals(customer.referral_code)
      setReferrals(refs)
    } catch (e) {
      toast({ title: 'Erro ao enviar nota', variant: 'destructive' })
    } finally {
      setSubmittingInvoice(false)
    }
  }

  if (!customer)
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-12">
      <header className="h-20 bg-white border-b flex items-center justify-between px-4 sm:px-8 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 flex items-center justify-center p-1 bg-white border border-slate-100 shadow-sm rounded-xl">
            <Logo className="w-full h-full" />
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

      <main className="max-w-5xl mx-auto mt-8 px-4 animate-slide-up">
        <div className="text-center space-y-3 mb-10">
          <h1 className="text-3xl font-bold text-slate-800 break-words">
            Olá, {customer.name}! 👋
          </h1>
          <p className="text-slate-500 text-lg">
            Acompanhe suas comissões, gerencie suas indicações e configurações.
          </p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border ${statusInfo.classes}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
              Status: {statusInfo.label}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border ${tierInfo.classes}`}
            >
              <Medal className="w-4 h-4" />
              Nível: {tierInfo.label}
              {commissionPct !== null && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/60 text-xs">
                  {commissionPct}% de comissão
                </span>
              )}
            </span>
          </div>
        </div>

        <Tabs defaultValue="dashboard" className="w-full">
          <TabsList className="grid w-full grid-cols-4 max-w-xl mx-auto mb-8 h-12">
            <TabsTrigger value="dashboard" className="text-base">
              Painel
            </TabsTrigger>
            <TabsTrigger value="referrals" className="text-base">
              Indicações
            </TabsTrigger>
            <TabsTrigger value="banners" className="text-base">
              Banners
            </TabsTrigger>
            <TabsTrigger value="settings" className="text-base">
              Ajustes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-8 mt-4 animate-fade-in-up">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="border-0 shadow-elevation bg-gradient-to-br from-primary to-teal-500 text-white md:col-span-2">
                <CardContent className="p-8 flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center gap-4 mb-4 opacity-80">
                      <Gift className="w-8 h-8" />
                      <h3 className="font-semibold text-lg">Comissões Pagas</h3>
                    </div>
                    <p className="text-5xl font-bold tracking-tight">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(customer.total_rewards || 0)}
                    </p>
                    <p className="mt-4 text-sm opacity-90">
                      Total de recompensas recebidas até agora!
                    </p>
                  </div>
                  <div className="mt-6 pt-6 border-t border-white/20 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm opacity-80 mb-1">Total de Indicações</p>
                      <p className="text-2xl font-bold flex items-center gap-2">
                        <Users className="w-5 h-5 opacity-80" />
                        {referrals.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm opacity-80 mb-1">Cliques no Link</p>
                      <p className="text-2xl font-bold flex items-center gap-2">
                        <MousePointerClick className="w-5 h-5 opacity-80" />
                        {customer.click_count || 0}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-elevation">
                <CardContent className="p-8 flex flex-col justify-center h-full">
                  <h3 className="font-semibold text-lg text-slate-800 mb-2">Seu link exclusivo</h3>
                  <p className="text-sm text-slate-500 mb-6">
                    Compartilhe com sua rede e comece a ganhar comissões pelas vendas!
                  </p>
                  <div className="flex flex-col gap-3">
                    <div className="bg-slate-100 p-3 rounded-lg w-full text-xs text-slate-600 truncate border font-mono">
                      {referralUrl}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Button
                        onClick={copyLink}
                        variant="outline"
                        className="shadow-md h-auto py-3 w-full"
                      >
                        <Copy className="w-4 h-4 mr-2" /> Copiar Link
                      </Button>
                      <Button
                        asChild
                        className="shadow-md h-auto py-3 w-full bg-green-600 hover:bg-green-700 text-white"
                      >
                        <a href={whatsappShareUrl} target="_blank" rel="noreferrer">
                          <MessageCircle className="w-4 h-4 mr-2" /> WhatsApp
                        </a>
                      </Button>
                    </div>
                    {customer.indicated_company && (
                      <p className="text-xs text-slate-400 text-center">
                        Indicando:{' '}
                        <span className="font-medium text-slate-500">
                          {customer.indicated_company}
                        </span>
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="border-0 shadow-elevation">
              <CardContent className="p-8 flex flex-col sm:flex-row items-center gap-6">
                <div
                  className={`p-5 rounded-full flex-shrink-0 ${
                    tierInfo.label === 'Ouro'
                      ? 'bg-yellow-100 text-yellow-600'
                      : tierInfo.label === 'Prata'
                        ? 'bg-slate-200 text-slate-600'
                        : 'bg-orange-100 text-orange-700'
                  }`}
                >
                  <Medal className="w-10 h-10" />
                </div>
                <div className="flex-1 w-full">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="font-bold text-xl text-slate-800">Parceiro {tierInfo.label}</h3>
                    {commissionPct !== null && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${tierInfo.classes}`}
                      >
                        <Medal className="w-3.5 h-3.5" />
                        {commissionPct}% de comissão
                      </span>
                    )}
                  </div>
                  {tierInfo.label !== 'Ouro' ? (
                    <>
                      <div className="flex justify-between text-sm text-slate-600 font-medium mb-2 mt-2">
                        <span>{gamification.convertedCount} conversões neste mês</span>
                        <span>
                          {gamification.convertedCount}/{gamification.nextThreshold} para tornar-se{' '}
                          {gamification.tier === 'Bronze' ? 'Prata' : 'Ouro'}
                        </span>
                      </div>
                      <Progress value={gamification.progressValue} className="h-3 bg-slate-100" />
                      <p className="text-xs text-slate-400 mt-2">
                        A contagem reinicia todo dia 1º de cada mês.
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500 mt-2">
                      Parabéns! Você alcançou o nível máximo de parceiro com{' '}
                      {gamification.convertedCount} conversões neste mês.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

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
                      <BarChart
                        data={chartData}
                        margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                      >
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
          </TabsContent>

          <TabsContent value="referrals" className="mt-4 animate-fade-in-up">
            <div className="bg-white rounded-2xl shadow-subtle overflow-hidden">
              <div className="p-6 border-b bg-slate-50 flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <h3 className="text-xl font-bold text-slate-800">
                  Seu Histórico de Indicações ({referrals.length})
                </h3>
              </div>
              {referrals.length === 0 ? (
                <div className="p-10 text-center text-slate-500">
                  Você ainda não fez nenhuma indicação. Use o link do Painel para começar!
                </div>
              ) : (
                <div className="divide-y">
                  {referrals.map((r) => (
                    <div
                      key={r.id}
                      className="p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between hover:bg-slate-50 transition-colors gap-4"
                    >
                      <div className="flex-1">
                        <p className="font-semibold text-slate-800 text-lg">{r.referred_name}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                          <span>{new Date(r.created).toLocaleDateString('pt-BR')}</span>
                          {r.conversion_value ? (
                            <span className="text-emerald-700 font-semibold">
                              {new Intl.NumberFormat('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                              }).format(r.conversion_value)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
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

                        {r.status === 'converted' && r.commission_status === 'paid' && (
                          <div className="flex gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                            {!r.evaluation_rating ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setEvalReferralId(r.id)
                                  setEvalRating(0)
                                  setEvalComment('')
                                  setEvalModalOpen(true)
                                }}
                              >
                                <Star className="w-4 h-4 mr-2" /> Avaliar
                              </Button>
                            ) : (
                              <div
                                className="flex items-center text-yellow-600 text-sm font-medium px-2 bg-yellow-50 rounded border border-yellow-200 h-9"
                                title={r.evaluation_comment}
                              >
                                <Star className="w-4 h-4 mr-1 fill-current" /> {r.evaluation_rating}
                                /5
                              </div>
                            )}

                            {!r.invoice_file ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setInvoiceReferralId(r.id)
                                  setInvoiceFile(null)
                                  setInvoiceModalOpen(true)
                                }}
                              >
                                <Upload className="w-4 h-4 mr-2" /> Enviar NF
                              </Button>
                            ) : (
                              <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded flex items-center text-sm font-medium h-9">
                                <CheckCircle2 className="w-4 h-4 mr-1" /> NF Enviada
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="banners" className="mt-4 animate-fade-in-up">
            <PartnerBanners
              customer={{
                name: customer.name,
                referral_code: customer.referral_code,
                indicated_company: customer.indicated_company,
              }}
            />
          </TabsContent>

          <TabsContent value="settings" className="space-y-6 mt-4 animate-fade-in-up">
            <Card className="border-0 shadow-elevation">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="w-5 h-5 text-primary" /> Foto de Perfil
                </CardTitle>
                <CardDescription>
                  Esta foto aparece na sua página de indicação pública junto ao seu nome.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-5">
                  {customer.photo ? (
                    <img
                      src={pb.files.getURL(customer, customer.photo)}
                      alt={customer.name}
                      className="w-20 h-20 rounded-full object-cover ring-2 ring-slate-200"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center ring-2 ring-slate-200">
                      <Camera className="w-8 h-8" />
                    </div>
                  )}
                  <div className="flex-1 space-y-3">
                    <Input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      className="bg-white"
                    />
                    <Button onClick={handleUploadPhoto} disabled={!photoFile || uploadingPhoto}>
                      <Upload className="w-4 h-4 mr-2" />
                      {uploadingPhoto ? 'Enviando...' : 'Atualizar Foto'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-elevation">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" /> Mensagem de Indicação
                </CardTitle>
                <CardDescription>
                  Personalize a mensagem que aparece na sua página de indicação para os visitantes.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="Ex.: Olá! Indico este serviço com toda a confiança. Cadastre-se e garanta um benefício exclusivo!"
                  value={referralMessage}
                  onChange={(e) => setReferralMessage(e.target.value.slice(0, 500))}
                  className="resize-none h-28 bg-white"
                  maxLength={500}
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">{referralMessage.length}/500</span>
                  <Button onClick={handleSaveMessage} disabled={savingMessage}>
                    <Save className="w-4 h-4 mr-2" />
                    {savingMessage ? 'Salvando...' : 'Salvar Mensagem'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-elevation">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5 text-primary" /> Preferências de Notificação
                </CardTitle>
                <CardDescription>
                  Escolha como deseja receber atualizações de pagamentos e indicações.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between border-b pb-4">
                  <div className="space-y-0.5">
                    <Label className="text-base">Receber por E-mail</Label>
                    <p className="text-sm text-slate-500">
                      Notificações enviadas para seu e-mail cadastrado.
                    </p>
                  </div>
                  <Switch checked={prefEmail} onCheckedChange={handleToggleEmail} />
                </div>
                <div className="flex items-center justify-between pb-2">
                  <div className="space-y-0.5">
                    <Label className="text-base">Receber por WhatsApp</Label>
                    <p className="text-sm text-slate-500">
                      Mensagens enviadas para seu número de telefone.
                    </p>
                  </div>
                  <Switch checked={prefWhatsapp} onCheckedChange={handleToggleWhatsapp} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-elevation">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" /> Documento de Identificação
                </CardTitle>
                <CardDescription>
                  Envie seu RG, CNH ou CNH digital para validação do seu cadastro de parceiro.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {customer.document_file ? (
                  <div className="p-4 bg-emerald-50 rounded-lg flex items-center gap-3 border border-emerald-100">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span className="text-emerald-700 font-medium">
                      Documento enviado com sucesso.
                    </span>
                    <a
                      href={pb.files.getURL(customer, customer.document_file)}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-auto text-sm font-semibold underline text-emerald-700 hover:text-emerald-800"
                    >
                      Ver arquivo
                    </a>
                  </div>
                ) : (
                  <div className="space-y-4 border p-4 rounded-xl bg-slate-50/50">
                    <Input
                      type="file"
                      accept=".pdf,image/png,image/jpeg"
                      onChange={(e) => setDocumentFile(e.target.files?.[0] || null)}
                      className="bg-white"
                    />
                    <Button onClick={handleUploadDoc} disabled={!documentFile || uploadingDoc}>
                      <Upload className="w-4 h-4 mr-2" />
                      {uploadingDoc ? 'Enviando...' : 'Enviar Documento'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />

      {/* Evaluation Modal */}
      <Dialog open={evalModalOpen} onOpenChange={setEvalModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Avaliar Pagamento</DialogTitle>
            <DialogDescription>
              Como foi sua experiência ao receber a comissão desta indicação?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setEvalRating(star)}
                  className="focus:outline-none transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-10 h-10 ${evalRating >= star ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'}`}
                  />
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <Label>Comentário (Opcional)</Label>
              <Textarea
                placeholder="Deixe um comentário sobre o processo..."
                value={evalComment}
                onChange={(e) => setEvalComment(e.target.value)}
                className="resize-none h-24"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEvalModalOpen(false)}
              disabled={submittingEval}
            >
              Cancelar
            </Button>
            <Button onClick={submitEval} disabled={submittingEval || evalRating === 0}>
              {submittingEval ? 'Enviando...' : 'Enviar Avaliação'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invoice Modal */}
      <Dialog open={invoiceModalOpen} onOpenChange={setInvoiceModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enviar Nota Fiscal</DialogTitle>
            <DialogDescription>
              Envie a Nota Fiscal referente à comissão recebida por esta indicação.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Arquivo da Nota Fiscal</Label>
              <Input
                type="file"
                accept=".pdf,image/png,image/jpeg"
                onChange={(e) => setInvoiceFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setInvoiceModalOpen(false)}
              disabled={submittingInvoice}
            >
              Cancelar
            </Button>
            <Button onClick={submitInvoice} disabled={submittingInvoice || !invoiceFile}>
              {submittingInvoice ? 'Enviando...' : 'Enviar Nota Fiscal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
