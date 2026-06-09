onRecordAfterCreateSuccess((e) => {
  const record = e.record
  let settings = null
  try {
    settings = $app.findFirstRecordByFilter('settings', '')
  } catch (_) {}

  const resendApiKey = $secrets.get('RESEND_API_KEY')
  if (!resendApiKey) return e.next()

  const sendEmail = (to, subject, html) => {
    try {
      $http.send({
        url: 'https://api.resend.com/emails',
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + resendApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Sistema de Indicações <noreply@indiqueeganherodapex.com.br>',
          to: [to],
          subject: subject,
          html: html,
        }),
      })
    } catch (err) {
      $app.logger().error('Resend failed', 'error', err.message)
    }
  }

  const referredEmail = record.getString('referred_email')
  if (
    referredEmail &&
    settings &&
    settings.getString('welcome_email_subject') &&
    settings.getString('welcome_email_body')
  ) {
    let html = settings.getString('welcome_email_body')
    html = html.replace(/{{name}}/g, record.getString('referred_name') || '')
    sendEmail(referredEmail, settings.getString('welcome_email_subject'), html)
  }

  const referrerId = record.getString('referrer_id')
  if (referrerId) {
    try {
      const referrer = $app.findRecordById('customers', referrerId)
      if (referrer.getString('email') && referrer.getBool('pref_email') !== false) {
        const refName = (referrer.getString('name') || '').split(' ')[0]
        const subject = 'Nova Indicação Recebida! 🎉'
        const html = `<p>Olá ${refName},</p><p>Ótimas notícias! <strong>${record.getString('referred_name')}</strong> acabou de se cadastrar através do seu link de indicação.</p><p>Acesse seu painel para acompanhar o status.</p>`
        sendEmail(referrer.getString('email'), subject, html)
      }
    } catch (_) {}
  }

  return e.next()
}, 'referrals')
