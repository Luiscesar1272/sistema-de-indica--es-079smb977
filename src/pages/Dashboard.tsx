import { useEffect, useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { getReferrals } from '@/services/referrals'
import { getCustomers } from '@/services/customers'
import { useRealtime } from '@/hooks/use-realtime'
import { RecordModel } from 'pocketbase'
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  Cell,
  PieChart,
  Pie,
} from 'recharts'
import { ArrowUpRight, CheckCircle2, DollarSign, Users, Trophy } from 'lucide-react'

export default function Dashboard() {
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const [customers, setCustomers] = useState<RecordModel[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = async () => {
    try {
      const [refsData, custData] = await Promise.all([getReferrals(), getCustomers()])
      setReferrals(refsData)
      setCustomers(custData)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('referrals', () => loadData())
  useRealtime('customers', () => loadData())

  const stats = useMemo(() => {
    const total = referrals.length
    const converted = referrals.filter((r) => r.status === 'converted').length
    const pending = referrals.filter((r) => r.status === 'pending').length
    const conversionRate = total > 0 ? (converted / total) * 100 : 0
    const totalValue = referrals.reduce((acc, r) => acc + (r.conversion_value || 0), 0)
    const totalRewards = customers.reduce((acc, c) => acc + (c.total_rewards || 0), 0)
    const programRoi = totalValue - totalRewards

    const monthlyDataMap: Record<string, number> = {}
    referrals.forEach((r) => {
      if (r.status === 'converted' && r.conversion_value) {
        const month = new Date(r.updated).toLocaleString('default', { month: 'short' })
        monthlyDataMap[month] = (monthlyDataMap[month] || 0) + r.conversion_value
      }
    })
    const monthlyData = Object.entries(monthlyDataMap).map(([name, total]) => ({ name, total }))

    const pieData = [
      { name: 'Convertidos', value: converted, color: '#2DD4BF' },
      { name: 'Pendentes', value: pending, color: '#FB923C' },
    ]

    const counts: Record<string, { name: string; count: number; avatar: string }> = {}
    referrals.forEach((r) => {
      if (r.status === 'converted' && r.expand?.referrer_id) {
        const refId = r.expand.referrer_id.id
        if (!counts[refId]) {
          counts[refId] = {
            name: r.expand.referrer_id.name,
            count: 0,
            avatar: r.expand.referrer_id.id,
          }
        }
        counts[refId].count++
      }
    })
    const topReferrers = Object.values(counts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    return {
      total,
      converted,
      pending,
      conversionRate,
      totalValue,
      totalRewards,
      programRoi,
      monthlyData,
      pieData,
      topReferrers,
    }
  }, [referrals, customers])

  if (loading)
    return (
      <div className="p-8 opacity-50 flex items-center justify-center">Carregando métricas...</div>
    )

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-2 animate-fade-in-up">
        <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Dashboard</h1>
        <p className="text-slate-500">Resumo da performance do programa de indicações e ROI.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card
          className="border-0 shadow-subtle animate-slide-up"
          style={{ animationDelay: '0.1s' }}
        >
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Total de Indicações</p>
                <h3 className="text-4xl font-bold text-slate-800">{stats.total}</h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-500">
                <Users className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-emerald-500 flex items-center font-medium">
                <ArrowUpRight className="w-4 h-4 mr-1" />
                {stats.pending} pendentes
              </span>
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
                <p className="text-sm font-medium text-slate-500 mb-1">Taxa de Conversão</p>
                <h3 className="text-4xl font-bold text-slate-800">
                  {stats.conversionRate.toFixed(1)}%
                </h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-emerald-500 flex items-center font-medium">
                {stats.converted} convertidas
              </span>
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
                <p className="text-sm font-medium text-slate-500 mb-1">Program ROI</p>
                <h3 className="text-4xl font-bold text-slate-800">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    stats.programRoi,
                  )}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex flex-col text-xs text-slate-400 gap-1">
              <span>
                Gerado:{' '}
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                  stats.totalValue,
                )}
              </span>
              <span>
                Recompensas:{' '}
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                  stats.totalRewards,
                )}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          className="lg:col-span-2 border-0 shadow-elevation animate-slide-up"
          style={{ animationDelay: '0.4s' }}
        >
          <CardHeader>
            <CardTitle className="text-xl">Receita por Indicações</CardTitle>
            <CardDescription>
              Volume financeiro gerado pelas conversões nos últimos meses.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] mt-4 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={
                    stats.monthlyData.length ? stats.monthlyData : [{ name: 'Sem dados', total: 0 }]
                  }
                >
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis hide />
                  <ChartTooltip
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: 'none',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                    }}
                    formatter={(value: number) =>
                      new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                        value,
                      )
                    }
                  />
                  <Bar dataKey="total" radius={[6, 6, 6, 6]}>
                    {stats.monthlyData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={index === stats.monthlyData.length - 1 ? '#2DD4BF' : '#ccfbf1'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card
          className="border-0 shadow-subtle flex flex-col animate-slide-up"
          style={{ animationDelay: '0.5s' }}
        >
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              Top Referrers
            </CardTitle>
            <CardDescription>Clientes com mais indicações convertidas.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            <div className="space-y-6 mt-2">
              {stats.topReferrers.map((referrer, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden">
                      <img
                        src={`https://img.usecurling.com/ppl/thumbnail?seed=${referrer.avatar}`}
                        alt={referrer.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{referrer.name}</p>
                      <p className="text-xs text-slate-500">{referrer.count} conversões</p>
                    </div>
                  </div>
                  <div className="text-lg font-bold text-slate-700">#{idx + 1}</div>
                </div>
              ))}
              {stats.topReferrers.length === 0 && (
                <div className="text-center text-slate-400 py-6 text-sm">
                  Nenhum dado suficiente.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
