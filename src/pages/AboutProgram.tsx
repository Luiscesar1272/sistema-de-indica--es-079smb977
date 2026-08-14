import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import Logo from '@/components/Logo'
import {
  Gift,
  Users,
  TrendingUp,
  Medal,
  ShieldCheck,
  Share2,
  Wallet,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'

const tiers = [
  {
    name: 'Bronze',
    color: 'from-orange-400 to-amber-600',
    badge: 'bg-orange-100 text-orange-700 border-orange-200',
    threshold: '0 conversões',
    benefits: [
      'Acesso ao Portal do Parceiro',
      'Link de indicação exclusivo',
      'Comissão fixa por venda convertida',
      'Banners de divulgação prontos',
    ],
  },
  {
    name: 'Prata',
    color: 'from-slate-300 to-slate-500',
    badge: 'bg-slate-200 text-slate-700 border-slate-300',
    threshold: '10 conversões',
    benefits: [
      'Tudo do nível Bronze',
      'Aumento de 10% no valor da comissão',
      'Prioridade no pagamento das comissões',
      'Relatório de desempenho detalhado',
    ],
  },
  {
    name: 'Ouro',
    color: 'from-yellow-300 to-yellow-500',
    badge: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    threshold: '25 conversões',
    benefits: [
      'Tudo do nível Prata',
      'Aumento de 20% no valor da comissão',
      'Gerente de conta dedicado',
      'Banners premium e materiais personalizados',
      'Reconhecimento em destaque no ranking',
    ],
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
    title: 'Indique clientes',
    description:
      'Quando alguém se cadastra pelo seu link, a indicação é registrada automaticamente no sistema.',
  },
  {
    icon: Wallet,
    title: 'Receba comissões',
    description:
      'A cada venda convertida, sua comissão é calculada e paga conforme as regras e seu nível de parceiro.',
  },
]

const rules = [
  'Cada parceiro recebe um link de indicação único e intransferível.',
  'A indicação é válida apenas quando o cliente se cadastra através do link do parceiro.',
  'A comissão é gerada somente após a conversão (venda concluída) da indicação.',
  'Indicações duplicadas (meso e-mail/telefone) são bloqueadas automaticamente.',
  'O nível do parceiro (Bronze, Prata ou Ouro) é atualizado conforme o número de conversões.',
  'O parceiro deve enviar Nota Fiscal para o recebimento de comissões pagas.',
  'Comissões pendentes podem ser acompanhadas em tempo real no Portal do Parceiro.',
  'O sistema reserva-se o direito de invalidar indicações em caso de fraude ou uso indevido.',
]

export default function AboutProgram() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 animate-fade-in">
      {/* Hero */}
      <div className="text-center mb-16">
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="w-14 h-14 flex items-center justify-center p-1 bg-slate-50 rounded-xl shadow-inner">
            <Logo className="w-full h-full" />
          </div>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
          Sobre o <span className="text-blue-700">Programa</span> de{' '}
          <span className="text-lime-600">Indicações</span>
        </h1>
        <p className="mt-5 text-lg text-slate-600 max-w-2xl mx-auto">
          Indique, conquiste e ganhe. Nosso programa de indicações recompensa quem ajuda a crescer
          nossa rede de clientes — quanto mais você indica, mais você ganha e mais benefícios
          desbloqueia.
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
          <p className="text-slate-500 mt-2">Quatro passos simples para começar a ganhar.</p>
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
            Níveis de Parceiro
          </h2>
          <p className="text-slate-500 mt-2">
            Suba de nível conforme suas conversões e desbloqueie mais benefícios.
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
                  <h3 className="text-xl font-bold text-slate-800">Nível {tier.name}</h3>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${tier.badge}`}
                  >
                    <Medal className="w-3.5 h-3.5" />
                    {tier.threshold}
                  </span>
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
              icon: Wallet,
              title: 'Comissões reais',
              desc: 'Receba comissão por cada venda convertida através do seu link de indicação.',
            },
            {
              icon: TrendingUp,
              title: 'Crescimento progressivo',
              desc: 'Quanto mais indicações convertem, maior seu nível e seus ganhos.',
            },
            {
              icon: ShieldCheck,
              title: 'Transparência total',
              desc: 'Acompanhe cada indicação e comissão em tempo real no Portal do Parceiro.',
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
              icon: Medal,
              title: 'Reconhecimento',
              desc: 'Parceiros Ouro ganham destaque e atendimento dedicado no programa.',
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
              Cadastre-se agora, receba seu link exclusivo e comece a ganhar comissões pelas suas
              indicações.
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
