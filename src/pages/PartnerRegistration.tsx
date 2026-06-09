import { useState } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Copy, ArrowRight, UserPlus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { useToast } from '@/hooks/use-toast'

import pb from '@/lib/pocketbase/client'
import { extractFieldErrors } from '@/lib/pocketbase/errors'

const schema = z.object({
  name: z.string().min(2, 'O nome deve ter no mínimo 2 caracteres'),
  email: z.string().email('E-mail inválido'),
  phone: z.string().optional(),
})

type FormData = z.infer<typeof schema>

export default function PartnerRegistration() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [successData, setSuccessData] = useState<{ code: string } | null>(null)
  const [copied, setCopied] = useState(false)

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '' },
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      const record = await pb.collection('customers').create({
        name: data.name,
        email: data.email,
        phone: data.phone,
        invite_status: 'pending',
      })
      setSuccessData({ code: record.referral_code })
    } catch (error: any) {
      const fieldErrors = extractFieldErrors(error)
      if (
        fieldErrors.email ||
        error.message?.includes('UNIQUE constraint failed') ||
        error.status === 400
      ) {
        form.setError('email', { message: 'Este e-mail já está cadastrado ou inválido.' })
      } else {
        toast({
          title: 'Erro ao realizar cadastro',
          description: 'Verifique os dados e tente novamente.',
          variant: 'destructive',
        })
      }
    } finally {
      setLoading(false)
    }
  }

  const handlePhoneChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    onChange: (v: string) => void,
  ) => {
    let val = e.target.value.replace(/\D/g, '')
    if (val.length > 11) val = val.slice(0, 11)
    if (val.length > 2) {
      val = `(${val.slice(0, 2)}) ${val.slice(2)}`
    }
    if (val.length > 10) {
      val = `${val.slice(0, 10)}-${val.slice(10)}`
    }
    onChange(val)
  }

  const copyToClipboard = () => {
    if (!successData?.code) return
    navigator.clipboard.writeText(successData.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast({
      title: 'Código copiado!',
      description: 'Código de indicação copiado para a área de transferência.',
    })
  }

  if (successData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4">
        <Card className="w-full max-w-md shadow-lg border-primary/20">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-16 h-16 bg-green-100 text-green-600 flex items-center justify-center rounded-full mb-4">
              <Check className="h-8 w-8" />
            </div>
            <CardTitle className="text-2xl">Cadastro realizado com sucesso!</CardTitle>
            <CardDescription className="text-base mt-2">
              Você já pode começar a indicar novos clientes e ganhar recompensas.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-4">
            <div className="bg-muted p-4 rounded-lg space-y-3">
              <Label className="text-center block text-muted-foreground">
                Seu código de indicação é:
              </Label>
              <div className="flex gap-2">
                <Input
                  value={successData.code}
                  readOnly
                  className="font-mono text-center font-bold text-lg bg-background"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={copyToClipboard}
                  title="Copiar código"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button className="w-full" size="lg" asChild>
              <Link to={`/client/${successData.code}`}>
                Acessar meu painel <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button variant="ghost" className="w-full" asChild>
              <Link to={`/ref/${successData.code}`}>Ver página de indicação pública</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-primary/10 text-primary flex items-center justify-center rounded-lg">
              <UserPlus className="h-5 w-5" />
            </div>
            <CardTitle className="text-2xl">Seja um Parceiro</CardTitle>
          </div>
          <CardDescription>
            Cadastre-se no nosso programa de indicações e ganhe recompensas a cada novo cliente que
            você trouxer.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome completo</FormLabel>
                    <FormControl>
                      <Input placeholder="Seu nome" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>E-mail</FormLabel>
                    <FormControl>
                      <Input placeholder="seu@email.com" type="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Telefone (Opcional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="(00) 00000-0000"
                        {...field}
                        onChange={(e) => handlePhoneChange(e, field.onChange)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full mt-6" size="lg" disabled={loading}>
                {loading ? 'Cadastrando...' : 'Finalizar Cadastro'}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="justify-center border-t p-4 mt-2">
          <p className="text-sm text-muted-foreground text-center">
            Já é parceiro?{' '}
            <Link to="/partner/login" className="text-primary hover:underline font-medium">
              Faça login
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}
