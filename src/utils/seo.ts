export interface SeoConfig {
  title?: string
  description?: string
  canonicalUrl?: string
  noindex?: boolean
  ogType?: 'website' | 'article' | 'profile'
  ogImage?: string
  ogImageAlt?: string
}

export const SITE_URL = 'https://sistemadeindicacoes.com.br'
export const DEFAULT_TITLE = 'Sistema de Indicações'
export const DEFAULT_DESCRIPTION =
  'Participe do nosso programa de indicações. Indique clientes e ganhe comissões e recompensas exclusivas!'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`

function setOrCreateMeta(selector: string, attrName: string, attrVal: string, contentVal: string) {
  let el = document.querySelector(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrVal)
    document.head.appendChild(el)
  }
  el.setAttribute('content', contentVal)
}

function removeMeta(selector: string) {
  const el = document.querySelector(selector)
  if (el) {
    el.remove()
  }
}

export function updateSeo(config: SeoConfig = {}): void {
  if (typeof document === 'undefined') return

  const title = config.title ? `${config.title}` : DEFAULT_TITLE
  document.title = title

  const description = config.description || DEFAULT_DESCRIPTION
  setOrCreateMeta('meta[name="description"]', 'name', 'description', description)

  // Canonical Link
  let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
  if (config.canonicalUrl) {
    if (!canonicalEl) {
      canonicalEl = document.createElement('link')
      canonicalEl.setAttribute('rel', 'canonical')
      document.head.appendChild(canonicalEl)
    }
    canonicalEl.setAttribute('href', config.canonicalUrl)
  } else if (canonicalEl) {
    // If explicitly no canonical requested or undefined, remove existing to prevent wrong canonical
    canonicalEl.remove()
  }

  // Robots meta (index/noindex)
  if (config.noindex) {
    setOrCreateMeta('meta[name="robots"]', 'name', 'robots', 'noindex, nofollow')
  } else {
    // Permite indexação
    setOrCreateMeta('meta[name="robots"]', 'name', 'robots', 'index, follow')
  }

  // Open Graph
  const ogUrl =
    config.canonicalUrl ||
    (typeof window !== 'undefined' ? `${SITE_URL}${window.location.pathname}` : SITE_URL)
  setOrCreateMeta('meta[property="og:title"]', 'property', 'og:title', title)
  setOrCreateMeta('meta[property="og:description"]', 'property', 'og:description', description)
  setOrCreateMeta('meta[property="og:url"]', 'property', 'og:url', ogUrl)
  setOrCreateMeta('meta[property="og:type"]', 'property', 'og:type', config.ogType || 'website')
  setOrCreateMeta('meta[property="og:site_name"]', 'property', 'og:site_name', DEFAULT_TITLE)
  setOrCreateMeta(
    'meta[property="og:image"]',
    'property',
    'og:image',
    config.ogImage || DEFAULT_OG_IMAGE,
  )

  // Twitter Card
  setOrCreateMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image')
  setOrCreateMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title)
  setOrCreateMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description)
  setOrCreateMeta(
    'meta[name="twitter:image"]',
    'name',
    'twitter:image',
    config.ogImage || DEFAULT_OG_IMAGE,
  )
}
