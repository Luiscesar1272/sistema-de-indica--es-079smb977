import { useEffect, useState } from 'react'

import { useSeo } from '@/hooks/use-seo'

const SitemapView = () => {
  useSeo({
    title: 'Sitemap XML | Sistema de Indicações',
    noindex: true,
  })

  const [xmlContent, setXmlContent] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchSitemap = async () => {
      try {
        const pbUrl = import.meta.env.VITE_POCKETBASE_URL || ''
        // Fetch dynamic sitemap from backend
        const res = await fetch(`${pbUrl}/backend/v1/sitemap`)
        if (res.ok) {
          const text = await res.text()
          setXmlContent(text)
        } else {
          // Fallback to static sitemap in public/
          const fallbackRes = await fetch('/sitemap.xml')
          if (fallbackRes.ok) {
            const fallbackText = await fallbackRes.text()
            setXmlContent(fallbackText)
          } else {
            setError('Não foi possível carregar o sitemap.')
          }
        }
      } catch (err: any) {
        // Fallback to static sitemap in public/
        try {
          const fallbackRes = await fetch('/sitemap.xml')
          if (fallbackRes.ok) {
            const fallbackText = await fallbackRes.text()
            setXmlContent(fallbackText)
          } else {
            setError(err?.message || 'Erro ao carregar o sitemap.')
          }
        } catch {
          setError(err?.message || 'Erro ao carregar o sitemap.')
        }
      }
    }

    fetchSitemap()
  }, [])

  if (error) {
    return (
      <div style={{ padding: '2rem', fontFamily: 'monospace', color: '#c00' }}>
        <h3>Erro ao carregar sitemap.xml</h3>
        <p>{error}</p>
      </div>
    )
  }

  if (!xmlContent) {
    return (
      <div style={{ padding: '2rem', fontFamily: 'monospace', color: '#666' }}>
        Carregando sitemap.xml...
      </div>
    )
  }

  return (
    <pre
      style={{
        margin: 0,
        padding: '1.5rem',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-all',
        fontFamily: 'Consolas, Monaco, "Courier New", monospace',
        fontSize: '13px',
        lineHeight: 1.5,
        backgroundColor: '#1e1e1e',
        color: '#d4d4d4',
        minHeight: '100vh',
      }}
    >
      {xmlContent}
    </pre>
  )
}

export default SitemapView
