import { useEffect, useState } from 'react'
import { getReferrals, updateReferralStatus } from '@/services/referrals'
import { RecordModel } from 'pocketbase'
import pb from '@/lib/pocketbase/client'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { useRealtime } from '@/hooks/use-realtime'

export default function Referrals() {
  const [referrals, setReferrals] = useState<RecordModel[]>([])
  const [isConversionModalOpen, setIsConversionModalOpen] = useState(false)
  const [selectedReferral, setSelectedReferral] = useState<string | null>(null)
  const [conversionValue, setConversionValue] = useState<string>('')
  const { toast } = useToast()

  const loadData = async () => {
    const data = await getReferrals()
    setReferrals(data)
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('referrals', () => {
    loadData()
  })

  const handleStatusChange = async (id: string, newStatus: string) => {
    if (newStatus === 'converted') {
      setSelectedReferral(id)
      setConversionValue('')
      setIsConversionModalOpen(true)
      return
    }

    try {
      await updateReferralStatus(id, newStatus)
      toast({ title: 'Status atualizado com sucesso!' })
      loadData()
    } catch (error) {
      toast({ title: 'Erro ao atualizar', variant: 'destructive' })
    }
  }

  const handleConfirmConversion = async () => {
    if (!selectedReferral) return
    const value = parseFloat(conversionValue.replace(',', '.'))
    if (isNaN(value) || value <= 0) {
      toast({ title: 'Valor inválido', variant: 'destructive' })
      return
    }

    try {
      await updateReferralStatus(selectedReferral, 'converted', value)
      toast({ title: 'Indicação convertida e recompensa calculada com sucesso!' })
      setIsConversionModalOpen(false)
      setSelectedReferral(null)
      setConversionValue('')
      loadData()
    } catch (error) {
      toast({ title: 'Erro ao converter', variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Indicações (Leads)</h1>
        <p className="text-slate-500 text-sm">
          Acompanhe as pessoas indicadas e gerencie a conversão.
        </p>
      </div>

      <Card className="shadow-subtle border-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Indicado</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Quem Indicou</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-center">NF & Avaliação</TableHead>
                <TableHead className="w-[180px]">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {referrals.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.referred_name}</TableCell>
                  <TableCell>
                    <div className="text-sm">{r.referred_email || '-'}</div>
                    <div className="text-xs text-slate-500">{r.referred_phone || '-'}</div>
                  </TableCell>
                  <TableCell>{r.expand?.referrer_id?.name}</TableCell>
                  <TableCell>{new Date(r.created).toLocaleDateString('pt-BR')}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-2">
                      {r.invoice_file && (
                        <a
                          href={pb.files.getURL(r, r.invoice_file)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10px] font-medium text-purple-600 hover:underline bg-purple-50 px-2 py-1 rounded"
                        >
                          Ver NF
                        </a>
                      )}
                      {r.evaluation_rating ? (
                        <div className="flex flex-col items-center text-center max-w-[150px]">
                          <span className="text-xs font-semibold text-yellow-600 flex items-center">
                            ★ {r.evaluation_rating}/5
                          </span>
                          {r.evaluation_comment && (
                            <span
                              className="text-[10px] text-slate-500 truncate w-full"
                              title={r.evaluation_comment}
                            >
                              "{r.evaluation_comment}"
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400">-</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Select value={r.status} onValueChange={(val) => handleStatusChange(r.id, val)}>
                      <SelectTrigger
                        className={`h-8 text-xs font-semibold ${
                          r.status === 'converted'
                            ? 'bg-green-50 text-green-700 border-green-200'
                            : r.status === 'lost'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-orange-50 text-orange-700 border-orange-200'
                        }`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pendente</SelectItem>
                        <SelectItem value="converted">Convertido</SelectItem>
                        <SelectItem value="lost">Perdido</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
              {referrals.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                    Nenhuma indicação ainda.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isConversionModalOpen} onOpenChange={setIsConversionModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Converter Indicação</DialogTitle>
            <DialogDescription>
              Informe o valor da venda para calcular a recompensa.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="conversionValue">Valor da Venda (R$)</Label>
              <Input
                id="conversionValue"
                type="number"
                placeholder="0.00"
                step="0.01"
                min="0.01"
                value={conversionValue}
                onChange={(e) => setConversionValue(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConversionModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmConversion}
              disabled={!conversionValue || parseFloat(conversionValue.replace(',', '.')) <= 0}
            >
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
