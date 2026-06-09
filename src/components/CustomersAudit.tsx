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
import { Link } from 'react-router-dom'
import { AlertCircle, FileWarning } from 'lucide-react'

interface CustomersAuditProps {
  pendingDocsCustomers: RecordModel[]
  pendingInvoiceReferrals: RecordModel[]
}

export function CustomersAudit({
  pendingDocsCustomers,
  pendingInvoiceReferrals,
}: CustomersAuditProps) {
  return (
    <div className="grid grid-cols-1 gap-6">
      <Card className="shadow-subtle border-0">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileWarning className="w-5 h-5 text-orange-500" />
            Documentos Pendentes
          </CardTitle>
          <CardDescription>Parceiros que ainda não enviaram documentação.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-orange-50/50">
              <TableRow>
                <TableHead>Parceiro</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingDocsCustomers.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>{c.email || '-'}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/customers/${c.id}`}>Ver Perfil</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {pendingDocsCustomers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-6 text-slate-500">
                    Nenhuma pendência de documento.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="shadow-subtle border-0">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-orange-500" />
            Notas Fiscais Pendentes
          </CardTitle>
          <CardDescription>
            Indicações convertidas aguardando nota fiscal para pagamento.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-orange-50/50">
              <TableRow>
                <TableHead>Parceiro</TableHead>
                <TableHead>Indicação</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead className="text-right">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingInvoiceReferrals.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">
                    {r.expand?.referrer_id?.name || 'Desconhecido'}
                  </TableCell>
                  <TableCell>{r.referred_name}</TableCell>
                  <TableCell>
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      r.conversion_value || 0,
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/customers/${r.referrer_id}`}>Ver Parceiro</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {pendingInvoiceReferrals.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-6 text-slate-500">
                    Nenhuma nota fiscal pendente.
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
