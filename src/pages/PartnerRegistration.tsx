import { useState } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, UserPlus, Gift, TrendingUp, HeartHandshake, Camera, Upload } from 'lucide-react'
import Logo from '@/components/Logo'
import Footer from '@/components/Footer'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Label } from '@/components/ui/label'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { useSeo, SITE_URL } from '@/hooks/use-seo'

import pb from '@/lib/pocketbase/client'
import { extractFieldErrors } from '@/lib/pocketbase/errors'

const schema = z.object({
  name: z.string().min(2, 'O nome deve ter no mínimo 2 caracteres'),
  email: z.string().email('E-mail inválido'),
  phone: z.string().optional(),
  indicated_company: z.string().min(2, 'Informe a empresa ou produto que deseja indicar'),
})

type FormData = z.infer<typeof schema>

export default function PartnerRegistration() {
  useSeo({
    title: 'Seja um Parceiro | Sistema de Indicações',
    description:
      'Cadastre-se como parceiro no Sistema de Indicações. Indique produtos e serviços para sua rede de contatos e ganhe comissões atrativas a cada cliente convertido.',
    canonicalUrl: `${SITE_URL}/seja-um-parceiro`,
    noindex: false,
    ogType: 'website',
  })

  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string>('')

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '' },
  })

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      setPhotoFile(null)
      setPhotoPreview('')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Selecione um arquivo de imagem válido.', variant: 'destructive' })
      return
    }
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      const slug =
        data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') +
        '-' +
        Math.random().toString(36).substring(2, 6)

      const fd = new FormData()
      fd.append('name', data.name)
      fd.append('email', data.email)
      fd.append('phone', data.phone || '')
      fd.append('indicated_company', data.indicated_company)
      fd.append('invite_status', 'pending')
      fd.append('status', 'pending')
      fd.append('referral_code', slug)
      if (photoFile) fd.append('photo', photoFile)

      await pb.collection('customers').create(fd)
      setSuccess(true)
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

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-md shadow-xl border-0 ring-1 ring-slate-200">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-16 h-16 bg-blue-100 text-blue-600 flex items-center justify-center rounded-full mb-4">
              <Check className="h-8 w-8" />
            </div>
            <CardTitle className="text-2xl">Cadastro em Análise!</CardTitle>
            <CardDescription className="text-base mt-2">
              Recebemos suas informações com sucesso. Nossa equipe fará a análise do seu cadastro e
              em breve você receberá um e-mail com as próximas etapas.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col gap-3 mt-6">
            <Button variant="ghost" className="w-full" asChild>
              <Link to="/">Voltar para a página inicial</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between font-sans relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-[500px] bg-gradient-to-br from-primary/10 to-transparent -z-10" />

      <header className="h-20 bg-white/80 backdrop-blur-md border-b flex items-center justify-between px-6 shadow-sm z-10">
        <Link to="/" className="flex items-center gap-3 hover:opacity-95 transition-opacity">
          <Logo className="w-10 h-10" />
          <span className="font-bold text-slate-900 text-xl tracking-tight">
            Sistema de <span className="text-lime-600">Indicações</span>
          </span>
        </Link>
        <Button variant="outline" asChild>
          <Link to="/partner/login">Área do Parceiro</Link>
        </Button>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-12 md:py-20 grid lg:grid-cols-2 gap-12 items-center flex-1">
        <div className="space-y-8 animate-fade-in-up">
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Seja nosso Parceiro e <span className="text-primary">Ganhe Recompensas</span>
            </h1>
            <p className="mt-4 text-lg text-slate-600 max-w-lg">
              Indique nossos serviços para sua rede de contatos e seja recompensado a cada novo
              cliente que fechar negócio conosco.
            </p>
          </div>

          <div className="space-y-8">
            <div className="flex gap-4">
              <div className="w-12 h-12 rounded-xl bg-white shadow-sm ring-1 ring-slate-100 flex items-center justify-center shrink-0">
                <Gift className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-slate-900">Comissões Atrativas</h3>
                <p className="text-slate-600">
                  Ganhe uma comissão ou valor fixo para cada cliente convertido através da sua
                  indicação.
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-12 h-12 rounded-xl bg-white shadow-sm ring-1 ring-slate-100 flex items-center justify-center shrink-0">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-slate-900">
                  Acompanhamento em Tempo Real
                </h3>
                <p className="text-slate-600">
                  Tenha acesso a um painel exclusivo para monitorar o status das suas indicações e
                  seus ganhos.
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-12 h-12 rounded-xl bg-white shadow-sm ring-1 ring-slate-100 flex items-center justify-center shrink-0">
                <HeartHandshake className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-slate-900">Suporte Dedicado</h3>
                <p className="text-slate-600">
                  Conte com nossa equipe para ajudar você e seus indicados em cada etapa da jornada.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="animate-fade-in-up" style={{ animationDelay: '150ms' }}>
          <Card className="w-full max-w-md mx-auto shadow-xl border-0 ring-1 ring-slate-200 bg-white/80 backdrop-blur-sm">
            <CardHeader className="text-center pb-6">
              <div className="mx-auto w-12 h-12 bg-primary/10 text-primary flex items-center justify-center rounded-xl mb-4">
                <UserPlus className="h-6 w-6" />
              </div>
              <CardTitle className="text-2xl">Cadastre-se Agora</CardTitle>
              <CardDescription>
                Preencha o formulário abaixo para solicitar sua entrada no programa.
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
                          <Input placeholder="Seu nome" {...field} className="bg-white" />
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
                          <Input
                            placeholder="seu@email.com"
                            type="email"
                            {...field}
                            className="bg-white"
                          />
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
                            className="bg-white"
                            onChange={(e) => handlePhoneChange(e, field.onChange)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="indicated_company"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Empresa ou Produto que deseja indicar</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Ex.: Padaria do João, Serviço de Limpeza..."
                            {...field}
                            className="bg-white"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="space-y-2">
                    <Label>Foto (Opcional)</Label>
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <Avatar className="w-16 h-16 ring-2 ring-slate-200">
                          {photoPreview ? (
                            <AvatarImage src={photoPreview} alt="Pré-visualização" />
                          ) : null}
                          <AvatarFallback className="bg-slate-100 text-slate-400">
                            <Camera className="w-6 h-6" />
                          </AvatarFallback>
                        </Avatar>
                      </div>
                      <Label
                        htmlFor="photo-upload"
                        className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-primary hover:underline"
                      >
                        <Upload className="w-4 h-4" />
                        {photoFile ? 'Trocar foto' : 'Enviar foto'}
                      </Label>
                      <Input
                        id="photo-upload"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={handlePhotoChange}
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      Sua foto aparecerá na sua página de indicação. Formatos: JPG, PNG ou WEBP.
                    </p>
                  </div>
                  <Button type="submit" className="w-full mt-6" size="lg" disabled={loading}>
                    {loading ? 'Enviando...' : 'Solicitar Entrada'}
                  </Button>
                </form>
              </Form>
            </CardContent>
            <CardFooter className="justify-center border-t p-4 mt-2">
              <p className="text-sm text-slate-500 text-center">
                Já é parceiro?{' '}
                <Link to="/partner/login" className="text-primary hover:underline font-medium">
                  Faça login aqui
                </Link>
              </p>
            </CardFooter>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  )
}
