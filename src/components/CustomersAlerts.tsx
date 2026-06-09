import { RecordModel } from 'pocketbase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'
import { AlertCircle, AlertTriangle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { format } from 'date-fns'

interface CustomersAlertsProps {
  lowRatingReferrals: RecordModel[]
}

export function CustomersAlerts({ lowRatingReferrals }: CustomersAlertsProps) {
  return (
    <Card className="shadow-subtle border-0">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2 text-red-600">
          <AlertTriangle className="w-5 h-5" />
          Alertas Preventivos (Avaliação Baixa)
        </CardTitle>
        <CardDescription>
          Indicações com avaliação de 1 a 2 estrelas enviadas pelos parceiros.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {lowRatingReferrals.map((r) => (
            <Alert variant="destructive" key={r.id} className="bg-red-50/50 border-red-200">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle className="flex flex-col sm:flex-row sm:items-center gap-2">
                <span>
                  Avaliação de {r.evaluation_rating}{' '}
                  {r.evaluation_rating === 1 ? 'estrela' : 'estrelas'}
                </span>
                <span className="text-xs font-normal text-slate-500 sm:ml-auto">
                  {format(new Date(r.updated), "dd/MM/yyyy 'às' HH:mm")}
                </span>
              </AlertTitle>
              <AlertDescription className="mt-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm">
                      <strong>Parceiro:</strong> {r.expand?.referrer_id?.name || 'Desconhecido'}
                    </p>
                    <p className="text-sm">
                      <strong>Indicação:</strong> {r.referred_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm">
                      <strong>Comentário:</strong>
                    </p>
                    <p className="text-sm italic text-slate-700 bg-white/50 p-2 rounded mt-1">
                      "{r.evaluation_comment || 'Sem comentário'}"
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="border-red-200 hover:bg-red-100 bg-white text-red-700"
                  >
                    <Link to={`/customers/${r.referrer_id}`}>Resolver Pendência no Perfil</Link>
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          ))}
          {lowRatingReferrals.length === 0 && (
            <p className="text-slate-500 py-6 text-center">Nenhum alerta de avaliação baixa.</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
