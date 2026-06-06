import { useEffect, useState, useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { RecordModel } from 'pocketbase'
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  Trophy,
  ExternalLink,
  Clock,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'

import { getCustomer } from '@/services/customers'
import { getReferralsByCustomer } from '@/services/referrals'
import { useRealtime } from '@/hooks/use-realtime'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export default function CustomerDetails() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [customer, setCustomer] = useState<RecordModel | null>(null)
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const [logs, setLogs] = useState<RecordModel[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = async () => {
    if (!id) return
    try {
      const [custData, refsData, activityLogs] = await Promise.all([
        getCustomer(id),
        getReferralsByCustomer(id),
        pb
          .collection('activity_logs')
          .getFullList({ filter: `action="Referral Converted"`, sort: '-created' }),
      ])
      setCustomer(custData)
      setReferrals(refsData)
      setLogs(activityLogs)
    } catch (error) {
      console.error(error)
      navigate('/')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  useRealtime('customers', (e) => {
    if (e.record.id === id) loadData()
  })
  useRealtime('referrals', () => loadData())

  const stats = useMemo(() => {
    const total = referrals.length
    const converted = referrals.filter((r) => r.status === 'converted')
    const pending = referrals.filter((r) => r.status === 'pending')
    const lost = referrals.filter((r) => r.status === 'lost')

    const rewardMap = new Map<string, number>()
    logs.forEach((log) => {
      if (log.details?.referral_id && typeof log.details?.reward === 'number') {
        rewardMap.set(log.details.referral_id, log.details.reward)
      }
    })

    const totalValue = converted.reduce((sum, r) => sum + (r.conversion_value || 0), 0)
    const totalCommissions = converted.reduce((sum, r) => sum + (rewardMap.get(r.id) || 0), 0)
    const paidCommissions = converted.reduce(
      (sum, r) => sum + (r.commission_status === 'paid' ? rewardMap.get(r.id) || 0 : 0),
      0,
    )
    const pendingCommissions = totalCommissions - paidCommissions

    return {
      total,
      converted: converted.length,
      pending: pending.length,
      lost: lost.length,
      totalValue,
      totalCommissions,
      paidCommissions,
      pendingCommissions,
      rewardMap,
    }
  }, [referrals, logs])

  if (loading) {
    return (
      <div className="p-8 opacity-50 flex items-center justify-center">Carregando detalhes...</div>
    )
  }

  if (!customer) return null

  return (
    <div className="space-y-8 pb-10">
      <div className="flex items-center gap-4 animate-fade-in-up">
        <Button variant="outline" size="icon" asChild>
          <Link to="/">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
            Detalhes do Indicador
          </h1>
          <p className="text-slate-500">
            Histórico de indicações, conversões e comissões de {customer.name}
          </p>
        </div>
      </div>

      <Card className="border-0 shadow-subtle animate-slide-up">
        <CardContent className="p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border">
                <AvatarFallback className="bg-slate-50 text-slate-700 text-xl font-medium">
                  {customer.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{customer.name}</h2>
                <p className="text-slate-500">
                  {customer.email} {customer.phone && `• ${customer.phone}`}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-slate-500 mb-1">Código de Indicação</p>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="font-mono text-base px-3 py-1">
                  {customer.referral_code}
                </Badge>
                <Button variant="ghost" size="icon" asChild>
                  <a
                    href={`/ref/${customer.referral_code}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Abrir página de indicação"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card
          className="border-0 shadow-subtle animate-slide-up"
          style={{ animationDelay: '0.1s' }}
        >
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Total de Indicações</p>
                <h3 className="text-3xl font-bold text-slate-800">{stats.total}</h3>
                <p className="text-sm text-slate-400 mt-1">{stats.converted} convertidas</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500">
                <ArrowUpRight className="w-5 h-5" />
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
                <p className="text-sm font-medium text-slate-500 mb-1">Total em Vendas</p>
                <h3 className="text-2xl font-bold text-slate-800">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    stats.totalValue,
                  )}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-xl bg-yellow-50 flex items-center justify-center text-yellow-500">
                <Trophy className="w-5 h-5" />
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
                <p className="text-sm font-medium text-slate-500 mb-1">Comissões a Pagar</p>
                <h3 className="text-2xl font-bold text-slate-800">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    stats.pendingCommissions,
                  )}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-500">
                <Clock className="w-5 h-5" />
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
                <p className="text-sm font-medium text-slate-500 mb-1">Comissões Pagas</p>
                <h3 className="text-2xl font-bold text-slate-800">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    stats.paidCommissions,
                  )}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card
        className="border-0 shadow-elevation animate-slide-up"
        style={{ animationDelay: '0.5s' }}
      >
        <CardHeader>
          <CardTitle>Histórico de Indicações</CardTitle>
          <CardDescription>
            Todas as indicações feitas por este cliente e seus respectivos status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {referrals.length === 0 ? (
            <div className="text-center py-8 text-slate-500">Nenhuma indicação registrada.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Indicado</TableHead>
                  <TableHead>Status da Indicação</TableHead>
                  <TableHead className="text-right">Valor Venda</TableHead>
                  <TableHead className="text-right">Comissão</TableHead>
                  <TableHead className="text-center">Status Comissão</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referrals.map((r) => {
                  const commVal = stats.rewardMap.get(r.id) || 0
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="text-slate-500 whitespace-nowrap">
                        {new Date(r.created).toLocaleDateString('pt-BR')}
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{r.referred_name}</p>
                        <p className="text-xs text-slate-500">
                          {r.referred_email} {r.referred_phone && `• ${r.referred_phone}`}
                        </p>
                      </TableCell>
                      <TableCell>
                        {r.status === 'pending' && (
                          <Badge
                            variant="outline"
                            className="bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-50"
                          >
                            Pendente
                          </Badge>
                        )}
                        {r.status === 'converted' && (
                          <Badge
                            variant="outline"
                            className="bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                          >
                            Convertido
                          </Badge>
                        )}
                        {r.status === 'lost' && (
                          <Badge
                            variant="outline"
                            className="bg-red-50 text-red-600 border-red-200 hover:bg-red-50"
                          >
                            Perdido
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {r.conversion_value
                          ? new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                            }).format(r.conversion_value)
                          : '-'}
                      </TableCell>
                      <TableCell className="text-right text-slate-700">
                        {r.status === 'converted'
                          ? new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                            }).format(commVal)
                          : '-'}
                      </TableCell>
                      <TableCell className="text-center">
                        {r.status === 'converted' ? (
                          <Badge
                            variant="outline"
                            className={
                              r.commission_status === 'paid'
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                : 'bg-orange-50 text-orange-600 border-orange-200'
                            }
                          >
                            {r.commission_status === 'paid' ? 'Pago' : 'Pendente'}
                          </Badge>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
