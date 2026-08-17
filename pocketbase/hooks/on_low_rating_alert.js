onRecordAfterUpdateSuccess((e) => {
  const newRating = e.record.getInt('evaluation_rating')
  const oldRating = e.record.original().getInt('evaluation_rating')

  if (newRating > 0 && newRating < 3 && newRating !== oldRating) {
    const resendKey = $secrets.get('RESEND_API_KEY')
    if (!resendKey) {
      console.log('RESEND_API_KEY not set. Cannot send low rating alert.')
      return e.next()
    }

    let referrerName = 'Desconhecido'
    let referrerId = ''
    try {
      $app.expandRecord(e.record, ['referrer_id'])
      const referrer = e.record.expandedOne('referrer_id')
      if (referrer) {
        referrerName = referrer.getString('name')
        referrerId = referrer.id
      }
    } catch (err) {
      console.log('Failed to expand referrer_id', err.message)
    }

    const comment = e.record.getString('evaluation_comment') || 'Nenhum comentário fornecido.'
    const referredName = e.record.getString('referred_name') || 'Desconhecido'

    const siteUrl = ($os.getenv('SITE_URL') || 'https://sistemadeindicacoes.com.br').replace(
      /\/$/,
      '',
    )
    const partnerLink = referrerId ? `${siteUrl}/customers/${referrerId}` : '#'

    const html = `
      <div style="font-family: sans-serif; color: #333;">
        <h2 style="color: #ef4444;">Alerta de Avaliação Baixa</h2>
        <p>O parceiro <strong>${referrerName}</strong> submeteu uma avaliação de <strong>${newRating} estrelas</strong> na indicação de <strong>${referredName}</strong>.</p>
        <div style="background-color: #f8fafc; padding: 16px; border-left: 4px solid #ef4444; margin: 16px 0;">
            <p style="margin: 0;"><strong>Comentário:</strong><br/>${comment}</p>
        </div>
        <p>
            <a href="${partnerLink}" style="display: inline-block; padding: 10px 16px; background-color: #2563eb; color: #fff; text-decoration: none; border-radius: 4px;">
                Ver Perfil do Parceiro
            </a>
        </p>
      </div>
    `

    try {
      const res = $http.send({
        url: 'https://api.resend.com/emails',
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Sistema de Indicações <contato@sistemadeindicacoes.com.br>',
          reply_to: 'contato@sistemadeindicacoes.com.br',
          to: 'cesar@rodapex.com.br',
          subject: `Alerta: Avaliação Baixa (${newRating} estrelas) de ${referrerName}`,
          html: html,
        }),
      })
      if (res.statusCode >= 300) {
        console.log('Resend API error:', res.statusCode, res.json)
      }
    } catch (err) {
      console.log('Failed to send low rating alert email', err.message)
    }
  }

  return e.next()
}, 'referrals')
