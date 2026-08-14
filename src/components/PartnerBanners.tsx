import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Download, ImageIcon, Share2, Copy } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface BannerSpec {
  id: string
  label: string
  format: string
  width: number
  height: number
  variant: 'gradient' | 'dark' | 'light'
}

const BANNERS: BannerSpec[] = [
  {
    id: 'instagram-feed',
    label: 'Instagram / Post Quadrado',
    format: '1080 × 1080',
    width: 1080,
    height: 1080,
    variant: 'gradient',
  },
  {
    id: 'instagram-story',
    label: 'Instagram Story / Reels',
    format: '1080 × 1920',
    width: 1080,
    height: 1920,
    variant: 'dark',
  },
  {
    id: 'facebook-post',
    label: 'Facebook / LinkedIn',
    format: '1200 × 630',
    width: 1200,
    height: 630,
    variant: 'light',
  },
  {
    id: 'whatsapp-square',
    label: 'WhatsApp / Imagem de divulgação',
    format: '1080 × 1080',
    width: 1080,
    height: 1080,
    variant: 'gradient',
  },
]

interface PartnerBannersProps {
  customer: {
    name: string
    referral_code: string
    indicated_company?: string
  }
}

const LOGO_SVG = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
    <defs>
      <linearGradient id="lr" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#2563eb" />
        <stop offset="100%" stop-color="#1d4ed8" />
      </linearGradient>
      <linearGradient id="ln" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#1d4ed8" />
        <stop offset="100%" stop-color="#0f3c9e" />
      </linearGradient>
      <linearGradient id="lg" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#65a30d" />
        <stop offset="100%" stop-color="#4d7c0f" />
      </linearGradient>
      <linearGradient id="lbg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#84cc16" />
        <stop offset="100%" stop-color="#65a30d" />
      </linearGradient>
    </defs>
    <g>
      <path d="M 150,260 A 130,130 0 1,1 350,260" fill="none" stroke="url(#lr)" stroke-width="26" stroke-linecap="round" />
      <rect x="190" y="235" width="22" height="30" rx="5" fill="url(#lg)" />
      <rect x="222" y="210" width="22" height="55" rx="5" fill="url(#lg)" />
      <rect x="254" y="185" width="22" height="80" rx="5" fill="url(#lg)" />
      <rect x="286" y="150" width="22" height="115" rx="5" fill="url(#lg)" />
      <path d="M 185,220 Q 240,180 320,120" fill="none" stroke="url(#lbg)" stroke-width="12" stroke-linecap="round" />
      <polygon points="328,110 300,120 320,140" fill="url(#lbg)" />
      <g transform="translate(210, 260)">
        <rect x="0" y="20" width="80" height="55" rx="8" fill="url(#lg)" />
        <rect x="-4" y="10" width="88" height="16" rx="4" fill="url(#lbg)" />
        <rect x="33" y="10" width="14" height="65" fill="#ffffff" opacity="0.95" />
        <rect x="0" y="38" width="80" height="12" fill="#ffffff" opacity="0.95" />
        <path d="M 40,10 C 20,-12 10,8 35,10 Z" fill="url(#lbg)" />
        <path d="M 40,10 C 60,-12 70,8 45,10 Z" fill="url(#lbg)" />
        <circle cx="40" cy="10" r="5" fill="#ffffff" />
      </g>
      <g transform="translate(250, 100)">
        <circle cx="0" cy="0" r="32" fill="url(#ln)" />
        <circle cx="0" cy="-7" r="10" fill="#ffffff" />
        <path d="M -18,18 C -18,7 18,7 18,18 Z" fill="#ffffff" />
      </g>
      <g transform="translate(145, 260)">
        <circle cx="0" cy="0" r="32" fill="url(#ln)" />
        <circle cx="0" cy="-7" r="10" fill="#ffffff" />
        <path d="M -18,18 C -18,7 18,7 18,18 Z" fill="#ffffff" />
      </g>
      <g transform="translate(355, 260)">
        <circle cx="0" cy="0" r="32" fill="url(#ln)" />
        <circle cx="0" cy="-7" r="10" fill="#ffffff" />
        <path d="M -18,18 C -18,7 18,7 18,18 Z" fill="#ffffff" />
      </g>
    </g>
  </svg>
