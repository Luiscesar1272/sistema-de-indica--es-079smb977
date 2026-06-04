import { useEffect, useState } from 'react'
import { getReferrals, updateReferralStatus } from '@/services/referrals'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { useRealtime } from '@/hooks/use-realtime'

export default function Referrals() {
  const [referrals, setReferrals] = useState<RecordModel[]>([])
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
    try {
      // In a real scenario, you might prompt for the conversion value here. We mock it to 500 for simplicity if converting.
      await updateReferralStatus(id, newStatus, newStatus === 'converted' ? 500 : undefined)
      toast({ title: 'Status atualizado com sucesso!' })
      loadData()
    } catch (error) {
      toast({ title: 'Erro ao atualizar', variant: 'destructive' })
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
                <TableHead className="w-[180px]">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {referrals.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.referred_name}</TableCell>
                  <TableCell>
                    <div className="text-sm">{r.referred_email}</div>
                    <div className="text-xs text-slate-500">{r.referred_phone}</div>
                  </TableCell>
                  <TableCell>{r.expand?.referrer_id?.name}</TableCell>
                  <TableCell>{new Date(r.created).toLocaleDateString('pt-BR')}</TableCell>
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
                  <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                    Nenhuma indicação ainda.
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
