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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Download, Search, X } from 'lucide-react'
import { exportToCSV } from '@/lib/utils'

export default function ActivityLogs() {
  const [logs, setLogs] = useState<RecordModel[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    getActivityLogs({
      search: debouncedSearch,
      category,
      startDate: dateFrom || undefined,
      endDate: dateTo || undefined,
    })
      .then(setLogs)
      .catch(console.error)
  }, [debouncedSearch, category, dateFrom, dateTo])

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

  const handleClearFilters = () => {
    setSearch('')
    setCategory('all')
    setDateFrom('')
    setDateTo('')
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

      <div className="flex flex-col md:flex-row gap-3 bg-white p-4 rounded-lg shadow-sm border border-slate-100">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por ação, operador ou indicador..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-slate-50 border-slate-200"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full md:w-[160px] bg-slate-50 border-slate-200">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as Categorias</SelectItem>
            <SelectItem value="customer">Cliente</SelectItem>
            <SelectItem value="system">Sistema</SelectItem>
            <SelectItem value="auth">Autenticação</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full md:w-[140px] bg-slate-50 border-slate-200"
          />
          <span className="text-slate-400 text-sm">até</span>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full md:w-[140px] bg-slate-50 border-slate-200"
          />
        </div>
        {(search || category !== 'all' || dateFrom || dateTo) && (
          <Button
            variant="ghost"
            onClick={handleClearFilters}
            className="px-3 text-slate-500 hover:text-slate-800"
          >
            <X className="h-4 w-4 md:mr-2" />
            <span className="hidden md:inline">Limpar</span>
          </Button>
        )}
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
                    {log.category === 'customer'
                      ? 'Cliente'
                      : log.category === 'system'
                        ? 'Sistema'
                        : log.category === 'auth'
                          ? 'Auth'
                          : log.category}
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
                    Nenhum log de atividade encontrado para os filtros aplicados.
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
