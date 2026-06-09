import { useState } from 'react'
import { RecordModel } from 'pocketbase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Trophy } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function Leaderboard({ customers }: { customers: RecordModel[] }) {
  const [sortBy, setSortBy] = useState<'rewards' | 'clicks'>('rewards')

  const topPerformers = [...customers]
    .filter((c) => (sortBy === 'rewards' ? (c.total_rewards || 0) > 0 : (c.click_count || 0) > 0))
    .sort((a, b) =>
      sortBy === 'rewards'
        ? (b.total_rewards || 0) - (a.total_rewards || 0)
        : (b.click_count || 0) - (a.click_count || 0),
    )
    .slice(0, 10)

  return (
    <Card className="border-0 shadow-elevation">
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle className="text-xl flex items-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-500" />
            Ranking de Performance
          </CardTitle>
          <CardDescription>
            Os parceiros de maior sucesso, ranqueados pelo desempenho.
          </CardDescription>
        </div>
        <Select value={sortBy} onValueChange={(val: any) => setSortBy(val)}>
          <SelectTrigger className="w-[180px] h-9">
            <SelectValue placeholder="Ordenar por" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="rewards">Mais Recompensas</SelectItem>
            <SelectItem value="clicks">Mais Cliques</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {topPerformers.length === 0 ? (
          <div className="text-center py-10 text-slate-500">
            Nenhum parceiro com recompensas ainda.
          </div>
        ) : (
          <div className="space-y-4">
            {topPerformers.map((partner, index) => {
              const isFirst = index === 0
              const isSecond = index === 1
              const isThird = index === 2

              return (
                <div
                  key={partner.id}
                  className={`flex items-center justify-between p-4 rounded-xl border ${
                    isFirst
                      ? 'bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200 shadow-sm'
                      : isSecond
                        ? 'bg-gradient-to-r from-slate-50 to-gray-100 border-slate-200'
                        : isThird
                          ? 'bg-gradient-to-r from-orange-50 to-amber-50/50 border-orange-200'
                          : 'bg-white border-slate-100 hover:bg-slate-50'
                  } transition-colors`}
                >
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <Avatar
                        className={`h-12 w-12 border-2 ${
                          isFirst
                            ? 'border-yellow-400'
                            : isSecond
                              ? 'border-slate-300'
                              : isThird
                                ? 'border-orange-300'
                                : 'border-slate-100'
                        }`}
                      >
                        <AvatarFallback className="bg-white text-slate-700 font-bold">
                          {partner.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div
                        className={`absolute -bottom-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center border-2 border-white text-xs font-bold ${
                          isFirst
                            ? 'bg-yellow-400 text-yellow-900'
                            : isSecond
                              ? 'bg-slate-300 text-slate-700'
                              : isThird
                                ? 'bg-orange-400 text-orange-900'
                                : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {index + 1}
                      </div>
                    </div>
                    <div>
                      <p className="text-base font-bold text-slate-900 leading-none mb-1">
                        {partner.name}
                      </p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm text-slate-500">{partner.email || 'Sem email'}</p>
                        {isFirst && (
                          <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100 border-0 shadow-none h-5 px-1.5 text-[10px]">
                            Ouro
                          </Badge>
                        )}
                        {isSecond && (
                          <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100 border-0 shadow-none h-5 px-1.5 text-[10px]">
                            Prata
                          </Badge>
                        )}
                        {isThird && (
                          <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100 border-0 shadow-none h-5 px-1.5 text-[10px]">
                            Bronze
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    {sortBy === 'rewards' ? (
                      <>
                        <p
                          className={`text-xl font-black ${
                            isFirst
                              ? 'text-yellow-600'
                              : isSecond
                                ? 'text-slate-600'
                                : isThird
                                  ? 'text-orange-600'
                                  : 'text-slate-700'
                          }`}
                        >
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(partner.total_rewards || 0)}
                        </p>
                        <p className="text-xs font-medium text-slate-500">Recompensas</p>
                      </>
                    ) : (
                      <>
                        <p
                          className={`text-xl font-black ${
                            isFirst
                              ? 'text-yellow-600'
                              : isSecond
                                ? 'text-slate-600'
                                : isThird
                                  ? 'text-orange-600'
                                  : 'text-slate-700'
                          }`}
                        >
                          {partner.click_count || 0}
                        </p>
                        <p className="text-xs font-medium text-slate-500">Cliques</p>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
