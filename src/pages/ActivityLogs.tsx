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
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Download } from 'lucide-react'
import { exportToCSV } from '@/lib/utils'

export default function ActivityLogs() {
  const [logs, setLogs] = useState<RecordModel[]>([])

  useEffect(() => {
    getActivityLogs().then(setLogs)
  }, [])

  const handleExport = () => {
    const rows = logs.map((l) => ({
      Data: format(new Date(l.created), 'dd/MM/yyyy HH:mm:ss'),
      Ação: l.action,
      Categoria: l.category,
      Operador: l.expand?.operator_id?.name || '-',
      Detalhes: JSON.stringify(l.details),
    }))
    exportToCSV('activity_logs.csv', rows)
  }

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Logs de Atividade</h1>
          <p className="text-slate-500 text-sm">
            Acompanhe as ações realizadas no sistema e mantenha a auditoria.
          </p>
        </div>
        <Button onClick={handleExport} variant="outline" className="shadow-sm bg-white">
          <Download className="w-4 h-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      <Card className="shadow-subtle border-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="w-[180px]">Data/Hora</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Operador</TableHead>
                <TableHead className="hidden md:table-cell">Detalhes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-sm font-medium text-slate-600">
                    {format(new Date(log.created), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                  </TableCell>
                  <TableCell className="text-sm text-slate-800 font-semibold">
                    {log.action}
                  </TableCell>
                  <TableCell className="text-xs uppercase text-slate-500 font-medium tracking-wider">
                    {log.category}
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">
                    {log.expand?.operator_id?.name || '-'}
                  </TableCell>
                  <TableCell className="text-xs text-slate-400 font-mono hidden md:table-cell max-w-xs truncate">
                    {JSON.stringify(log.details)}
                  </TableCell>
                </TableRow>
              ))}
              {logs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-slate-500">
                    Nenhum log de atividade registrado.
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
