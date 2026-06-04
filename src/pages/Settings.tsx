import { useEffect, useState } from 'react'
import { getSettings, updateSettings } from '@/services/settings'
import { RecordModel } from 'pocketbase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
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
  const [formData, setFormData] = useState({ reward_type: 'fixed', reward_amount: 0 })
  const { toast } = useToast()

  useEffect(() => {
    const load = async () => {
      const data = await getSettings()
      if (data) {
        setSettings(data)
        setFormData({ reward_type: data.reward_type, reward_amount: data.reward_amount })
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
      })
      toast({ title: 'Configurações salvas' })
    } catch (err) {
      toast({ title: 'Erro ao salvar', variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Configurações de Recompensa</h1>
        <p className="text-slate-500 text-sm">
          Defina a regra para premiar seus clientes por indicações convertidas.
        </p>
      </div>

      <Card className="shadow-subtle border-0">
        <CardHeader>
          <CardTitle>Regra Padrão</CardTitle>
          <CardDescription>
            Esta regra será aplicada automaticamente quando uma indicação for convertida.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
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
            <Button type="submit" className="shadow-md">
              Salvar Alterações
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
