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
  History,
  MoreHorizontal,
  FileText,
  Mail,
  MessageCircle,
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import pb from '@/lib/pocketbase/client'

import { getCustomer } from '@/services/customers'
import { getReferralsByCustomer, updateReferralCommissionStatus } from '@/services/referrals'
import { useRealtime } from '@/hooks/use-realtime'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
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
      const custData = await getCustomer(id)
      const refsData = await getReferralsByCustomer(id)

      let activityLogs: RecordModel[] = []
      if (refsData.length > 0) {
        // Chunking the filter to avoid URL too long just in case
        const chunks = []
        for (let i = 0; i < refsData.length; i += 30) {
          chunks.push(refsData.slice(i, i + 30))
        }

        for (const chunk of chunks) {
          const filterStr = chunk.map((r) => `details.referral_id="${r.id}"`).join(' || ')
          const logs = await pb.collection('activity_logs').getFullList({
            filter: filterStr,
            sort: '-created',
            expand: 'operator_id',
          })
          activityLogs = [...activityLogs, ...logs]
        }

        // Sort all descending
        activityLogs.sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime())
      }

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
      if (
        log.action === 'Referral Converted' &&
        log.details?.referral_id &&
        typeof log.details?.reward === 'number'
      ) {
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

  const handleUpdateStatus = async (refId: string, status: string) => {
    try {
      await updateReferralCommissionStatus(refId, status)
      toast.success(
        status === 'paid' ? 'Comissão marcada como paga' : 'Comissão marcada como pendente',
      )
      loadData()
    } catch (error) {
      toast.error('Erro ao atualizar status da comissão')
    }
  }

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
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-slate-900">{customer.name}</h2>
                  {customer.category && (
                    <Badge variant="outline" className="text-xs bg-slate-50">
                      {customer.category}
                    </Badge>
                  )}
                </div>
                <p className="text-slate-500 mt-1">
                  {customer.email} {customer.phone && `• ${customer.phone}`}
                </p>
                {customer.indicated_company && (
                  <p className="text-sm text-slate-600 mt-1">
                    <span className="font-medium text-slate-700">Empresa/Produto indicado:</span>{' '}
                    {customer.indicated_company}
                  </p>
                )}
                <div className="flex items-center gap-4 mt-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Mail className="w-3.5 h-3.5" />
                    <span>
                      Email:{' '}
                      {customer.pref_email ? (
                        <span className="text-emerald-600 font-medium">Ativo</span>
                      ) : (
                        <span className="text-slate-400">Inativo</span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>
                      WhatsApp:{' '}
                      {customer.pref_whatsapp ? (
                        <span className="text-emerald-600 font-medium">Ativo</span>
                      ) : (
                        <span className="text-slate-400">Inativo</span>
                      )}
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  {customer.document_file ? (
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={pb.files.getURL(customer, customer.document_file)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <FileText className="w-4 h-4 mr-2" /> Ver Documento de ID
                      </a>
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                      <FileText className="w-4 h-4" />
                      <span>Documento não fornecido</span>
                    </div>
                  )}
                </div>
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
                  <TableHead className="text-center">Nota Fiscal</TableHead>
                  <TableHead className="text-center">Avaliação</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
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
                        <div className="flex flex-col items-center gap-1">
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
                          {r.receipt_file && (
                            <a
                              href={pb.files.getURL(r, r.receipt_file)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] font-medium text-blue-600 hover:underline"
                            >
                              Ver Anexo
                            </a>
                          )}
                          {!r.receipt_file && r.receipt_url && (
                            <a
                              href={r.receipt_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] font-medium text-blue-600 hover:underline"
                            >
                              Ver Link
                            </a>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {r.invoice_file ? (
                          <a
                            href={pb.files.getURL(r, r.invoice_file)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-medium text-purple-600 hover:underline bg-purple-50 px-2 py-1 rounded inline-block"
                          >
                            Ver NF
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {r.evaluation_rating ? (
                          <div className="flex flex-col items-center text-center max-w-[150px] mx-auto">
                            <span className="text-sm font-semibold text-yellow-500 flex items-center">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <span
                                  key={i}
                                  className={
                                    i < (r.evaluation_rating as number)
                                      ? 'text-yellow-500'
                                      : 'text-slate-200'
                                  }
                                >
                                  ★
                                </span>
                              ))}
                            </span>
                            {r.evaluation_comment && (
                              <span
                                className="text-xs text-slate-500 truncate w-full mt-1"
                                title={r.evaluation_comment}
                              >
                                "{r.evaluation_comment}"
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Sem avaliação</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {r.status === 'converted' && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => openPaymentModal(r.id)}
                                disabled={r.commission_status === 'paid'}
                              >
                                <CheckCircle2 className="w-4 h-4 mr-2" /> Registrar Pagamento
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleUpdateStatus(r.id, 'pending')}
                                disabled={r.commission_status === 'pending' || !r.commission_status}
                              >
                                <AlertCircle className="w-4 h-4 mr-2" /> Marcar como Pendente
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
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

      <Card
        className="border-0 shadow-elevation animate-slide-up"
        style={{ animationDelay: '0.6s' }}
      >
        <CardHeader>
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-slate-500" />
            <CardTitle>Log de Pagamentos e Alterações</CardTitle>
          </div>
          <CardDescription>
            Histórico de auditoria das mudanças de status de comissões.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
            {logs.filter((l) => l.action === 'Comissão Paga' || l.action === 'Comissão Pendente')
              .length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                Nenhum log de pagamento registrado.
              </div>
            ) : (
              logs
                .filter((l) => l.action === 'Comissão Paga' || l.action === 'Comissão Pendente')
                .map((log) => {
                  const isPaid = log.action === 'Comissão Paga'
                  const ref = referrals.find((r) => r.id === log.details?.referral_id)

                  return (
                    <div key={log.id} className="relative flex items-start gap-4 group">
                      <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-white shrink-0 shadow-sm z-10 transition-transform group-hover:scale-110">
                        {isPaid ? (
                          <div className="w-full h-full rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                        ) : (
                          <div className="w-full h-full rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                            <Clock className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 p-4 rounded-xl border border-slate-100 bg-white shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                          <div className="font-bold text-slate-800">{log.action}</div>
                          <time className="font-mono text-xs font-medium text-slate-400">
                            {format(new Date(log.created), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                          </time>
                        </div>
                        <div className="text-sm text-slate-600 mt-2">
                          <p>
                            Indicação:{' '}
                            <span className="font-medium">
                              {ref?.referred_name || 'Desconhecido'}
                            </span>
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Operador: {log.expand?.operator_id?.name || 'Sistema'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })
            )}
          </div>
        </CardContent>
      </Card>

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
