import { useEffect, useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { getReferrals } from '@/services/referrals'
import { getCustomers } from '@/services/customers'
import { useRealtime } from '@/hooks/use-realtime'
import { RecordModel } from 'pocketbase'
import pb from '@/lib/pocketbase/client'
import { Link } from 'react-router-dom'
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Cell } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { ArrowUpRight, CheckCircle2, Mail, Users, Trophy, DollarSign, Tag } from 'lucide-react'
import { PieChart, Pie, Legend } from 'recharts'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { useDateFilter } from '@/hooks/use-date-filter'

export default function Dashboard() {
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const [customers, setCustomers] = useState<RecordModel[]>([])
  const [logs, setLogs] = useState<RecordModel[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = async () => {
    try {
      const [refsData, custData, logsData] = await Promise.all([
        getReferrals(),
        getCustomers(),
        pb.collection('activity_logs').getFullList({ filter: `action="Referral Converted"` }),
      ])
      setReferrals(refsData)
      setCustomers(custData)
      setLogs(logsData)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('referrals', () => loadData())
  useRealtime('customers', () => loadData())

  const {
    dateFilter,
    setDateFilter,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    isDateInRange,
  } = useDateFilter()

  const stats = useMemo(() => {
    const filteredCustomers = customers.filter((c) => isDateInRange(c.created))
    const filteredReferrals = referrals.filter((r) => isDateInRange(r.created))
    const filteredLogs = logs.filter((l) => isDateInRange(l.created))

    const totalCustomers = filteredCustomers.length
    const totalInvitesSent = filteredCustomers.filter(
      (c) => c.invite_status === 'manual' || c.invite_status === 'automatic' || c.email_sent,
    ).length
    const totalReferrals = filteredReferrals.length
    const converted = filteredReferrals.filter((r) => r.status === 'converted').length
    const pending = filteredReferrals.filter((r) => r.status === 'pending').length
    const lost = filteredReferrals.filter((r) => r.status === 'lost').length

    const conversionRate = totalReferrals > 0 ? (converted / totalReferrals) * 100 : 0

    const performanceData = [
      { status: 'Convertidos', count: converted, fill: '#2DD4BF' },
      { status: 'Pendentes', count: pending, fill: '#FB923C' },
      { status: 'Perdidos', count: lost, fill: '#EF4444' },
    ]

    const funnelData = [
      { stage: 'Convites', count: totalInvitesSent, fill: '#3b82f6' },
      { stage: 'Leads', count: totalReferrals, fill: '#8b5cf6' },
      { stage: 'Convertidos', count: converted, fill: '#10b981' },
    ]

    const referrerStats: Record<
      string,
      { id: string; name: string; email: string; conversions: number; totalValue: number }
    > = {}

    filteredReferrals.forEach((r) => {
      if (r.status === 'converted') {
        if (!referrerStats[r.referrer_id]) {
          const customer = customers.find((c) => c.id === r.referrer_id)
          referrerStats[r.referrer_id] = {
            id: r.referrer_id,
            name: customer?.name || 'Cliente Desconhecido',
            email: customer?.email || '',
            conversions: 0,
            totalValue: 0,
          }
        }
        referrerStats[r.referrer_id].conversions += 1
        referrerStats[r.referrer_id].totalValue += r.conversion_value || 0
      }
    })

    const topReferrers = Object.values(referrerStats)
      .sort((a, b) => b.totalValue - a.totalValue || b.conversions - a.conversions)
      .slice(0, 5)

    const monthlyDataMap = new Map<
      string,
      { month: string; monthKey: string; vendas: number; comissoesPagas: number }
    >()
    const rewardMap = new Map<string, number>()
    filteredLogs.forEach((log) => {
      if (log.details?.referral_id && typeof log.details?.reward === 'number') {
        rewardMap.set(log.details.referral_id, log.details.reward)
      }
    })

    filteredReferrals.forEach((r) => {
      if (r.status === 'converted') {
        const d = new Date(r.updated)
        const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        const monthLabel = d.toLocaleString('pt-BR', { month: 'short', year: 'numeric' })

        const existing = monthlyDataMap.get(monthKey) || {
          month: monthLabel,
          monthKey,
          vendas: 0,
          comissoesPagas: 0,
        }

        existing.vendas += r.conversion_value || 0
        if (r.commission_status === 'paid') {
          existing.comissoesPagas += rewardMap.get(r.id) || 0
        }

        monthlyDataMap.set(monthKey, existing)
      }
    })

    const monthlyPerformance = Array.from(monthlyDataMap.values())
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
      .slice(-12)

    let totalPendingCommissions = 0
    const categoryStats: Record<string, { value: number; count: number }> = {}

    filteredReferrals.forEach((r) => {
      if (r.status === 'converted') {
        const comm = rewardMap.get(r.id) || 0
        if (r.commission_status !== 'paid') {
          totalPendingCommissions += comm
        }

        const customer = customers.find((c) => c.id === r.referrer_id)
        const cat = customer?.category || 'Sem Categoria'
        if (!categoryStats[cat]) categoryStats[cat] = { value: 0, count: 0 }
        categoryStats[cat].value += r.conversion_value || 0
        categoryStats[cat].count += 1
      }
    })

    const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b']
    const categoryData = Object.entries(categoryStats)
      .map(([name, data], i) => ({
        name,
        value: data.value,
        count: data.count,
        fill: COLORS[i % COLORS.length],
      }))
      .sort((a, b) => b.value - a.value)

    return {
      totalCustomers,
      totalInvitesSent,
      totalReferrals,
      conversionRate,
      performanceData,
      funnelData,
      topReferrers,
      monthlyPerformance,
      totalPendingCommissions,
      categoryData,
    }
  }, [referrals, customers, logs, isDateInRange])

  if (loading)
    return (
      <div className="p-8 opacity-50 flex items-center justify-center">Carregando métricas...</div>
    )

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-fade-in-up">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Dashboard</h1>
          <p className="text-slate-500">Visão geral do desempenho do seu programa de indicações.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="w-[180px] h-10 bg-white shadow-sm">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todo o período</SelectItem>
              <SelectItem value="current_month">Mês Atual</SelectItem>
              <SelectItem value="last_3_months">Últimos 3 Meses</SelectItem>
              <SelectItem value="custom">Personalizado</SelectItem>
            </SelectContent>
          </Select>
          {dateFilter === 'custom' && (
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="w-[140px] h-10 shadow-sm"
              />
              <span className="text-slate-500 text-sm">até</span>
              <Input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="w-[140px] h-10 shadow-sm"
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        <Card
          className="border-0 shadow-subtle animate-slide-up"
          style={{ animationDelay: '0.1s' }}
        >
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Total Clientes</p>
                <h3 className="text-4xl font-bold text-slate-800">{stats.totalCustomers}</h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-500">
                <Users className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="border-0 shadow-subtle animate-slide-up"
          style={{ animationDelay: '0.2s' }}
        >
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Convites Enviados</p>
                <h3 className="text-4xl font-bold text-slate-800">{stats.totalInvitesSent}</h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-500">
                <Mail className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="border-0 shadow-subtle animate-slide-up"
          style={{ animationDelay: '0.3s' }}
        >
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Total Indicações</p>
                <h3 className="text-4xl font-bold text-slate-800">{stats.totalReferrals}</h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-500">
                <ArrowUpRight className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="border-0 shadow-subtle animate-slide-up"
          style={{ animationDelay: '0.4s' }}
        >
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Conversão Geral</p>
                <h3 className="text-4xl font-bold text-slate-800">
                  {stats.conversionRate.toFixed(1)}%
                </h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="border-0 shadow-subtle animate-slide-up"
          style={{ animationDelay: '0.45s' }}
        >
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Provisão (A Pagar)</p>
                <h3 className="text-3xl font-bold text-slate-800">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(stats.totalPendingCommissions)}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          className="border-0 shadow-elevation animate-slide-up"
          style={{ animationDelay: '0.5s' }}
        >
          <CardHeader>
            <CardTitle className="text-xl">Performance de Indicações</CardTitle>
            <CardDescription>Status atual de todas as indicações geradas.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                converted: { label: 'Convertidos', color: '#2DD4BF' },
                pending: { label: 'Pendentes', color: '#FB923C' },
                lost: { label: 'Perdidos', color: '#EF4444' },
              }}
              className="h-[300px] w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.performanceData}
                  margin={{ top: 20, right: 0, left: -20, bottom: 0 }}
                >
                  <XAxis
                    dataKey="status"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 13, fontWeight: 500 }}
                    dy={10}
                  />
                  <YAxis hide />
                  <ChartTooltip
                    cursor={{ fill: 'transparent' }}
                    content={<ChartTooltipContent />}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={60}>
                    {stats.performanceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card
          className="border-0 shadow-elevation animate-slide-up"
          style={{ animationDelay: '0.6s' }}
        >
          <CardHeader>
            <CardTitle className="text-xl">Funil de Conversão</CardTitle>
            <CardDescription>
              Acompanhamento da jornada: do convite ao cliente fechado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                count: { label: 'Quantidade', color: '#3b82f6' },
              }}
              className="h-[300px] w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.funnelData}
                  layout="vertical"
                  margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    dataKey="stage"
                    type="category"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748b', fontSize: 13, fontWeight: 500 }}
                    width={90}
                  />
                  <ChartTooltip
                    cursor={{ fill: 'transparent' }}
                    content={<ChartTooltipContent />}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={40}>
                    {stats.funnelData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          className="border-0 shadow-elevation animate-slide-up"
          style={{ animationDelay: '0.62s' }}
        >
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Tag className="w-5 h-5 text-purple-500" />
              Vendas por Categoria
            </CardTitle>
            <CardDescription>
              Distribuição do valor de vendas convertidas por categoria de parceiro.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats.categoryData.length === 0 ? (
              <div className="text-center py-8 text-slate-500">Nenhum dado disponível.</div>
            ) : (
              <ChartContainer
                config={Object.fromEntries(
                  stats.categoryData.map((c) => [c.name, { label: c.name, color: c.fill }]),
                )}
                className="h-[300px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Pie
                      data={stats.categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                    >
                      {stats.categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card
          className="border-0 shadow-elevation animate-slide-up"
          style={{ animationDelay: '0.65s' }}
        >
          <CardHeader>
            <CardTitle className="text-xl">Vendas vs Comissões Pagas (Mensal)</CardTitle>
            <CardDescription>
              Relação de faturamento gerado e comissões distribuídas ao longo do tempo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats.monthlyPerformance.length === 0 ? (
              <div className="text-center py-8 text-slate-500">Nenhum dado mensal disponível.</div>
            ) : (
              <ChartContainer
                config={{
                  vendas: { label: 'Vendas (R$)', color: '#3b82f6' },
                  comissoesPagas: { label: 'Comissões (R$)', color: '#10b981' },
                }}
                className="h-[300px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.monthlyPerformance}
                    margin={{ top: 20, right: 0, left: -20, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#94a3b8', fontSize: 13, fontWeight: 500 }}
                      dy={10}
                    />
                    <YAxis hide />
                    <ChartTooltip
                      cursor={{ fill: 'transparent' }}
                      content={<ChartTooltipContent />}
                    />
                    <Bar dataKey="vendas" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    <Bar
                      dataKey="comissoesPagas"
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card
          className="border-0 shadow-elevation animate-slide-up"
          style={{ animationDelay: '0.7s' }}
        >
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              Top Indicadores
            </CardTitle>
            <CardDescription>
              Os clientes que mais trouxeram conversões e valor de vendas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats.topReferrers.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                Nenhuma indicação convertida ainda.
              </div>
            ) : (
              <div className="space-y-6">
                {stats.topReferrers.map((referrer, index) => (
                  <Link
                    to={`/customers/${referrer.id}`}
                    key={referrer.id}
                    className="flex items-center justify-between hover:bg-slate-50 p-2 -mx-2 rounded-lg transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <Avatar className="h-10 w-10 border">
                          <AvatarFallback className="bg-slate-50 text-slate-700 font-medium">
                            {referrer.name.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        {index < 3 && (
                          <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-yellow-100 flex items-center justify-center border-2 border-white text-xs font-bold text-yellow-700">
                            {index + 1}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900 leading-none">
                          {referrer.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">{referrer.email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900 group-hover:text-primary transition-colors">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(referrer.totalValue)}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {referrer.conversions}{' '}
                        {referrer.conversions === 1 ? 'conversão' : 'conversões'}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