`

// Inline base64 of the logo SVG so it can be drawn onto a canvas via drawImage.
function buildLogoDataUrl(): string {
  try {
    const b64 = window.btoa(unescape(encodeURIComponent(LOGO_SVG)))
    return 'data:image/svg+xml;base64,' + b64
  } catch (e) {
    return ''
  }
}

function loadLogo(): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = buildLogoDataUrl()
  })
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(' ')
  let line = ''
  let currentY = y
  for (const word of words) {
    const test = line ? line + ' ' + word : word
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, currentY)
      currentY += lineHeight
      line = word
    } else {
      line = test
    }
  }
  if (line) ctx.fillText(line, x, currentY)
  return currentY
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  spec: BannerSpec,
  logo: HTMLImageElement,
  partnerName: string,
  referralCode: string,
  indicatedCompany: string,
) {
  const { width: w, height: h, variant } = spec

  // Background
  if (variant === 'gradient') {
    const grad = ctx.createLinearGradient(0, 0, w, h)
    grad.addColorStop(0, '#0f2942')
    grad.addColorStop(0.55, '#1d4ed8')
    grad.addColorStop(1, '#1e3a8a')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  } else if (variant === 'dark') {
    ctx.fillStyle = '#0f2942'
    ctx.fillRect(0, 0, w, h)
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, 'rgba(29,78,216,0.35)')
    grad.addColorStop(1, 'rgba(15,41,66,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  } else {
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, w, h)
    const grad = ctx.createLinearGradient(0, 0, w, 0)
    grad.addColorStop(0, 'rgba(29,78,216,0.08)')
    grad.addColorStop(1, 'rgba(132,204,22,0.10)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  }

  const isLight = variant === 'light'
  const textColor = isLight ? '#0f2942' : '#ffffff'
  const accentColor = '#84cc16'
  const mutedColor = isLight ? '#475569' : 'rgba(255,255,255,0.85)'

  // Logo (top-left or centered depending on format)
  const logoSize = Math.round(Math.min(w, h) * 0.16)
  const pad = Math.round(w * 0.06)
  ctx.drawImage(logo, pad, pad, logoSize, logoSize)

  // Brand text next to logo
  ctx.fillStyle = textColor
  ctx.textBaseline = 'middle'
  const brandSize = Math.round(w * 0.035)
  ctx.font = `700 ${brandSize}px Inter, sans-serif`
  ctx.fillText('Sistema de ', pad + logoSize + pad * 0.4, pad + logoSize * 0.4)
  const brandWidth = ctx.measureText('Sistema de ').width
  ctx.fillStyle = accentColor
  ctx.fillText('Indicações', pad + logoSize + pad * 0.4 + brandWidth, pad + logoSize * 0.4)

  // Headline
  const headlineSize = Math.round(w * 0.075)
  ctx.fillStyle = textColor
  ctx.font = `800 ${headlineSize}px Inter, sans-serif`
  ctx.textBaseline = 'top'
  const headlineY = h * 0.4
  wrapText(ctx, 'Indique e Ganhe', pad, headlineY, w - pad * 2, headlineSize * 1.15)

  // Subheadline
  const subSize = Math.round(w * 0.035)
  ctx.fillStyle = mutedColor
  ctx.font = `500 ${subSize}px Inter, sans-serif`
  const firstName = partnerName.split(' ')[0] || 'Parceiro'
  const subText = indicatedCompany
    ? `${firstName} indicou ${indicatedCompany} para você!`
    : `${firstName} tem um benefício exclusivo para você.`
  wrapText(ctx, subText, pad, headlineY + headlineSize * 1.4, w - pad * 2, subSize * 1.3)

  // Referral code chip
  const chipY = h - pad - Math.round(h * 0.1)
  const chipH = Math.round(h * 0.1)
  ctx.fillStyle = isLight ? '#0f2942' : 'rgba(255,255,255,0.12)'
  ctx.beginPath()
  const r = chipH / 2
  ctx.roundRect(pad, chipY, w - pad * 2, chipH, r)
  ctx.fill()

  const labelSize = Math.round(chipH * 0.22)
  ctx.fillStyle = isLight ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.7)'
  ctx.font = `600 ${labelSize}px Inter, sans-serif`
  ctx.textBaseline = 'middle'
  ctx.fillText('USE O CÓDIGO', pad + chipH * 0.5, chipY + chipH * 0.32)

  const codeSize = Math.round(chipH * 0.42)
  ctx.fillStyle = accentColor
  ctx.font = `800 ${codeSize}px Inter, sans-serif`
  ctx.fillText(referralCode, pad + chipH * 0.5, chipY + chipH * 0.66)

  // Footer hint
  const footSize = Math.round(w * 0.022)
  ctx.fillStyle = mutedColor
  ctx.font = `500 ${footSize}px Inter, sans-serif`
  ctx.textAlign = 'right'
  ctx.fillText('Cadastre-se pelo link do parceiro', w - pad, chipY - footSize * 1.6)
  ctx.textAlign = 'left'
}

export default function PartnerBanners({ customer }: PartnerBannersProps) {
  const { toast } = useToast()
  const canvasRefs = useRef<Record<string, HTMLCanvasElement | null>>({})
  const [logoLoaded, setLogoLoaded] = useState<HTMLImageElement | null>(null)
  const [ready, setReady] = useState(false)

  const referralUrl = `${window.location.origin}/ref/${customer.referral_code}`

  useEffect(() => {
    let cancelled = false
    loadLogo()
      .then((img) => {
        if (cancelled) return
        setLogoLoaded(img)
      })
      .catch(() => {
        if (cancelled) return
        setLogoLoaded(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!logoLoaded) return
    for (const spec of BANNERS) {
      const canvas = canvasRefs.current[spec.id]
      if (!canvas) continue
      canvas.width = spec.width
      canvas.height = spec.height
      const ctx = canvas.getContext('2d')
      if (!ctx) continue
      drawBanner(
        ctx,
        spec,
        logoLoaded,
        customer.name,
        customer.referral_code,
        customer.indicated_company || '',
      )
    }
    setReady(true)
  }, [logoLoaded, customer])

  const handleDownload = (spec: BannerSpec) => {
    const canvas = canvasRefs.current[spec.id]
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast({ title: 'Não foi possível gerar o banner.', variant: 'destructive' })
        return
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `banner-${spec.id}-${customer.referral_code}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast({ title: 'Banner baixado!', description: spec.label })
    }, 'image/png')
  }

  const handleShare = async (spec: BannerSpec) => {
    const canvas = canvasRefs.current[spec.id]
    if (!canvas) return
    try {
      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      )
      if (!blob) throw new Error('no blob')
      const file = new File([blob], `banner-${spec.id}.png`, { type: 'image/png' })
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean
        share?: (data: ShareData) => Promise<void>
      }
      if (nav.canShare && nav.canShare({ files: [file] })) {
        await nav.share({
          files: [file],
          title: 'Minha indicação',
          text: `Use meu código ${customer.referral_code} e ganhe! ${referralUrl}`,
        })
        return
      }
      await navigator.clipboard.writeText(
        `Use meu código ${customer.referral_code} e ganhe! ${referralUrl}`,
      )
      toast({ title: 'Link copiado!', description: 'Compartilhe nas suas redes.' })
    } catch (e) {
      toast({ title: 'Não foi possível compartilhar.', variant: 'destructive' })
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl)
      toast({ title: 'Link de indicação copiado!' })
    } catch (e) {
      toast({ title: 'Não foi possível copiar.', variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-subtle bg-blue-50/60">
        <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ImageIcon className="w-5 h-5 text-blue-700 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold text-slate-800">Banners de divulgação</p>
              <p className="text-sm text-slate-500">
                Baixe banners prontos com a marca do sistema e seu código de indicação para divulgar
                nas redes sociais.
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={handleCopyLink} className="flex-shrink-0">
            <Copy className="w-4 h-4 mr-2" />
            Copiar link
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {BANNERS.map((spec) => (
          <Card key={spec.id} className="border-0 shadow-elevation overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-primary" />
                {spec.label}
              </CardTitle>
              <CardDescription>
                {spec.format} px · PNG · Inclui seu código{' '}
                <span className="font-mono font-semibold text-slate-700">
                  {customer.referral_code}
                </span>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-slate-100 rounded-xl p-3 flex items-center justify-center min-h-[180px]">
                <canvas
                  ref={(el) => {
                    canvasRefs.current[spec.id] = el
                  }}
                  className="max-w-full max-h-[260px] rounded-lg shadow-md"
                  style={{ aspectRatio: `${spec.width} / ${spec.height}` }}
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button onClick={() => handleDownload(spec)} disabled={!ready} className="flex-1">
                  <Download className="w-4 h-4 mr-2" />
                  Baixar PNG
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleShare(spec)}
                  disabled={!ready}
                  className="flex-1"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Compartilhar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
