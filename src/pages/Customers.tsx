import { useEffect, useState, useMemo } from 'react'
import { getCustomers, createCustomer, sendInvite } from '@/services/customers'
import { getReferralsByCustomer } from '@/services/referrals'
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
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

export default function Customers() {
  const [customers, setCustomers] = useState<RecordModel[]>([])
  const [open, setOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<RecordModel | null>(null)
  const [customerReferrals, setCustomerReferrals] = useState<RecordModel[]>([])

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
    const data = await getCustomers()
    setCustomers(data)
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('customers', () => loadData())

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (c.email || '').toLowerCase().includes(debouncedSearch.toLowerCase())
      const cStatus = c.invite_status || (c.email_sent ? 'manual' : 'pending')
      const matchesStatus = statusFilter === 'all' || cStatus === statusFilter
      const matchesCategory =
        categoryFilter === 'all' || (c.category || 'Sem Categoria') === categoryFilter
      return matchesSearch && matchesStatus && matchesCategory
    })
  }, [customers, debouncedSearch, statusFilter, categoryFilter])

  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>()
    customers.forEach((c) => cats.add(c.category || 'Sem Categoria'))
    return Array.from(cats).sort()
  }, [customers])

  const viewDetails = async (customer: RecordModel) => {
    setSelectedCustomer(customer)
    const refs = await getReferralsByCustomer(customer.id)
    setCustomerReferrals(refs)
    setDetailsOpen(true)
  }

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
        description:
          err.status === 500
            ? 'Falha ao enviar email. Verifique as configurações do backend.'
            : err.message || 'Falha ao enviar email',
        variant: 'destructive',
      })
    } finally {
      setSendingInvite(null)
      setConfirmResendId(null)
    }
  }

  const handleExportCSV = () => {
    const rows = filteredCustomers.map((c) => ({
      Nome: c.name,
      Email: c.email || '',
      Telefone: c.phone || '',
      'Ultima Compra': c.last_purchase_date
        ? format(new Date(c.last_purchase_date), 'dd/MM/yyyy')
        : '',
      Categoria: c.category || '',
      'Codigo Indicacao': c.referral_code,
      Recompensas: c.total_rewards || 0,
      'Status Convite':
        c.invite_status === 'manual'
          ? 'Enviado Manualmente'
          : c.invite_status === 'automatic'
            ? 'Enviado Automaticamente'
            : 'Pendente',
    }))
    exportToCSV('clientes.csv', rows)
  }

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Clientes</h1>
          <p className="text-slate-500 text-sm">
            Gerencie a base de clientes que podem indicar novos leads.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-64 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/60" />
            <Input
              placeholder="Buscar por nome ou email..."
              className="pl-9 h-10 bg-white border-primary/20 focus-visible:ring-primary"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[180px] h-10 bg-white border-primary/20 focus:ring-primary">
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
            <SelectTrigger className="w-[200px] h-10 bg-white border-primary/20 focus:ring-primary">
              <SelectValue placeholder="Status do Convite" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value="pending">Pendente</SelectItem>
              <SelectItem value="manual">Enviado Manualmente</SelectItem>
              <SelectItem value="automatic">Enviado Automaticamente</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            onClick={handleExportCSV}
            className="h-10 bg-white text-primary border-primary/20 hover:bg-primary/5"
          >
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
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
                <TableHead className="text-right text-primary font-semibold">Recompensas</TableHead>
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
                          onClick={() => viewDetails(c)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                        >
                          <Eye className="w-3 h-3 mr-1.5" />
                          Ver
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

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Detalhes do Cliente: {selectedCustomer?.name}</DialogTitle>
            <DialogDescription>
              Acompanhe as indicações e recompensas acumuladas deste cliente.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-4">
            <div className="bg-slate-50 p-4 rounded-xl flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Recompensas Acumuladas</p>
                <p className="text-2xl font-bold text-primary">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    selectedCustomer?.total_rewards || 0,
                  )}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-slate-500">Total Indicações</p>
                <p className="text-xl font-bold text-slate-800">{customerReferrals.length}</p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-slate-800 mb-3 text-sm">Histórico de Indicações</h4>
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead>Indicado</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customerReferrals.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium text-sm">
                          <div>{r.referred_name}</div>
                          <div className="text-xs text-slate-400 font-normal">
                            {r.referred_email}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {format(new Date(r.created), 'dd/MM/yyyy', { locale: ptBR })}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              r.status === 'converted'
                                ? 'bg-green-100 text-green-700'
                                : r.status === 'lost'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-orange-100 text-orange-700'
                            }`}
                          >
                            {r.status === 'converted'
                              ? 'Convertido'
                              : r.status === 'lost'
                                ? 'Perdido'
                                : 'Pendente'}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                    {customerReferrals.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center py-4 text-slate-500 text-sm">
                          Nenhuma indicação registrada.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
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
