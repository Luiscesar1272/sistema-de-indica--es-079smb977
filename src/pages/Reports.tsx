import { useEffect, useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Cell } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import pb from '@/lib/pocketbase/client'
import { RecordModel } from 'pocketbase'
import {
  DollarSign,
  TrendingUp,
  Calendar,
  MoreHorizontal,
  CheckCircle2,
  AlertCircle,
  Clock,
  FileText,
} from 'lucide-react'
import { format, subDays, isAfter, startOfDay, parseISO } from 'date-fns'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { updateReferralCommissionStatus } from '@/services/referrals'
import { toast } from 'sonner'
import { useRealtime } from '@/hooks/use-realtime'

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)

export default function Reports() {
  const [period, setPeriod] = useState('30')
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const [churnLeads, setChurnLeads] = useState<RecordModel[]>([])
  const [logs, setLogs] = useState<RecordModel[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = async () => {
    try {
      const sevenDaysAgo = subDays(new Date(), 7).toISOString()
      const [refs, activityLogs, pendingOldRefs] = await Promise.all([
        pb
          .collection('referrals')
          .getFullList({ filter: `status="converted"`, expand: 'referrer_id', sort: '-updated' }),
        pb
          .collection('activity_logs')
          .getFullList({ filter: `action="Referral Converted"`, sort: '-created' }),
        pb
          .collection('referrals')
          .getFullList({
            filter: `status="pending" && created <= "${sevenDaysAgo.replace('T', ' ')}"`,
            expand: 'referrer_id',
            sort: 'created',
          }),
      ])
      setReferrals(refs)
      setLogs(activityLogs)
      setChurnLeads(pendingOldRefs)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setLoading(true)
    loadData()
  }, [])

  useRealtime('referrals', () => {
    loadData()
  })

  const filteredData = useMemo(() => {
    let startDate: Date | null = null
    if (period !== 'all') startDate = startOfDay(subDays(new Date(), parseInt(period, 10)))

    const rewardMap = new Map<string, number>()
    logs.forEach((log) => {
      if (log.details?.referral_id && typeof log.details?.reward === 'number') {
        rewardMap.set(log.details.referral_id, log.details.reward)
      }
    })

    const filteredRefs = referrals.filter((ref) => {
      if (!startDate) return true
      return isAfter(parseISO(ref.updated), startDate)
    })

    const totalSales = filteredRefs.reduce((acc, ref) => acc + (ref.conversion_value || 0), 0)
    const totalCommissions = filteredRefs.reduce(
      (acc, ref) => acc + (rewardMap.get(ref.id) || 0),
      0,
    )
    const paidCommissions = filteredRefs.reduce(
      (acc, ref) => acc + (ref.commission_status === 'paid' ? rewardMap.get(ref.id) || 0 : 0),
      0,
    )
    const pendingCommissions = totalCommissions - paidCommissions

    const chartDataMap = new Map<string, { date: string; vendas: number; comissoes: number }>()
    filteredRefs.forEach((ref) => {
      const dateStr = format(parseISO(ref.updated), 'dd/MM/yyyy')
      const existing = chartDataMap.get(dateStr) || { date: dateStr, vendas: 0, comissoes: 0 }
      existing.vendas += ref.conversion_value || 0
      existing.comissoes += rewardMap.get(ref.id) || 0
      chartDataMap.set(dateStr, existing)
    })

    const chartData = Array.from(chartDataMap.values()).sort((a, b) => {
      const [d1, m1, y1] = a.date.split('/')
      const [d2, m2, y2] = b.date.split('/')
      return (
        new Date(Number(y1), Number(m1) - 1, Number(d1)).getTime() -
        new Date(Number(y2), Number(m2) - 1, Number(d2)).getTime()
      )
    })

    const tableData = filteredRefs.map((ref) => ({
      id: ref.id,
      date: format(parseISO(ref.updated), 'dd/MM/yyyy HH:mm'),
      client: ref.expand?.referrer_id?.name || 'Desconhecido',
      referred: ref.referred_name,
      saleValue: ref.conversion_value || 0,
      commission: rewardMap.get(ref.id) || 0,
      commissionStatus: ref.commission_status || 'pending',
      record: ref,
    }))

    return {
      totalSales,
      totalCommissions,
      paidCommissions,
      pendingCommissions,
      conversions: filteredRefs.length,
      chartData,
      tableData,
    }
  }, [referrals, logs, period])

  const [paymentModalOpen, setPaymentModalOpen] = useState(false)
  const [paymentReferralId, setPaymentReferralId] = useState<string | null>(null)
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [receiptUrl, setReceiptUrl] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const openPaymentModal = (id: string) => {
    setPaymentReferralId(id)
    setReceiptFile(null)
    setReceiptUrl('')
    setPaymentModalOpen(true)
  }

  const confirmPayment = async () => {
    if (!paymentReferralId) return
    setIsSubmitting(true)
    try {
      await updateReferralCommissionStatus(
        paymentReferralId,
        'paid',
        receiptFile || undefined,
        receiptUrl,
      )
      toast.success('Comissão marcada como paga e comprovante salvo!')
      setPaymentModalOpen(false)
      loadData()
    } catch (err) {
      toast.error('Erro ao registrar pagamento')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await updateReferralCommissionStatus(id, status)
      toast.success(
        status === 'paid' ? 'Comissão marcada como paga' : 'Comissão marcada como pendente',
      )
      loadData()
    } catch (error) {
      toast.error('Erro ao atualizar status da comissão')
    }
  }

  const handlePrintPDF = () => {
    window.print()
  }

  if (loading && referrals.length === 0)
    return (
      <div className="p-8 opacity-50 flex items-center justify-center">
        Carregando relatórios...
      </div>
    )

  return (
    <div className="space-y-8 pb-10 animate-fade-in-up print:space-y-4 print:pb-0">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
            Relatórios e Análises
          </h1>
          <p className="text-slate-500">
            Acompanhe comissões e identifique leads com risco de churn.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-white p-1 rounded-xl shadow-sm border border-slate-100">
            <Calendar className="w-4 h-4 text-slate-400 ml-2" />
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[180px] border-0 shadow-none focus:ring-0 font-medium">
                <SelectValue placeholder="Selecione o período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Últimos 7 dias</SelectItem>
                <SelectItem value="30">Últimos 30 dias</SelectItem>
                <SelectItem value="90">Últimos 90 dias</SelectItem>
                <SelectItem value="all">Todo o período</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handlePrintPDF} variant="outline" className="shadow-sm bg-white">
            <FileText className="w-4 h-4 mr-2" />
            Exportar PDF
          </Button>
        </div>
      </div>

      <Tabs defaultValue="commissions" className="space-y-6">
        <TabsList className="bg-slate-100/50 p-1 print:hidden">
          <TabsTrigger value="commissions">Comissões</TabsTrigger>
          <TabsTrigger value="churn">Análise de Churn</TabsTrigger>
        </TabsList>

        <TabsContent
          value="commissions"
          className="space-y-8 mt-0 focus-visible:outline-none focus-visible:ring-0"
        >
          {/* Print Only Header */}
          <div className="hidden print:block mb-8 border-b pb-4">
            <h1 className="text-2xl font-bold text-slate-800">
              Relatório de Comissões - Exportação
            </h1>
            <p className="text-sm text-slate-500">
              Período: {period === 'all' ? 'Todo o período' : `Últimos ${period} dias`}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 print:grid-cols-4 print:gap-4">
            <Card className="border-0 shadow-subtle">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Total em Vendas</p>
                    <h3 className="text-2xl font-bold text-slate-800">
                      {formatCurrency(filteredData.totalSales)}
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-subtle">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Comissões Geradas</p>
                    <h3 className="text-2xl font-bold text-slate-800">
                      {formatCurrency(filteredData.totalCommissions)}
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-500">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-subtle">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Comissões Pagas</p>
                    <h3 className="text-2xl font-bold text-slate-800">
                      {formatCurrency(filteredData.paidCommissions)}
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-subtle">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Comissões Pendentes</p>
                    <h3 className="text-2xl font-bold text-slate-800">
                      {formatCurrency(filteredData.pendingCommissions)}
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-500">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-0 shadow-elevation">
            <CardHeader>
              <CardTitle className="text-xl">Evolução de Comissões</CardTitle>
              <CardDescription>Valores de comissões geradas por dia de conversão.</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={{ comissoes: { label: 'Comissões (R$)', color: '#10b981' } }}
                className="h-[300px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={filteredData.chartData}
                    margin={{ top: 20, right: 0, left: -20, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#94a3b8', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis hide />
                    <ChartTooltip
                      cursor={{ fill: 'transparent' }}
                      content={<ChartTooltipContent />}
                    />
                    <Bar dataKey="comissoes" radius={[4, 4, 0, 0]} maxBarSize={50}>
                      {filteredData.chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill="#10b981" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-subtle">
            <CardHeader>
              <CardTitle className="text-xl">Histórico Detalhado</CardTitle>
              <CardDescription>
                Lista de todas as indicações convertidas e o status do pagamento da comissão.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Cliente (Indicador)</TableHead>
                    <TableHead>Indicado</TableHead>
                    <TableHead className="text-right">Valor da Venda</TableHead>
                    <TableHead className="text-right">Comissão</TableHead>
                    <TableHead className="text-center">Status do Pagamento</TableHead>
                    <TableHead className="w-[50px] print:hidden"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.tableData.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="text-slate-500 whitespace-nowrap">{row.date}</TableCell>
                      <TableCell className="font-medium">{row.client}</TableCell>
                      <TableCell>{row.referred}</TableCell>
                      <TableCell className="text-right font-medium text-slate-700">
                        {formatCurrency(row.saleValue)}
                      </TableCell>
                      <TableCell className="text-right font-bold text-slate-800">
                        {formatCurrency(row.commission)}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1">
                          <Badge
                            variant="outline"
                            className={
                              row.commissionStatus === 'paid'
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                : 'bg-orange-50 text-orange-600 border-orange-200'
                            }
                          >
                            {row.commissionStatus === 'paid' ? 'Pago' : 'Pendente'}
                          </Badge>
                          {row.record.receipt_file && (
                            <a
                              href={pb.files.getUrl(row.record, row.record.receipt_file)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] font-medium text-blue-600 hover:underline"
                            >
                              Ver Anexo
                            </a>
                          )}
                          {!row.record.receipt_file && row.record.receipt_url && (
                            <a
                              href={row.record.receipt_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] font-medium text-blue-600 hover:underline"
                            >
                              Ver Link
                            </a>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="print:hidden">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => openPaymentModal(row.id)}
                              disabled={row.commissionStatus === 'paid'}
                            >
                              <CheckCircle2 className="w-4 h-4 mr-2" /> Registrar Pagamento
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleUpdateStatus(row.id, 'pending')}
                              disabled={row.commissionStatus === 'pending' || !row.commissionStatus}
                            >
                              <AlertCircle className="w-4 h-4 mr-2" /> Marcar como Pendente
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredData.tableData.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                        Nenhuma conversão encontrada.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent
          value="churn"
          className="space-y-8 mt-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <Card className="border-0 shadow-elevation">
            <CardHeader>
              <CardTitle className="text-xl">Leads em Risco (Churn)</CardTitle>
              <CardDescription>
                Lista de indicações pendentes criadas há mais de 7 dias que ainda não converteram.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Data de Indicação</TableHead>
                    <TableHead>Idade (Dias)</TableHead>
                    <TableHead>Indicado</TableHead>
                    <TableHead>Contato (Indicado)</TableHead>
                    <TableHead>Parceiro Indicador</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {churnLeads.map((lead) => {
                    const ageDays = Math.floor(
                      (new Date().getTime() - parseISO(lead.created).getTime()) /
                        (1000 * 3600 * 24),
                    )
                    return (
                      <TableRow key={lead.id}>
                        <TableCell className="text-slate-500">
                          {format(parseISO(lead.created), 'dd/MM/yyyy')}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="bg-red-50 text-red-600 border-red-200"
                          >
                            {ageDays} dias
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">{lead.referred_name}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {lead.referred_email && <div>{lead.referred_email}</div>}
                            {lead.referred_phone && (
                              <div className="text-slate-500">{lead.referred_phone}</div>
                            )}
                            {!lead.referred_email && !lead.referred_phone && (
                              <span className="text-slate-400 italic">Sem contato</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-slate-700 font-medium">
                          {lead.expand?.referrer_id?.name || 'Desconhecido'}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {churnLeads.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                        Nenhum lead pendente antigo encontrado. Ótimo trabalho!
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={paymentModalOpen} onOpenChange={setPaymentModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Pagamento de Comissão</DialogTitle>
            <DialogDescription>
              Marque esta comissão como paga e anexe o comprovante (opcional).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="receiptFile">Anexar Arquivo</Label>
              <Input
                id="receiptFile"
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="receiptUrl">Ou Link do Comprovante</Label>
              <Input
                id="receiptUrl"
                type="url"
                placeholder="https://..."
                value={receiptUrl}
                onChange={(e) => setReceiptUrl(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPaymentModalOpen(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button onClick={confirmPayment} disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : 'Confirmar Pagamento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
