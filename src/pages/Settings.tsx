import { useEffect, useState } from 'react'
import { getSettings, updateSettings } from '@/services/settings'
import { RecordModel } from 'pocketbase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'

export default function Settings() {
  const [settings, setSettings] = useState<RecordModel | null>(null)
  const [formData, setFormData] = useState({
    reward_type: 'fixed',
    reward_amount: 0,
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
          reward_type: data.reward_type,
          reward_amount: data.reward_amount,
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
        reward_type: formData.reward_type,
        reward_amount: Number(formData.reward_amount),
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
            <CardTitle>Regra de Recompensa</CardTitle>
            <CardDescription>
              Esta regra será aplicada automaticamente quando uma indicação for convertida.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Tipo de Recompensa</Label>
                <Select
                  value={formData.reward_type}
                  onValueChange={(v) => setFormData({ ...formData, reward_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed">Valor Fixo (R$)</SelectItem>
                    <SelectItem value="percentage">Porcentagem da Venda (%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Valor / Porcentagem</Label>
                <Input
                  type="number"
                  step="0.01"
                  required
                  value={formData.reward_amount}
                  onChange={(e) =>
                    setFormData({ ...formData, reward_amount: Number(e.target.value) })
                  }
                />
              </div>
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
