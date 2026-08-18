import { useEffect, useState } from 'react'
import { getSettings, updateSettings, SettingsModel } from '@/services/settings'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'

interface SettingsFormData {
  reward_amount_bronze: number
  reward_amount_silver: number
  reward_amount_gold: number
  email_subject: string
  email_body: string
  welcome_email_subject: string
  welcome_email_body: string
  tier_upgrade_email_subject: string
  tier_upgrade_email_body: string
  churn_followup_subject: string
  churn_followup_body: string
}

const tierCards = [
  {
    key: 'reward_amount_bronze' as const,
    name: 'Bronze',
    emoji: '🥉',
    accent: 'border-amber-200',
    ring: 'focus-within:ring-amber-200',
    badge: 'bg-amber-100 text-amber-700 border-amber-200',
    desc: 'Comissão para parceiros nível Bronze.',
  },
  {
    key: 'reward_amount_silver' as const,
    name: 'Prata',
    emoji: '🥈',
    accent: 'border-slate-300',
    ring: 'focus-within:ring-slate-300',
    badge: 'bg-slate-200 text-slate-700 border-slate-300',
    desc: 'Comissão para parceiros nível Prata.',
  },
  {
    key: 'reward_amount_gold' as const,
    name: 'Ouro',
    emoji: '🥇',
    accent: 'border-yellow-200',
    ring: 'focus-within:ring-yellow-200',
    badge: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    desc: 'Comissão para parceiros nível Ouro.',
  },
]

