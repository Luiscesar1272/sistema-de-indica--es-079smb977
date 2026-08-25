routerAdd('GET', '/backend/v1/sitemap', (e) => {
  try {
    const baseUrl = 'https://sistemadeindicacoes.com.br'
    const today = new Date().toISOString().split('T')[0]

    // XML header and root opening
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'

    // Static routes
    // 1. /sobre (0.9, weekly)
    xml += '  <url>\n'
    xml += '    <loc>' + baseUrl + '/sobre</loc>\n'
    xml += '    <lastmod>' + today + '</lastmod>\n'
    xml += '    <changefreq>weekly</changefreq>\n'
    xml += '    <priority>0.9</priority>\n'
    xml += '  </url>\n'

    // 2. /seja-um-parceiro (0.9, weekly)
    xml += '  <url>\n'
    xml += '    <loc>' + baseUrl + '/seja-um-parceiro</loc>\n'
    xml += '    <lastmod>' + today + '</lastmod>\n'
    xml += '    <changefreq>weekly</changefreq>\n'
    xml += '    <priority>0.9</priority>\n'
    xml += '  </url>\n'

    // 3. /partner/login (0.7, monthly)
    xml += '  <url>\n'
    xml += '    <loc>' + baseUrl + '/partner/login</loc>\n'
    xml += '    <lastmod>' + today + '</lastmod>\n'
    xml += '    <changefreq>monthly</changefreq>\n'
    xml += '    <priority>0.7</priority>\n'
    xml += '  </url>\n'

    // Dynamic routes from active partners with non-empty referral_code
    const customers = $app.findRecordsByFilter(
      'customers',
      "status = 'active' && referral_code != ''",
      '-created',
      5000,
      0,
    )

    for (let i = 0; i < customers.length; i++) {
      const c = customers[i]
      const code = (c.getString('referral_code') || '').trim()
      if (!code) continue

      const updatedDate = (c.getString('updated') || c.getString('created') || today).split(' ')[0]
      const safeCode = encodeURIComponent(code)

      // /ref/{referral_code} — prioridade 0.8
      xml += '  <url>\n'
      xml += '    <loc>' + baseUrl + '/ref/' + safeCode + '</loc>\n'
      xml += '    <lastmod>' + updatedDate + '</lastmod>\n'
      xml += '    <changefreq>weekly</changefreq>\n'
      xml += '    <priority>0.8</priority>\n'
      xml += '  </url>\n'

      // /i/{referral_code} — prioridade 0.8
      xml += '  <url>\n'
      xml += '    <loc>' + baseUrl + '/i/' + safeCode + '</loc>\n'
      xml += '    <lastmod>' + updatedDate + '</lastmod>\n'
      xml += '    <changefreq>weekly</changefreq>\n'
      xml += '    <priority>0.8</priority>\n'
      xml += '  </url>\n'

      // /client/{referral_code} — prioridade 0.5
      xml += '  <url>\n'
      xml += '    <loc>' + baseUrl + '/client/' + safeCode + '</loc>\n'
      xml += '    <lastmod>' + updatedDate + '</lastmod>\n'
      xml += '    <changefreq>weekly</changefreq>\n'
      xml += '    <priority>0.5</priority>\n'
      xml += '  </url>\n'
    }

    xml += '</urlset>'

    e.response.header().set('Content-Type', 'application/xml; charset=UTF-8')
    return e.string(200, xml)
  } catch (err) {
    console.error('Erro ao gerar sitemap:', err)
    return e.json(500, { error: 'Erro ao gerar sitemap: ' + err.message })
  }
})
