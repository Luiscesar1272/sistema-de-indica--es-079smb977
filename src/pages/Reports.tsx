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
import { DollarSign, TrendingUp, Users, Calendar } from 'lucide-react'
import { format, subDays, isAfter, startOfDay, parseISO } from 'date-fns'

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)

export default function Reports() {
  const [period, setPeriod] = useState('30')
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const [logs, setLogs] = useState<RecordModel[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      try {
        const [refs, activityLogs] = await Promise.all([
          pb
            .collection('referrals')
            .getFullList({ filter: `status="converted"`, expand: 'referrer_id', sort: '-updated' }),
          pb
            .collection('activity_logs')
            .getFullList({ filter: `action="Referral Converted"`, sort: '-created' }),
        ])
        setReferrals(refs)
        setLogs(activityLogs)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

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
    }))

    return { totalSales, totalCommissions, conversions: filteredRefs.length, chartData, tableData }
  }, [referrals, logs, period])

  if (loading)
    return (
      <div className="p-8 opacity-50 flex items-center justify-center">
        Carregando relatórios...
      </div>
    )

  return (
    <div className="space-y-8 pb-10 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
            Relatório de Comissões
          </h1>
          <p className="text-slate-500">Acompanhe o total de vendas e comissões geradas.</p>
        </div>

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
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-subtle">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Total em Vendas</p>
                <h3 className="text-3xl font-bold text-slate-800">
                  {formatCurrency(filteredData.totalSales)}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-500">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-subtle">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Comissões Geradas</p>
                <h3 className="text-3xl font-bold text-slate-800">
                  {formatCurrency(filteredData.totalCommissions)}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-subtle">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Conversões</p>
                <h3 className="text-3xl font-bold text-slate-800">{filteredData.conversions}</h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-500">
                <Users className="w-6 h-6" />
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
                <ChartTooltip cursor={{ fill: 'transparent' }} content={<ChartTooltipContent />} />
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
          <CardDescription>Lista de todas as indicações convertidas no período.</CardDescription>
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
                  <TableCell className="text-right font-bold text-emerald-600">
                    {formatCurrency(row.commission)}
                  </TableCell>
                </TableRow>
              ))}
              {filteredData.tableData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                    Nenhuma conversão encontrada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
