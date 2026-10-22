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
import {
  Copy,
  Eye,
  Mail,
  Edit,
  Search,
  Download,
  FilterX,
  SortDesc,
  Building2,
  FileText,
  Check,
  X,
  MousePointerClick,
  Users,
  Camera,
  Upload,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Leaderboard } from '@/components/Leaderboard'
import { extractFieldErrors, getErrorMessage } from '@/lib/pocketbase/errors'
import { ClientResponseError } from 'pocketbase'
import { exportToCSV, exportToPDF } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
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
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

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
    click_count: true,
    referrals_count: true,
    category: true,
    last_purchase_date: true,
    invite_status: true,
    indicated_company: true,
    photo: true,
    referral_message: true,
  })

  const exportFieldLabels: Record<string, string> = {
    name: 'Nome',
    email: 'Email',
    phone: 'Telefone',
    referral_code: 'Código Indicação',
    total_rewards: 'Recompensas',
    click_count: 'Cliques',
    referrals_count: 'Indicações',
    category: 'Categoria',
    last_purchase_date: 'Última Compra',
    invite_status: 'Status Convite',
    indicated_company: 'Empresa/Produto Indicado',
    photo: 'Foto',
    referral_message: 'Mensagem de Indicação',
  }

  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [indicatedCompanySearch, setIndicatedCompanySearch] = useState('')
  const [debouncedIndicatedCompany, setDebouncedIndicatedCompany] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [accountStatusFilter, setAccountStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('created_desc')

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    last_purchase_date: '',
    category: '',
    indicated_company: '',
  })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const { toast } = useToast()

  const [sendingInvite, setSendingInvite] = useState<string | null>(null)
  const [confirmResendId, setConfirmResendId] = useState<string | null>(null)

  const [editOpen, setEditOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const clearFilters = () => {
    setSearchTerm('')
    setIndicatedCompanySearch('')
    setCategoryFilter('all')
    setStatusFilter('all')
    setAccountStatusFilter('all')
    setDateFilter('all')
    setCustomStartDate('')
    setCustomEndDate('')
    setSortBy('created_desc')
  }

  const [editFormData, setEditFormData] = useState({
    name: '',
    email: '',
    phone: '',
    referral_code: '',
    category: '',
    indicated_company: '',
  })
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string>('')
  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null)
  const [editPhotoPreview, setEditPhotoPreview] = useState<string>('')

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

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedIndicatedCompany(indicatedCompanySearch), 300)
    return () => clearTimeout(timer)
  }, [indicatedCompanySearch])

  const periodFilteredReferrals = useMemo(() => {
    return referrals.filter((r) => isDateInRange(r.created))
  }, [referrals, isDateInRange])

  const getReferralCount = (customerId: string) => {
    return referrals.filter((r) => r.referrer_id === customerId).length
  }

  const filteredCustomers = useMemo(() => {
    const filtered = customers.filter((c) => {
      const matchesDate = isDateInRange(c.created)
      const matchesSearch =
        c.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (c.email || '').toLowerCase().includes(debouncedSearch.toLowerCase())
      const matchesIndicatedCompany =
        !debouncedIndicatedCompany ||
        (c.indicated_company || '').toLowerCase().includes(debouncedIndicatedCompany.toLowerCase())
      const cStatus = c.invite_status || (c.email_sent ? 'manual' : 'pending')
      const matchesStatus = statusFilter === 'all' || cStatus === statusFilter
      const matchesCategory =
        categoryFilter === 'all' || (c.category || 'Sem Categoria') === categoryFilter
      const matchesAccountStatus =
        accountStatusFilter === 'all' || (c.status || 'pending') === accountStatusFilter
      return (
        matchesDate &&
        matchesSearch &&
        matchesIndicatedCompany &&
        matchesStatus &&
        matchesCategory &&
        matchesAccountStatus
      )
    })

    return filtered.sort((a, b) => {
      if (sortBy === 'created_desc')
        return new Date(b.created).getTime() - new Date(a.created).getTime()
      if (sortBy === 'created_asc')
        return new Date(a.created).getTime() - new Date(b.created).getTime()
      if (sortBy === 'rewards_desc') return (b.total_rewards || 0) - (a.total_rewards || 0)
      if (sortBy === 'rewards_asc') return (a.total_rewards || 0) - (b.total_rewards || 0)
      if (sortBy === 'clicks_desc') return (b.click_count || 0) - (a.click_count || 0)
      if (sortBy === 'referrals_desc') return getReferralCount(b.id) - getReferralCount(a.id)
      return 0
    })
  }, [
    customers,
    referrals,
    debouncedSearch,
    debouncedIndicatedCompany,
    statusFilter,
    categoryFilter,
    accountStatusFilter,
    isDateInRange,
    sortBy,
  ])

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
    const baseUrl = window.location.origin
    navigator.clipboard.writeText(`${baseUrl}/i/${code}`)
    toast({ title: 'Link copiado para a área de transferência!' })
  }

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      await updateCustomer(id, { status: newStatus })
      toast({ title: 'Status da conta atualizado!' })
      loadData()
    } catch (error) {
      toast({ title: 'Erro ao atualizar status', variant: 'destructive' })
    }
  }

  const isDuplicateEmailError = (error: unknown, fieldErrors: Record<string, string>) => {
    if (fieldErrors.email && /unique|já existe|cadastrado|existente/i.test(fieldErrors.email)) {
      return true
    }
    if (error instanceof ClientResponseError) {
      const emailDetail = error.response?.data?.email
      if (
        emailDetail?.code === 'validation_not_unique' ||
        emailDetail?.code === 'validation_values_not_unique'
      ) {
        return true
      }
      if (
        typeof emailDetail?.message === 'string' &&
        /unique|já existe|cadastrado|existente|must be unique/i.test(emailDetail.message)
      ) {
        return true
      }
      const rawDataStr = JSON.stringify(error.response?.data || {})
      if (/unique|idx_customers_email/i.test(rawDataStr)) {
        return true
      }
      if (/idx_customers_email|UNIQUE constraint failed.*email/i.test(error.message || '')) {
        return true
      }
    }
    const message = error instanceof Error ? error.message : String(error)
    return /idx_customers_email|UNIQUE constraint failed.*email/i.test(message)
  }

  const handleEdit = (customer: RecordModel) => {
    setEditingId(customer.id)
    setEditFormData({
      name: customer.name,
      email: customer.email || '',
      phone: customer.phone || '',
      referral_code: customer.referral_code || '',
      category: customer.category || '',
      indicated_company: customer.indicated_company || '',
    })
    setEditErrors({})
    setEditPhotoFile(null)
    setEditPhotoPreview(customer.photo ? pb.files.getURL(customer, customer.photo) : '')
    setEditOpen(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingId) return
    setEditErrors({})
    try {
      const updateData: Record<string, any> = { ...editFormData }
      if (editPhotoFile) updateData.photo = editPhotoFile
      await updateCustomer(editingId, updateData)
      toast({ title: 'Cliente atualizado com sucesso!' })
      setEditOpen(false)
      setEditPhotoFile(null)
      setEditPhotoPreview('')
    } catch (error) {
      const errs = extractFieldErrors(error)
      if (isDuplicateEmailError(error, errs)) {
        errs.email = 'Já existe um cliente cadastrado com este e-mail.'
        setEditErrors(errs)
        toast({
          title: 'E-mail já cadastrado',
          description: 'Já existe um cliente cadastrado com este e-mail.',
          variant: 'destructive',
        })
      } else {
        setEditErrors(errs)
        toast({
          title: 'Erro ao atualizar cliente',
          description: getErrorMessage(error),
          variant: 'destructive',
        })
      }
    }
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      setPhotoFile(null)
      setPhotoPreview('')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Selecione um arquivo de imagem válido.', variant: 'destructive' })
      return
    }
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const handleEditPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      setEditPhotoFile(null)
      return
    }
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Selecione um arquivo de imagem válido.', variant: 'destructive' })
      return
    }
    setEditPhotoFile(file)
    setEditPhotoPreview(URL.createObjectURL(file))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormErrors({})
    try {
      const createData: Record<string, any> = {
        ...formData,
        last_purchase_date: formData.last_purchase_date
          ? new Date(formData.last_purchase_date).toISOString()
          : null,
      }
      if (photoFile) createData.photo = photoFile
      await createCustomer(createData)
      toast({ title: 'Cliente adicionado com sucesso!' })
      setOpen(false)
      setFormData({
        name: '',
        email: '',
        phone: '',
        last_purchase_date: '',
        category: '',
        indicated_company: '',
      })
      setFormErrors({})
      setPhotoFile(null)
      setPhotoPreview('')
    } catch (error) {
      const errs = extractFieldErrors(error)
      if (isDuplicateEmailError(error, errs)) {
        errs.email = 'Já existe um cliente cadastrado com este e-mail.'
        setFormErrors(errs)
        toast({
          title: 'E-mail já cadastrado',
          description: 'Já existe um cliente cadastrado com este e-mail.',
          variant: 'destructive',
        })
      } else {
        setFormErrors(errs)
        toast({
          title: 'Erro ao adicionar cliente',
          description: getErrorMessage(error),
          variant: 'destructive',
        })
      }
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

  const handleConfirmExport = (exportFormat: 'csv' | 'pdf') => {
    const rows = filteredCustomers.map((c) => {
      const row: Record<string, any> = {}
      if (exportFields.name) row['Nome'] = c.name
      if (exportFields.email) row['Email'] = c.email || ''
      if (exportFields.phone) row['Telefone'] = c.phone || ''
      if (exportFields.referral_code) row['Código Indicação'] = c.referral_code
      if (exportFields.total_rewards) row['Recompensas'] = c.total_rewards || 0
      if (exportFields.click_count) row['Cliques'] = c.click_count || 0
      if (exportFields.referrals_count) row['Indicações'] = getReferralCount(c.id)
      if (exportFields.category) row['Categoria'] = c.category || ''
      if (exportFields.last_purchase_date)
        row['Última Compra'] = c.last_purchase_date
          ? format(new Date(c.last_purchase_date), 'dd/MM/yyyy')
          : ''
      if (exportFields.indicated_company)
        row['Empresa/Produto Indicado'] = c.indicated_company || ''
      if (exportFields.photo) row['Foto'] = c.photo ? pb.files.getURL(c, c.photo) : ''
      if (exportFields.referral_message) row['Mensagem de Indicação'] = c.referral_message || ''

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
    if (exportFormat === 'pdf') {
      exportToPDF('Relatório de Parceiros', rows)
    } else {
      exportToCSV('clientes.csv', rows)
    }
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
          <TabsTrigger value="leaderboard" className="data-[state=active]:bg-white px-4 py-2">
            Ranking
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
            <div className="relative flex-1 lg:w-64 min-w-[200px]">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/60" />
              <Input
                placeholder="Buscar por empresa/produto indicado..."
                className="pl-9 h-10 bg-white border-primary/20 focus-visible:ring-primary shadow-sm"
                value={indicatedCompanySearch}
                onChange={(e) => setIndicatedCompanySearch(e.target.value)}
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
              <SelectTrigger className="w-[180px] h-10 bg-white border-primary/20 shadow-sm">
                <SelectValue placeholder="Convite" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos (Convite)</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="manual">Manual</SelectItem>
                <SelectItem value="automatic">Automático</SelectItem>
              </SelectContent>
            </Select>
            <Select value={accountStatusFilter} onValueChange={setAccountStatusFilter}>
              <SelectTrigger className="w-[160px] h-10 bg-white border-primary/20 shadow-sm">
                <SelectValue placeholder="Status da Conta" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Contas</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="active">Ativa</SelectItem>
                <SelectItem value="rejected">Rejeitada</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px] h-10 bg-white border-primary/20 shadow-sm">
                <div className="flex items-center gap-2 w-full">
                  <SortDesc className="w-4 h-4 text-primary/60 shrink-0" />
                  <SelectValue placeholder="Ordenar por" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created_desc">Mais Recentes</SelectItem>
                <SelectItem value="created_asc">Mais Antigos</SelectItem>
                <SelectItem value="rewards_desc">Maior Recompensa</SelectItem>
                <SelectItem value="rewards_asc">Menor Recompensa</SelectItem>
                <SelectItem value="clicks_desc">Mais Cliques</SelectItem>
                <SelectItem value="referrals_desc">Mais Indicações</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="ghost"
              onClick={clearFilters}
              className="h-10 text-slate-500 hover:text-primary hover:bg-primary/5"
            >
              <FilterX className="w-4 h-4 mr-2" />
              Limpar Filtros
            </Button>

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
                  <Button
                    variant="outline"
                    onClick={() => handleConfirmExport('pdf')}
                    disabled={filteredCustomers.length === 0}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Exportar PDF
                  </Button>
                  <Button
                    onClick={() => handleConfirmExport('csv')}
                    disabled={filteredCustomers.length === 0}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Exportar CSV
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog
              open={open}
              onOpenChange={(isOpen) => {
                setOpen(isOpen)
                if (!isOpen) {
                  setFormErrors({})
                }
              }}
            >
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
                      onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value })
                        if (formErrors.name) {
                          setFormErrors((prev) => ({ ...prev, name: '' }))
                        }
                      }}
                    />
                    {formErrors.name && <p className="text-sm text-red-500">{formErrors.name}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      className={
                        formErrors.email ? 'border-red-500 focus-visible:ring-red-500' : ''
                      }
                      value={formData.email}
                      onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value })
                        if (formErrors.email) {
                          setFormErrors((prev) => ({ ...prev, email: '' }))
                        }
                      }}
                    />
                    {formErrors.email && (
                      <p className="text-sm font-medium text-red-600 animate-fade-in">
                        {formErrors.email}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Telefone</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData({ ...formData, phone: e.target.value })
                        if (formErrors.phone) {
                          setFormErrors((prev) => ({ ...prev, phone: '' }))
                        }
                      }}
                    />
                    {formErrors.phone && <p className="text-sm text-red-500">{formErrors.phone}</p>}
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
                  <div className="space-y-2">
                    <Label htmlFor="indicated_company">
                      Empresa ou produto que deseja indicar (Opcional)
                    </Label>
                    <Input
                      id="indicated_company"
                      placeholder="Ex.: Padaria do João, Serviço de Limpeza..."
                      value={formData.indicated_company}
                      onChange={(e) =>
                        setFormData({ ...formData, indicated_company: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Foto (Opcional)</Label>
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <Avatar className="w-16 h-16 ring-2 ring-slate-200">
                          {photoPreview ? (
                            <AvatarImage src={photoPreview} alt="Pré-visualização" />
                          ) : null}
                          <AvatarFallback className="bg-slate-100 text-slate-400">
                            <Camera className="w-6 h-6" />
                          </AvatarFallback>
                        </Avatar>
                      </div>
                      <Label
                        htmlFor="photo-upload"
                        className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-primary hover:underline"
                      >
                        <Upload className="w-4 h-4" />
                        {photoFile ? 'Trocar foto' : 'Enviar foto'}
                      </Label>
                      <Input
                        id="photo-upload"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={handlePhotoChange}
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      A foto aparecerá na página de indicação. Formatos: JPG, PNG ou WEBP.
                    </p>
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
                    <TableHead className="text-primary font-semibold">Status da Conta</TableHead>
                    <TableHead className="text-primary font-semibold">Código</TableHead>
                    <TableHead className="text-primary font-semibold">Convite</TableHead>
                    <TableHead className="text-right text-primary font-semibold">
                      <div className="flex items-center justify-end gap-1">
                        <MousePointerClick className="w-4 h-4" />
                        Cliques
                      </div>
                    </TableHead>
                    <TableHead className="text-right text-primary font-semibold">
                      <div className="flex items-center justify-end gap-1">
                        <Users className="w-4 h-4" />
                        Indicações
                      </div>
                    </TableHead>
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
                    const accountStatus = c.status || 'pending'
                    return (
                      <TableRow key={c.id} className="group">
                        <TableCell className="font-medium">
                          <div>{c.name}</div>
                          <div className="text-xs text-slate-400 font-normal">{c.email}</div>
                          {c.category && (
                            <span className="mt-1 inline-block px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-medium border border-slate-200">
                              {c.category}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {accountStatus === 'active' ? (
                            <Badge className="bg-green-100 text-green-700 hover:bg-green-100 shadow-none font-medium">
                              Ativo
                            </Badge>
                          ) : accountStatus === 'rejected' ? (
                            <Badge className="bg-red-100 text-red-700 hover:bg-red-100 shadow-none font-medium">
                              Rejeitado
                            </Badge>
                          ) : (
                            <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100 shadow-none font-medium">
                              Pendente
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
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
                            <span className="text-xs text-blue-600 font-medium">Enviado Man.</span>
                          ) : cStatus === 'automatic' ? (
                            <span className="text-xs text-green-600 font-medium">
                              Enviado Auto.
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500 font-medium">Pendente</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-slate-700">
                          {c.click_count || 0}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-slate-700">
                          {getReferralCount(c.id)}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-primary">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(c.total_rewards || 0)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                            {accountStatus === 'pending' && (
                              <>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  title="Aprovar Parceiro"
                                  className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50"
                                  onClick={() => handleUpdateStatus(c.id, 'active')}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  title="Rejeitar Parceiro"
                                  className="h-7 w-7 text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => handleUpdateStatus(c.id, 'rejected')}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Enviar Convite"
                              onClick={() => handleSendInvite(c.id, hasBeenSent)}
                              disabled={sendingInvite === c.id || !c.email}
                              className="h-7 w-7"
                            >
                              {sendingInvite === c.id ? (
                                <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <Mail className="w-4 h-4 text-slate-600" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Editar"
                              onClick={() => handleEdit(c)}
                              className="h-7 w-7"
                            >
                              <Edit className="w-4 h-4 text-slate-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              asChild
                              title="Ver Detalhes"
                              className="h-7 w-7"
                            >
                              <Link to={`/customers/${c.id}`}>
                                <Eye className="w-4 h-4 text-slate-600" />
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

        <TabsContent value="leaderboard" className="space-y-6">
          <Leaderboard customers={customers} />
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
                className={editErrors.email ? 'border-red-500 focus-visible:ring-red-500' : ''}
                value={editFormData.email}
                onChange={(e) => {
                  setEditFormData({ ...editFormData, email: e.target.value })
                  if (editErrors.email) {
                    setEditErrors((prev) => ({ ...prev, email: '' }))
                  }
                }}
              />
              {editErrors.email && (
                <p className="text-sm font-medium text-red-600 animate-fade-in">
                  {editErrors.email}
                </p>
              )}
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
            <div className="space-y-2">
              <Label htmlFor="edit_indicated_company">
                Empresa ou produto que deseja indicar (Opcional)
              </Label>
              <Input
                id="edit_indicated_company"
                placeholder="Ex.: Padaria do João, Serviço de Limpeza..."
                value={editFormData.indicated_company}
                onChange={(e) =>
                  setEditFormData({ ...editFormData, indicated_company: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Foto (Opcional)</Label>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Avatar className="w-16 h-16 ring-2 ring-slate-200">
                    {editPhotoPreview ? (
                      <AvatarImage src={editPhotoPreview} alt="Pré-visualização" />
                    ) : null}
                    <AvatarFallback className="bg-slate-100 text-slate-400">
                      <Camera className="w-6 h-6" />
                    </AvatarFallback>
                  </Avatar>
                </div>
                <Label
                  htmlFor="edit-photo-upload"
                  className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-primary hover:underline"
                >
                  <Upload className="w-4 h-4" />
                  {editPhotoFile ? 'Trocar foto' : 'Enviar foto'}
                </Label>
                <Input
                  id="edit-photo-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleEditPhotoChange}
                />
              </div>
              <p className="text-xs text-slate-500">
                A foto aparecerá na página de indicação. Formatos: JPG, PNG ou WEBP.
              </p>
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