export default function Settings() {
  const [settings, setSettings] = useState<SettingsModel | null>(null)
  const [formData, setFormData] = useState<SettingsFormData>({
    reward_amount_bronze: 10,
    reward_amount_silver: 15,
    reward_amount_gold: 20,
    email_subject: '',
    email_body: '',
    welcome_email_subject: '',
    welcome_email_body: '',
    tier_upgrade_email_subject: '',
    tier_upgrade_email_body: '',
    churn_followup_subject: '',
    churn_followup_body: '',
  })
  const { toast } = useToast()

  useEffect(() => {
    const load = async () => {
      const data = await getSettings()
      if (data) {
        setSettings(data)
        setFormData({
          reward_amount_bronze: data.reward_amount_bronze ?? 10,
          reward_amount_silver: data.reward_amount_silver ?? 15,
          reward_amount_gold: data.reward_amount_gold ?? 20,
          email_subject: data.email_subject || '',
          email_body: data.email_body || '',
          welcome_email_subject: data.welcome_email_subject || '',
          welcome_email_body: data.welcome_email_body || '',
          tier_upgrade_email_subject: data.tier_upgrade_email_subject || '',
          tier_upgrade_email_body: data.tier_upgrade_email_body || '',
          churn_followup_subject: data.churn_followup_subject || '',
          churn_followup_body: data.churn_followup_body || '',
        })
      }
    }
    load()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!settings) return
    try {
      await updateSettings(settings.id, {
        reward_type: 'percentage',
        reward_amount_bronze: Number(formData.reward_amount_bronze),
        reward_amount_silver: Number(formData.reward_amount_silver),
        reward_amount_gold: Number(formData.reward_amount_gold),
        email_subject: formData.email_subject,
        email_body: formData.email_body,
        welcome_email_subject: formData.welcome_email_subject,
        welcome_email_body: formData.welcome_email_body,
        tier_upgrade_email_subject: formData.tier_upgrade_email_subject,
        tier_upgrade_email_body: formData.tier_upgrade_email_body,
        churn_followup_subject: formData.churn_followup_subject,
        churn_followup_body: formData.churn_followup_body,
      })
      toast({ title: 'Configurações salvas' })
    } catch (err) {
      toast({ title: 'Erro ao salvar', variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl pb-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Configurações Gerais</h1>
        <p className="text-slate-500 text-sm">
          Ajuste as regras de recompensa e os templates de comunicação com os clientes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="shadow-subtle border-0">
          <CardHeader>
            <CardTitle>Comissões por Nível</CardTitle>
            <CardDescription>
              Defina o percentual de comissão para cada nível de parceiro. A comissão correspondente
              ao tier atual do parceiro é aplicada automaticamente quando uma indicação é
              convertida.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {tierCards.map((tier) => (
                <div
                  key={tier.key}
                  className={`rounded-xl border ${tier.accent} bg-white p-4 space-y-3 ${tier.ring} focus-within:ring-2 transition-shadow`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl leading-none" aria-hidden>
                        {tier.emoji}
                      </span>
                      <span className="font-semibold text-slate-800">{tier.name}</span>
                    </div>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${tier.badge}`}
                    >
                      {tier.name}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{tier.desc}</p>
                  <div className="space-y-1.5">
                    <Label htmlFor={tier.key}>Comissão (%)</Label>
                    <div className="relative">
                      <Input
                        id={tier.key}
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        required
                        value={formData[tier.key]}
                        onChange={(e) =>
                          setFormData({ ...formData, [tier.key]: Number(e.target.value) })
                        }
                        className="pr-8"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                        %
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-subtle border-0">
          <CardHeader>
            <CardTitle>Template de Email (Convite)</CardTitle>
            <CardDescription>
              Personalize o email enviado aos clientes convidando-os para o programa. <br />
              Variáveis disponíveis: <strong>{`{nome}`}</strong> (nome do cliente),{' '}
              <strong>{`{link}`}</strong> (link de indicação).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Assunto do Email</Label>
              <Input
                required
                value={formData.email_subject}
                onChange={(e) => setFormData({ ...formData, email_subject: e.target.value })}
                placeholder="Ex: Participe do nosso programa de indicações!"
              />
            </div>
            <div className="space-y-2">
              <Label>Corpo do Email (HTML)</Label>
              <Textarea
                required
                rows={8}
                value={formData.email_body}
                onChange={(e) => setFormData({ ...formData, email_body: e.target.value })}
                placeholder="<h2>Olá, {nome}!</h2>..."
                className="font-mono text-sm"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-subtle border-0">
          <CardHeader>
            <CardTitle>Configurações de E-mail (Boas-vindas)</CardTitle>
            <CardDescription>
              Personalize o email de boas-vindas enviado a novos leads e ao aprovar um parceiro.{' '}
              <br />
              Variáveis disponíveis: <strong>{`{{name}}`}</strong> (nome do lead/parceiro),{' '}
              <strong>{`{{referral_code}}`}</strong> (código de indicação, apenas para parceiros).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Assunto do Email</Label>
              <Input
                value={formData.welcome_email_subject || ''}
                onChange={(e) =>
                  setFormData({ ...formData, welcome_email_subject: e.target.value })
                }
                placeholder="Ex: Seu cadastro foi aprovado!"
              />
            </div>
            <div className="space-y-2">
              <Label>Corpo do Email (HTML)</Label>
              <Textarea
                rows={8}
                value={formData.welcome_email_body || ''}
                onChange={(e) => setFormData({ ...formData, welcome_email_body: e.target.value })}
                placeholder="<h2>Olá, {{name}}!</h2>..."
                className="font-mono text-sm"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-subtle border-0">
          <CardHeader>
            <CardTitle>Gamificação: Email de Subida de Nível</CardTitle>
            <CardDescription>
              Email enviado automaticamente quando o parceiro muda de tier (Bronze, Silver, Gold).
              <br />
              Variáveis: <strong>{`{{name}}`}</strong> e <strong>{`{{tier}}`}</strong>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Assunto do Email</Label>
              <Input
                value={formData.tier_upgrade_email_subject}
                onChange={(e) =>
                  setFormData({ ...formData, tier_upgrade_email_subject: e.target.value })
                }
                placeholder="Ex: Parabéns, {{name}}! Você subiu para o nível {{tier}}!"
              />
            </div>
            <div className="space-y-2">
              <Label>Corpo do Email (HTML)</Label>
              <Textarea
                rows={6}
                value={formData.tier_upgrade_email_body}
                onChange={(e) =>
                  setFormData({ ...formData, tier_upgrade_email_body: e.target.value })
                }
                placeholder="<h2>Parabéns pelo novo nível: {{tier}}!</h2>..."
                className="font-mono text-sm"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-subtle border-0">
          <CardHeader>
            <CardTitle>Acompanhamento de Churn (Leads Pendentes)</CardTitle>
            <CardDescription>
              Email de follow-up para recuperar leads parados há mais de 7 dias.
              <br />
              Variáveis: <strong>{`{{name}}`}</strong>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Assunto do Email</Label>
              <Input
                value={formData.churn_followup_subject}
                onChange={(e) =>
                  setFormData({ ...formData, churn_followup_subject: e.target.value })
                }
                placeholder="Ex: Sentimos sua falta, {{name}}!"
              />
            </div>
            <div className="space-y-2">
              <Label>Corpo do Email (HTML)</Label>
              <Textarea
                rows={6}
                value={formData.churn_followup_body}
                onChange={(e) => setFormData({ ...formData, churn_followup_body: e.target.value })}
                placeholder="<h2>Ainda tem interesse?</h2>..."
                className="font-mono text-sm"
              />
            </div>
          </CardContent>
        </Card>

        <Button type="submit" className="shadow-md">
          Salvar Configurações
        </Button>
      </form>
    </div>
  )
}
