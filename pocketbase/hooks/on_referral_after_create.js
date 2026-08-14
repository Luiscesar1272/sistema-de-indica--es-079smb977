onRecordAfterCreateSuccess((e) => {
  const record = e.record
  let settings = null
  try {
    settings = $app.findFirstRecordByFilter('settings', '')
  } catch (_) {}

  const resendApiKey = $secrets.get('RESEND_API_KEY')
  if (!resendApiKey) return e.next()

  const sendEmail = (to, subject, html, actionName) => {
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

      try {
        const log = new Record($app.findCollectionByNameOrId('activity_logs'))
        log.set('action', actionName)
        log.set('category', 'system')
        log.set('details', { email: to, subject: subject, referral_id: record.id })
        $app.saveNoValidate(log)
      } catch (err) {
        $app.logger().error('Activity log failed', 'error', err.message)
      }
    } catch (err) {
      $app.logger().error('Resend failed', 'error', err.message)
      try {
        const log = new Record($app.findCollectionByNameOrId('activity_logs'))
        log.set('action', actionName + ' (Falha)')
        log.set('category', 'system')
        log.set('details', {
          email: to,
          subject: subject,
          error: err.message,
          referral_id: record.id,
        })
        $app.saveNoValidate(log)
      } catch (logErr) {}
    }
  }

  try {
    const log = new Record($app.findCollectionByNameOrId('activity_logs'))
    log.set('action', 'Nova Indicação')
    log.set('category', 'system')
    log.set('details', { referral_id: record.id, referred_name: record.getString('referred_name') })
    $app.saveNoValidate(log)
  } catch (err) {
    $app.logger().error('Activity log failed', 'error', err.message)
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
    sendEmail(
      referredEmail,
      settings.getString('welcome_email_subject'),
      html,
      'welcome_email_sent',
    )
  }

  const referrerId = record.getString('referrer_id')
  if (referrerId) {
    try {
      const referrer = $app.findRecordById('customers', referrerId)
      if (referrer.getString('email') && referrer.getBool('pref_email') !== false) {
        const refName = (referrer.getString('name') || '').split(' ')[0]
        const subject = 'Nova Indicação Recebida! 🎉'
        const html = `
          <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
            <div style="background-color: #0f2942; padding: 24px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700;">Sistema de <span style="color: #84cc16;">Indicações</span></h1>
            </div>
            <div style="padding: 32px; color: #334155; line-height: 1.6;">
              <h2 style="color: #0f2942; margin-top: 0;">Nova Indicação Registrada! 🚀</h2>
              <p style="font-size: 16px;">Olá <strong>${refName}</strong>,</p>
              <p style="font-size: 16px;">Ótimas notícias! <strong>${record.getString('referred_name')}</strong> acabou de se cadastrar através do seu link exclusivo.</p>
              <p style="font-size: 15px; color: #64748b;">Acompanhe o andamento da negociação diretamente no seu Portal do Parceiro.</p>
            </div>
            <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
              <p style="margin: 0;">© ${new Date().getFullYear()} Sistema de Indicações. Todos os direitos reservados.</p>
            </div>
          </div>
        `
        sendEmail(referrer.getString('email'), subject, html, 'referrer_notification_sent')
      }
    } catch (_) {}
  }

  return e.next()
}, 'referrals')
