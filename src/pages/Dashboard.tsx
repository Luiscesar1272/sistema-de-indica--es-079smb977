import { useEffect, useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { getReferrals } from '@/services/referrals'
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
import { ArrowUpRight, CheckCircle2, Clock, DollarSign, Users, Flag } from 'lucide-react'

export default function Dashboard() {
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = async () => {
    try {
      const data = await getReferrals()
      setReferrals(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('referrals', () => {
    loadData()
  })

  const stats = useMemo(() => {
    const total = referrals.length
    const converted = referrals.filter((r) => r.status === 'converted').length
    const pending = referrals.filter((r) => r.status === 'pending').length
    const conversionRate = total > 0 ? (converted / total) * 100 : 0
    const totalValue = referrals.reduce((acc, r) => acc + (r.conversion_value || 0), 0)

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

    return { total, converted, pending, conversionRate, totalValue, monthlyData, pieData }
  }, [referrals])

  if (loading) return <div className="p-8 opacity-50">Carregando métricas...</div>

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-2 animate-fade-in">
        <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Dashboard</h1>
        <p className="text-slate-500">Resumo da performance do programa de indicações.</p>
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
                12%
              </span>
              <span className="text-slate-400 ml-2">vs mês anterior</span>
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
                <ArrowUpRight className="w-4 h-4 mr-1" />
                5.4%
              </span>
              <span className="text-slate-400 ml-2">vs mês anterior</span>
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
                <p className="text-sm font-medium text-slate-500 mb-1">Valor Gerado (ROI)</p>
                <h3 className="text-4xl font-bold text-slate-800">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    stats.totalValue,
                  )}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-emerald-500 flex items-center font-medium">
                <ArrowUpRight className="w-4 h-4 mr-1" />
                28%
              </span>
              <span className="text-slate-400 ml-2">vs mês anterior</span>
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
            <CardTitle className="text-xl">Status Geral</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-center">
            <div className="h-[200px] w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.pieData}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {stats.pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <ChartTooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: 'none',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                <span className="text-3xl font-bold text-slate-800">{stats.total}</span>
                <span className="text-xs text-slate-400">Indicações</span>
              </div>
            </div>
            <div className="flex gap-6 mt-4 w-full justify-center">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary" />
                <span className="text-sm text-slate-600 font-medium">
                  Convertidos <span className="text-slate-400 ml-1">({stats.converted})</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-secondary" />
                <span className="text-sm text-slate-600 font-medium">
                  Pendentes <span className="text-slate-400 ml-1">({stats.pending})</span>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
