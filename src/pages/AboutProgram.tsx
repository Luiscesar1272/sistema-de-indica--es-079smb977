import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import Logo from '@/components/Logo'
import { getSettings } from '@/services/settings'
import { useSeo, SITE_URL } from '@/hooks/use-seo'
import {
  Gift,
  Users,
  TrendingUp,
  Medal,
  ShieldCheck,
  Share2,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'

interface TierDef {
  name: string
  emoji: string
  color: string
  badge: string
  range: string
  progress: number
  benefitsBase: string[]
  commissionField: 'reward_amount_bronze' | 'reward_amount_silver' | 'reward_amount_gold'
}

const tierDefs: TierDef[] = [
  {
    name: 'Bronze',
    emoji: '🥉',
    color: 'from-orange-400 to-amber-600',
    badge: 'bg-orange-100 text-orange-700 border-orange-200',
    range: '0–4 indicações convertidas no mês',
    progress: 25,
    benefitsBase: [
      'Acesso ao Portal do Parceiro',
      'Link de indicação exclusivo',
      'Banners de divulgação prontos',
      'Acompanhamento de indicações em tempo real',
    ],
    commissionField: 'reward_amount_bronze',
  },
  {
    name: 'Prata',
    emoji: '🥈',
    color: 'from-slate-300 to-slate-500',
    badge: 'bg-slate-200 text-slate-700 border-slate-300',
    range: '5–14 indicações convertidas no mês',
    progress: 60,
    benefitsBase: [
      'Tudo do nível Bronze',
      'Badge de nível Prata no perfil',
      'Prioridade no atendimento',
      'Relatório de desempenho detalhado',
    ],
    commissionField: 'reward_amount_silver',
  },
  {
    name: 'Ouro',
    emoji: '🥇',
    color: 'from-yellow-300 to-yellow-500',
    badge: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    range: '15+ indicações convertidas no mês',
    progress: 100,
    benefitsBase: [
      'Tudo do nível Prata',
      'Badge de nível Ouro em destaque',
      'Gerente de conta dedicado',
      'Reconhecimento em destaque no ranking',
    ],
    commissionField: 'reward_amount_gold',
  },
]

const steps = [
  {
    icon: Users,
    title: 'Cadastre-se',
    description:
      'Crie sua conta de parceiro e receba um link de indicação exclusivo, pronto para compartilhar.',
  },
  {
    icon: Share2,
    title: 'Divulgue seu link',
    description:
      'Compartilhe seu link e os banners de divulgação em suas redes sociais, WhatsApp e canais de contato.',
  },
  {
    icon: TrendingUp,
    title: 'Indique e converta',
    description:
      'Quando um cliente se cadastra pelo seu link e a indicação é convertida, ela conta para a sua progressão de nível no mês em curso.',
  },
  {
    icon: Medal,
    title: 'Suba de nível',
    description:
      'Ao atingir a meta de indicações convertidas no mês, você sobe de nível automaticamente e desbloqueia novos benefícios.',
  },
]

const rules = [
  'Cada parceiro recebe um link de indicação único e intransferível.',
  'A indicação é válida apenas quando o cliente se cadastra através do link do parceiro.',
  'Apenas indicações convertidas no mês corrente contam para a progressão de nível do parceiro.',
  'Indicações duplicadas (mesmo e-mail/telefone) são bloqueadas automaticamente.',
  'O nível do parceiro (Bronze, Prata ou Ouro) sobe automaticamente ao atingir a meta de indicações convertidas no mês.',
  'Ao subir de nível durante o mês, o parceiro recebe um badge, uma barra de progresso atualizada e uma notificação por e-mail.',
  'Os níveis são recalculados mensalmente: no 1º dia de cada mês, todo parceiro volta ao nível Bronze e a contagem recomeça do zero.',
  'O progresso de nível pode ser acompanhado em tempo real no Portal do Parceiro.',
  'O sistema reserva-se o direito de invalidar indicações em caso de fraude ou uso indevido.',
]

export default function AboutProgram() {
  useSeo({
    title: 'Sobre o Programa | Sistema de Indicações',
    description:
      'Conheça o Programa de Indicações: indique amigos e parceiros, evolua de nível (Bronze, Prata e Ouro) e receba comissões e recompensas exclusivas.',
    canonicalUrl: `${SITE_URL}/sobre`,
    noindex: false,
    ogType: 'website',
  })

  const [commissions, setCommissions] = useState<{ bronze: number; silver: number; gold: number }>({
    bronze: 10,
    silver: 15,
    gold: 20,
  })

  useEffect(() => {
    getSettings().then((s) => {
      if (!s) return
      setCommissions({
        bronze: s.reward_amount_bronze ?? 10,
        silver: s.reward_amount_silver ?? 15,
        gold: s.reward_amount_gold ?? 20,
      })
    })
  }, [])

  const tiers = tierDefs.map((t) => {
    const pct =
      commissions[
        t.commissionField === 'reward_amount_bronze'
          ? 'bronze'
          : t.commissionField === 'reward_amount_silver'
            ? 'silver'
            : 'gold'
      ]
    return {
      ...t,
      benefits: [...t.benefitsBase, `${pct}% de comissão por indicação convertida`],
    }
  })

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 animate-fade-in">
      {/* Hero */}
      <div className="text-center mb-16">
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="w-20 h-20 flex items-center justify-center p-2 bg-white border border-slate-100 rounded-2xl shadow-sm">
            <Logo className="w-full h-full" />
          </div>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
          Sobre o <span className="text-blue-700">Programa</span> de{' '}
          <span className="text-lime-600">Indicações</span>
        </h1>
        <p className="mt-5 text-lg text-slate-600 max-w-2xl mx-auto">
          Indique, conquiste e evolua. Nosso programa de indicações recompensa quem ajuda a crescer
          nossa rede de clientes — quanto mais indicações convertidas, mais você sobe de nível e
          desbloqueia novos benefícios.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild size="lg" className="h-12 text-base">
            <Link to="/seja-um-parceiro">
              Quero ser parceiro
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-12 text-base">
            <Link to="/partner/login">Acessar meu portal</Link>
          </Button>
        </div>
      </div>

      {/* How it works */}
      <section className="mb-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Como funciona</h2>
          <p className="text-slate-500 mt-2">Quatro passos simples para começar a evoluir.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, idx) => (
            <Card key={step.title} className="border-0 shadow-subtle text-center relative">
              <CardContent className="p-6">
                <div className="absolute top-4 right-4 text-5xl font-extrabold text-slate-100 select-none">
                  {idx + 1}
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-4 mx-auto">
                  <step.icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-800 mb-2">{step.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{step.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Tiers */}
      <section className="mb-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center justify-center gap-2">
            <Medal className="w-7 h-7 text-blue-700" />
            Sistema de Níveis
          </h2>
          <p className="text-slate-500 mt-2 max-w-2xl mx-auto">
            Seu nível evolui automaticamente conforme o número de indicações convertidas{' '}
            <strong>no mês corrente</strong>. A cada novo nível, você desbloqueia um badge, uma
            barra de progresso atualizada e é notificado por e-mail. No 1º dia de cada mês, todo
            parceiro volta ao nível Bronze e a contagem recomeça do zero.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {tiers.map((tier) => (
            <Card
              key={tier.name}
              className="border-0 shadow-elevation overflow-hidden flex flex-col"
            >
              <div className={`h-2 bg-gradient-to-r ${tier.color}`} />
              <CardContent className="p-6 flex flex-col flex-1">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl leading-none" aria-hidden>
                      {tier.emoji}
                    </span>
                    <h3 className="text-xl font-bold text-slate-800">Nível {tier.name}</h3>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${tier.badge}`}
                  >
                    <Medal className="w-3.5 h-3.5" />
                    {tier.name}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-700 mb-3">{tier.range}</p>
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs text-slate-500">Progresso do nível</span>
                    <span className="text-xs font-semibold text-slate-700">{tier.progress}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${tier.color}`}
                      style={{ width: `${tier.progress}%` }}
                    />
                  </div>
                </div>
                <ul className="space-y-3 flex-1">
                  {tier.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-sm text-slate-600">
                      <CheckCircle2 className="w-4 h-4 text-lime-600 mt-0.5 flex-shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Level progression */}
      <section className="mb-16">
        <Card className="border-0 shadow-subtle bg-gradient-to-br from-blue-50 to-lime-50">
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-700 text-white flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-slate-900 mb-2">
                  Como a evolução de nível funciona
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Os níveis são <strong>recalculados mensalmente</strong>. No primeiro dia de cada
                  mês, todo parceiro volta ao nível <strong>Bronze</strong> e a contagem de
                  indicações convertidas recomeça do zero. Ao longo do mês, cada indicação sua que é{' '}
                  <strong>convertida</strong> soma ao total do mês e, quando você atinge a meta de
                  um nível superior, o sistema faz tudo de forma automática:
                </p>
                <ul className="space-y-2.5">
                  <li className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-lime-600 mt-0.5 flex-shrink-0" />
                    <span>
                      <strong>Reset mensal</strong> no 1º dia de cada mês: todo parceiro começa o
                      mês como Bronze, com a contagem zerada.
                    </span>
                  </li>
                  <li className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-lime-600 mt-0.5 flex-shrink-0" />
                    <span>
                      <strong>Sobe de nível automaticamente</strong> assim que atinge a meta de
                      indicações convertidas no mês (Prata a partir de 5, Ouro a partir de 15).
                    </span>
                  </li>
                  <li className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-lime-600 mt-0.5 flex-shrink-0" />
                    <span>
                      Recebe um <strong>novo badge</strong> do nível conquistado, exibido no seu
                      perfil e no portal.
                    </span>
                  </li>
                  <li className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-lime-600 mt-0.5 flex-shrink-0" />
                    <span>
                      Sua <strong>barra de progresso</strong> é atualizada para refletir o nível
                      atual do mês e a próxima meta.
                    </span>
                  </li>
                  <li className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-lime-600 mt-0.5 flex-shrink-0" />
                    <span>
                      Você recebe uma <strong>notificação por e-mail</strong> confirmando a promoção
                      e seus novos benefícios. O reset mensal <strong>não</strong> gera notificação
                      de downgrade — apenas recomeça a contagem.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Benefits */}
      <section className="mb-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center justify-center gap-2">
            <Gift className="w-7 h-7 text-lime-600" />
            Benefícios do Programa
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: TrendingUp,
              title: 'Evolução automática',
              desc: 'Suba de nível automaticamente ao atingir a meta de indicações convertidas.',
            },
            {
              icon: Medal,
              title: 'Badges de nível',
              desc: 'Ganhe um badge exclusivo (🥉 🥈 🥇) a cada nível conquistado, exibido no seu perfil.',
            },
            {
              icon: ShieldCheck,
              title: 'Transparência total',
              desc: 'Acompanhe suas indicações convertidas e sua barra de progresso em tempo real.',
            },
            {
              icon: Share2,
              title: 'Materiais de divulgação',
              desc: 'Banners prontos com a marca do sistema e seu código de indicação para redes sociais.',
            },
            {
              icon: Users,
              title: 'Página pública personalizada',
              desc: 'Cada parceiro tem uma página de indicação com sua foto, mensagem e contato.',
            },
            {
              icon: Gift,
              title: 'Reconhecimento',
              desc: 'Parceiros Ouro ganham destaque, badge dourado e atendimento dedicado no programa.',
            },
          ].map((b) => (
            <Card key={b.title} className="border-0 shadow-subtle">
              <CardContent className="p-6">
                <div className="w-11 h-11 rounded-lg bg-lime-50 text-lime-700 flex items-center justify-center mb-4">
                  <b.icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-800 mb-1.5">{b.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{b.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Rules */}
      <section className="mb-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center justify-center gap-2">
            <ShieldCheck className="w-7 h-7 text-blue-700" />
            Regras do Programa
          </h2>
        </div>
        <Card className="border-0 shadow-subtle">
          <CardContent className="p-6 sm:p-8">
            <ol className="space-y-4">
              {rules.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-700 text-white text-sm font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="text-sm text-slate-600 leading-relaxed pt-0.5">{rule}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </section>

      {/* CTA */}
      <section>
        <Card className="border-0 shadow-elevation bg-gradient-to-br from-blue-700 to-blue-900 text-white">
          <CardContent className="p-8 sm:p-12 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">Pronto para começar a indicar?</h2>
            <p className="text-blue-100 max-w-xl mx-auto mb-6">
              Cadastre-se agora, receba seu link exclusivo e comece a subir de nível a cada
              indicação convertida.
            </p>
            <Button asChild size="lg" variant="secondary" className="h-12 text-base">
              <Link to="/seja-um-parceiro">
                Quero ser parceiro
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
