import { useEffect, useState, useMemo } from 'react'
import { getCustomers, createCustomer, sendInvite, updateCustomer } from '@/services/customers'
import { getReferrals } from '@/services/referrals'
import { RecordModel } from 'pocketbase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useRealtime } from '@/hooks/use-realtime'
import { Copy, Eye, Mail, Edit, Search, Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { exportToCSV } from '@/lib/utils'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDateFilter } from '@/hooks/use-date-filter'
import { CustomersAudit } from '@/components/CustomersAudit'
import { CustomersAlerts } from '@/components/CustomersAlerts'

export default function Customers() {
  const [customers, setCustomers] = useState<RecordModel[]>([])
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const [open, setOpen] = useState(false)

  const {
    dateFilter,
    setDateFilter,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    isDateInRange,
  } = useDateFilter()

  const [exportModalOpen, setExportModalOpen] = useState(false)
  const [exportFields, setExportFields] = useState({
    name: true,
    email: true,
    phone: true,
    referral_code: true,
    total_rewards: true,
    category: true,
    last_purchase_date: true,
    invite_status: true,
  })

  const exportFieldLabels: Record<string, string> = {
    name: 'Nome',
    email: 'Email',
    phone: 'Telefone',
    referral_code: 'Código Indicação',
    total_rewards: 'Recompensas',
    category: 'Categoria',
    last_purchase_date: 'Última Compra',
    invite_status: 'Status Convite',
  }

  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    last_purchase_date: '',
    category: '',
  })
  const { toast } = useToast()

  const [sendingInvite, setSendingInvite] = useState<string | null>(null)
  const [confirmResendId, setConfirmResendId] = useState<string | null>(null)

  const [editOpen, setEditOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editFormData, setEditFormData] = useState({
    name: '',
    email: '',
    phone: '',
    referral_code: '',
    category: '',
  })
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})

  const loadData = async () => {
    const [customersData, referralsData] = await Promise.all([getCustomers(), getReferrals()])
    setCustomers(customersData)
    setReferrals(referralsData)
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('customers', () => loadData())
  useRealtime('referrals', () => loadData())

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const periodFilteredReferrals = useMemo(() => {
    return referrals.filter((r) => isDateInRange(r.created))
  }, [referrals, isDateInRange])

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchesDate = isDateInRange(c.created)
      const matchesSearch =
        c.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (c.email || '').toLowerCase().includes(debouncedSearch.toLowerCase())
      const cStatus = c.invite_status || (c.email_sent ? 'manual' : 'pending')
      const matchesStatus = statusFilter === 'all' || cStatus === statusFilter
      const matchesCategory =
        categoryFilter === 'all' || (c.category || 'Sem Categoria') === categoryFilter
      return matchesDate && matchesSearch && matchesStatus && matchesCategory
    })
  }, [customers, debouncedSearch, statusFilter, categoryFilter, isDateInRange])

  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>()
    customers.forEach((c) => cats.add(c.category || 'Sem Categoria'))
    return Array.from(cats).sort()
  }, [customers])

  const pendingDocsCustomers = useMemo(() => {
    return customers.filter((c) => !c.document_file)
  }, [customers])

  const pendingInvoiceReferrals = useMemo(() => {
    return referrals.filter(
      (r) => r.status === 'converted' && r.commission_status === 'pending' && !r.invoice_file,
    )
  }, [referrals])

  const lowRatingReferrals = useMemo(() => {
    return referrals.filter((r) => r.evaluation_rating && r.evaluation_rating <= 2)
  }, [referrals])

  const handleCopyLink = (code: string) => {
    navigator.clipboard.writeText(`https://sistema-de-indicacoes-7549a.goskip.app/ref/${code}`)
    toast({ title: 'Link copiado para a área de transferência!' })
  }

  const handleEdit = (customer: RecordModel) => {
    setEditingId(customer.id)
    setEditFormData({
      name: customer.name,
      email: customer.email || '',
      phone: customer.phone || '',
      referral_code: customer.referral_code || '',
      category: customer.category || '',
    })
    setEditErrors({})
    setEditOpen(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingId) return
    setEditErrors({})
    try {
      await updateCustomer(editingId, editFormData)
      toast({ title: 'Cliente atualizado com sucesso!' })
      setEditOpen(false)
    } catch (error) {
      const errs = extractFieldErrors(error)
      setEditErrors(errs)
      toast({ title: 'Erro ao atualizar cliente', variant: 'destructive' })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createCustomer({
        ...formData,
        last_purchase_date: formData.last_purchase_date
          ? new Date(formData.last_purchase_date).toISOString()
          : null,
      })
      toast({ title: 'Cliente adicionado com sucesso!' })
      setOpen(false)
      setFormData({ name: '', email: '', phone: '', last_purchase_date: '', category: '' })
    } catch (error) {
      toast({ title: 'Erro ao adicionar cliente', variant: 'destructive' })
    }
  }

  const handleSendInvite = async (id: string, hasBeenSent: boolean) => {
    if (hasBeenSent) {
      setConfirmResendId(id)
      return
    }
    await performSendInvite(id)
  }

  const performSendInvite = async (id: string) => {
    setSendingInvite(id)
    try {
      await sendInvite(id)
      toast({ title: 'Convite enviado com sucesso!' })
      loadData()
    } catch (err: any) {
      toast({
        title: 'Erro ao enviar convite',
        description: err.message || 'Falha ao enviar email',
        variant: 'destructive',
      })
    } finally {
      setSendingInvite(null)
      setConfirmResendId(null)
    }
  }

  const handleConfirmExport = () => {
    const rows = filteredCustomers.map((c) => {
      const row: Record<string, any> = {}
      if (exportFields.name) row['Nome'] = c.name
      if (exportFields.email) row['Email'] = c.email || ''
      if (exportFields.phone) row['Telefone'] = c.phone || ''
      if (exportFields.referral_code) row['Código Indicação'] = c.referral_code
      if (exportFields.total_rewards) row['Recompensas'] = c.total_rewards || 0
      if (exportFields.category) row['Categoria'] = c.category || ''
      if (exportFields.last_purchase_date)
        row['Última Compra'] = c.last_purchase_date
          ? format(new Date(c.last_purchase_date), 'dd/MM/yyyy')
          : ''

      const cStatus = c.invite_status || (c.email_sent ? 'manual' : 'pending')
      if (exportFields.invite_status) {
        row['Status Convite'] =
          cStatus === 'manual'
            ? 'Enviado Manualmente'
            : cStatus === 'automatic'
              ? 'Enviado Automaticamente'
              : 'Pendente'
      }
      return row
    })
    exportToCSV('clientes.csv', rows)
    setExportModalOpen(false)
  }

  const pieChartConfig = {
    rating1: { label: '1 Estrela', color: '#ef4444' },
    rating2: { label: '2 Estrelas', color: '#f97316' },
    rating3: { label: '3 Estrelas', color: '#eab308' },
    rating4: { label: '4 Estrelas', color: '#84cc16' },
    rating5: { label: '5 Estrelas', color: '#22c55e' },
  }

  const pieData = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    periodFilteredReferrals.forEach((r) => {
      if (r.evaluation_rating) counts[r.evaluation_rating as keyof typeof counts]++
    })
    return Object.entries(counts)
      .filter(([_, count]) => count > 0)
      .map(([rating, count]) => ({
        name: `${rating} Estrelas`,
        count,
        fill: pieChartConfig[`rating${rating}` as keyof typeof pieChartConfig].color,
      }))
  }, [periodFilteredReferrals])

  const barChartConfig = {
    count: { label: 'Avaliações', color: 'hsl(var(--primary))' },
  }

  const barData = useMemo(() => {
    const months = Array.from({ length: 6 }).map((_, i) => {
      const d = new Date()
      d.setMonth(d.getMonth() - (5 - i))
      return {
        label: format(d, 'MMM/yy', { locale: ptBR }),
        month: d.getMonth(),
        year: d.getFullYear(),
        count: 0,
      }
    })

    periodFilteredReferrals.forEach((r) => {
      if (r.evaluation_rating) {
        const d = new Date(r.created)
        const m = months.find((x) => x.month === d.getMonth() && x.year === d.getFullYear())
        if (m) m.count++
      }
    })
    return months
  }, [periodFilteredReferrals])

  const hasRatings = pieData.length > 0

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Clientes & Parceiros</h1>
          <p className="text-slate-500 text-sm mt-1">
            Gerencie a base de clientes, pendências administrativas e alertas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="w-[180px] h-10 bg-white shadow-sm border-primary/20">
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
              <span className="text-sm text-slate-500">até</span>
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

      <Tabs defaultValue="customers" className="w-full">
        <TabsList className="mb-6 h-auto p-1 bg-slate-100 flex flex-wrap gap-1 justify-start">
          <TabsTrigger value="customers" className="data-[state=active]:bg-white px-4 py-2">
            Lista de Clientes
          </TabsTrigger>
          <TabsTrigger value="audit" className="data-[state=active]:bg-white px-4 py-2">
            Pendências Administrativas
            {(pendingDocsCustomers.length > 0 || pendingInvoiceReferrals.length > 0) && (
              <span className="ml-2 w-5 h-5 rounded-full bg-orange-500 text-white text-xs flex items-center justify-center">
                {pendingDocsCustomers.length + pendingInvoiceReferrals.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="alerts" className="data-[state=active]:bg-white px-4 py-2">
            Alertas
            {lowRatingReferrals.length > 0 && (
              <span className="ml-2 w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                {lowRatingReferrals.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="customers" className="space-y-6">
          <div className="flex flex-wrap items-center gap-3 w-full">
            <div className="relative flex-1 lg:w-64 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/60" />
              <Input
                placeholder="Buscar por nome ou email..."
                className="pl-9 h-10 bg-white border-primary/20 focus-visible:ring-primary shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[180px] h-10 bg-white border-primary/20 shadow-sm">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Categorias</SelectItem>
                {uniqueCategories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[200px] h-10 bg-white border-primary/20 shadow-sm">
                <SelectValue placeholder="Status do Convite" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Status</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="manual">Enviado Manualmente</SelectItem>
                <SelectItem value="automatic">Enviado Automaticamente</SelectItem>
              </SelectContent>
            </Select>

            <Dialog open={exportModalOpen} onOpenChange={setExportModalOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="h-10 bg-white text-primary border-primary/20 hover:bg-primary/5 shadow-sm ml-auto"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Exportar
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Exportar Clientes</DialogTitle>
                  <DialogDescription>
                    Selecione as colunas que deseja incluir na exportação.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4 py-4">
                  {Object.entries(exportFields).map(([key, value]) => (
                    <div key={key} className="flex items-center space-x-2">
                      <Checkbox
                        id={`export-${key}`}
                        checked={value}
                        onCheckedChange={(checked) =>
                          setExportFields((prev) => ({ ...prev, [key]: !!checked }))
                        }
                      />
                      <Label htmlFor={`export-${key}`} className="text-sm font-medium">
                        {exportFieldLabels[key]}
                      </Label>
                    </div>
                  ))}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setExportModalOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleConfirmExport}>Exportar CSV</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="shadow-md h-10 bg-primary hover:bg-primary/90 text-primary-foreground">
                  Adicionar Cliente
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Novo Cliente</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome</Label>
                    <Input
                      id="name"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Telefone</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Categoria (Opcional)</Label>
                    <Input
                      id="category"
                      placeholder="Ex: Afiliado, Cliente, Influenciador"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="last_purchase">Última Compra</Label>
                    <Input
                      id="last_purchase"
                      type="date"
                      value={formData.last_purchase_date}
                      onChange={(e) =>
                        setFormData({ ...formData, last_purchase_date: e.target.value })
                      }
                    />
                  </div>
                  <Button type="submit" className="w-full">
                    Salvar
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="shadow-subtle border-0">
              <CardHeader>
                <CardTitle className="text-lg">Distribuição de Satisfação</CardTitle>
                <CardDescription>Avaliações de indicações no período selecionado</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px] flex items-center justify-center pb-6">
                {hasRatings ? (
                  <ChartContainer config={pieChartConfig} className="w-full h-full min-h-[250px]">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <ChartTooltip content={<ChartTooltipContent />} />
                    </PieChart>
                  </ChartContainer>
                ) : (
                  <p className="text-slate-500 text-sm">Nenhum dado disponível para análise</p>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-subtle border-0">
              <CardHeader>
                <CardTitle className="text-lg">Evolução de Avaliações</CardTitle>
                <CardDescription>Avaliações no período (últimos 6 meses no geral)</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px] flex items-center justify-center pb-6">
                {hasRatings ? (
                  <ChartContainer config={barChartConfig} className="w-full h-full min-h-[250px]">
                    <BarChart data={barData}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tickMargin={10}
                        allowDecimals={false}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                ) : (
                  <p className="text-slate-500 text-sm">Nenhum dado disponível para análise</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-subtle border-0">
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-primary/5">
                  <TableRow>
                    <TableHead className="text-primary font-semibold">Nome</TableHead>
                    <TableHead className="text-primary font-semibold">Categoria</TableHead>
                    <TableHead className="text-primary font-semibold">Última Compra</TableHead>
                    <TableHead className="text-primary font-semibold">Código Indicação</TableHead>
                    <TableHead className="text-primary font-semibold">Status do Convite</TableHead>
                    <TableHead className="text-right text-primary font-semibold">
                      Recompensas
                    </TableHead>
                    <TableHead className="w-[100px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCustomers.map((c) => {
                    const cStatus = c.invite_status || (c.email_sent ? 'manual' : 'pending')
                    const hasBeenSent = cStatus === 'manual' || cStatus === 'automatic'
                    return (
                      <TableRow key={c.id} className="group">
                        <TableCell className="font-medium">
                          <div>{c.name}</div>
                          <div className="text-xs text-slate-400 font-normal">{c.email}</div>
                        </TableCell>
                        <TableCell>
                          {c.category ? (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs font-medium border border-slate-200">
                              {c.category}
                            </span>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell>
                          {c.last_purchase_date
                            ? format(new Date(c.last_purchase_date), 'dd/MM/yyyy', { locale: ptBR })
                            : '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                              {c.referral_code}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-slate-400 hover:text-primary"
                              onClick={() => handleCopyLink(c.referral_code)}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell>
                          {cStatus === 'manual' ? (
                            <span className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium whitespace-nowrap">
                              Enviado Man.
                            </span>
                          ) : cStatus === 'automatic' ? (
                            <span className="px-2.5 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium whitespace-nowrap">
                              Enviado Auto.
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium whitespace-nowrap">
                              Pendente
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-primary">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(c.total_rewards || 0)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 justify-end">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleSendInvite(c.id, hasBeenSent)}
                              disabled={sendingInvite === c.id || !c.email}
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                            >
                              {sendingInvite === c.id ? (
                                <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin mr-1.5" />
                              ) : (
                                <Mail className="w-3 h-3 mr-1.5" />
                              )}
                              Convidar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(c)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                            >
                              <Edit className="w-3 h-3 mr-1.5" />
                              Editar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              asChild
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                            >
                              <Link to={`/customers/${c.id}`}>
                                <Eye className="w-3 h-3 mr-1.5" />
                                Ver
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {filteredCustomers.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10 text-slate-500">
                        Nenhum cliente encontrado com os filtros atuais.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="space-y-6">
          <CustomersAudit
            pendingDocsCustomers={pendingDocsCustomers}
            pendingInvoiceReferrals={pendingInvoiceReferrals}
          />
        </TabsContent>

        <TabsContent value="alerts" className="space-y-6">
          <CustomersAlerts lowRatingReferrals={lowRatingReferrals} />
        </TabsContent>
      </Tabs>

      <AlertDialog open={!!confirmResendId} onOpenChange={(o) => !o && setConfirmResendId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reenviar Convite?</AlertDialogTitle>
            <AlertDialogDescription>
              Este cliente já recebeu um convite. Deseja enviar o email novamente?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmResendId && performSendInvite(confirmResendId)}
            >
              Sim, Reenviar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Editar Cliente</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="edit_name">Nome</Label>
              <Input
                id="edit_name"
                required
                value={editFormData.name}
                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
              />
              {editErrors.name && <p className="text-sm text-red-500">{editErrors.name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_email">Email</Label>
              <Input
                id="edit_email"
                type="email"
                value={editFormData.email}
                onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
              />
              {editErrors.email && <p className="text-sm text-red-500">{editErrors.email}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_phone">Telefone</Label>
              <Input
                id="edit_phone"
                value={editFormData.phone}
                onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
              />
              {editErrors.phone && <p className="text-sm text-red-500">{editErrors.phone}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_category">Categoria (Opcional)</Label>
              <Input
                id="edit_category"
                placeholder="Ex: Afiliado, Cliente, Influenciador"
                value={editFormData.category}
                onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_referral_code">Código de Indicação</Label>
              <Input
                id="edit_referral_code"
                required
                value={editFormData.referral_code}
                onChange={(e) =>
                  setEditFormData({ ...editFormData, referral_code: e.target.value })
                }
              />
              {editErrors.referral_code && (
                <p className="text-sm text-red-500">{editErrors.referral_code}</p>
              )}
            </div>
            <Button type="submit" className="w-full">
              Salvar Alterações
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
