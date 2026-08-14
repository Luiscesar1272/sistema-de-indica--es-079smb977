import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getReferrals } from '@/services/referrals'
import { useRealtime } from '@/hooks/use-realtime'
import { RecordModel } from 'pocketbase'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CheckCircle2, Clock } from 'lucide-react'

export function RightPanel() {
  const [activities, setActivities] = useState<RecordModel[]>([])

  const loadActivities = async () => {
    try {
      const items = await getReferrals()
      setActivities(items.slice(0, 8)) // Last 8 activities
    } catch {
      /* intentionally ignored */
    }
  }

  useEffect(() => {
    loadActivities()
  }, [])

  useRealtime('referrals', () => {
    loadActivities()
  })

  return (
    <aside className="w-80 bg-white border-l h-full overflow-y-auto hidden lg:block p-6 flex-shrink-0 animate-fade-in">
      <div className="flex flex-col gap-6">
        <div>
          <h3 className="font-bold text-lg mb-4 text-slate-800">Atividades Recentes</h3>
          <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
            {activities.map((act) => (
              <div
                key={act.id}
                className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
              >
                <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white bg-slate-50 text-slate-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
                  {act.status === 'converted' ? (
                    <CheckCircle2 className="w-5 h-5 text-primary" />
                  ) : act.status === 'pending' ? (
                    <Clock className="w-5 h-5 text-secondary" />
                  ) : (
                    <div className="w-3 h-3 bg-red-400 rounded-full" />
                  )}
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] pl-4 md:pl-0 md:group-odd:pr-6 md:group-even:pl-6">
                  <div className="flex flex-col text-sm bg-white p-3 rounded-lg border shadow-sm">
                    <span className="font-semibold text-slate-800">{act.referred_name}</span>
                    <span className="text-xs text-slate-500 mb-1">
                      Indicado por {act.expand?.referrer_id?.name || 'Desconhecido'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {formatDistanceToNow(new Date(act.updated), {
                        addSuffix: true,
                        locale: ptBR,
                      })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  )
}
