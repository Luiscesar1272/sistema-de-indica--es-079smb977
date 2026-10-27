import { useEffect } from 'react'
import { updateSeo, SeoConfig, DEFAULT_TITLE, DEFAULT_DESCRIPTION, SITE_URL } from '@/utils/seo'

export function useSeo(config: SeoConfig) {
  useEffect(() => {
    updateSeo(config)

    return () => {
      // Cleanup / reset to default safe state
      updateSeo({
        title: DEFAULT_TITLE,
        description: DEFAULT_DESCRIPTION,
        canonicalUrl: undefined,
        noindex: true, // Default to noindex when navigating away unless next page sets index
      })
    }
  }, [
    config.title,
    config.description,
    config.canonicalUrl,
    config.noindex,
    config.ogType,
    config.ogImage,
    config.ogImageAlt,
  ])
}

export { updateSeo, SITE_URL }
