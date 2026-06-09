import { useEffect, useState } from 'react'
import { getActivityLogs } from '@/services/activity_logs'
import { RecordModel } from 'pocketbase'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Mail, CheckCircle2, XCircle, Search, X } from 'lucide-react'

export default function NotificationLogs() {
  const [logs, setLogs] = useState<RecordModel[]>([])
  const [search, setSearch] = useState('')
  const [filteredLogs, setFilteredLogs] = useState<RecordModel[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getActivityLogs({ category: 'system' })
      .then((data) => {
        const emails = data.filter(
          (log) =>
            log.action.toLowerCase().includes('email') ||
            log.action.toLowerCase().includes('notificação') ||
            log.action.toLowerCase().includes('aviso') ||
            log.action.includes('welcome_email_sent') ||
            log.action.includes('referrer_notification_sent'),
        )
        setLogs(emails)
        setFilteredLogs(emails)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!search) {
      setFilteredLogs(logs)
    } else {
      const term = search.toLowerCase()
      setFilteredLogs(
        logs.filter(
          (log) =>
            log.action.toLowerCase().includes(term) ||
            JSON.stringify(log.details).toLowerCase().includes(term),
        ),
      )
    }
  }, [search, logs])

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Mail className="w-6 h-6 text-primary" />
            Histórico de Notificações
          </h1>
          <p className="text-slate-500 text-sm">
            Acompanhe os envios automáticos de e-mails para parceiros e verifique o status de
            entrega.
          </p>
        </div>
      </div>

      <div className="flex bg-white p-4 rounded-lg shadow-sm border border-slate-100">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por assunto, destinatário ou status..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-slate-50 border-slate-200"
          />
        </div>
        {search && (
          <Button
            variant="ghost"
            onClick={() => setSearch('')}
            className="ml-2 px-3 text-slate-500 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <Card className="shadow-subtle border-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="w-[180px]">Data/Hora</TableHead>
                <TableHead>Destinatário</TableHead>
                <TableHead>Ação / Assunto</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10 text-slate-500">
                    Carregando notificações...
                  </TableCell>
                </TableRow>
              ) : filteredLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10 text-slate-500">
                    Nenhuma notificação encontrada no histórico.
                  </TableCell>
                </TableRow>
              ) : (
                filteredLogs.map((log) => {
                  const isSuccess =
                    !log.details?.error && !log.action.toLowerCase().includes('falha')
                  const recipient = log.details?.recipient || log.details?.email || 'N/A'
                  const subject = log.details?.subject || log.action

                  return (
                    <TableRow key={log.id}>
                      <TableCell className="text-sm font-medium text-slate-600">
                        {format(new Date(log.created), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                      </TableCell>
                      <TableCell className="text-sm text-slate-800">{recipient}</TableCell>
                      <TableCell className="text-sm text-slate-600 font-medium">
                        {subject}
                      </TableCell>
                      <TableCell>
                        {isSuccess ? (
                          <span className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full text-xs font-medium w-fit">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Enviado
                          </span>
                        ) : (
                          <span
                            className="flex items-center gap-1.5 text-red-600 bg-red-50 px-2.5 py-1 rounded-full text-xs font-medium w-fit"
                            title={log.details?.error}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Falha
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
