onRecordAfterCreateSuccess((e) => {
  const record = e.record
  let settings = null
  try {
    settings = $app.findFirstRecordByFilter('settings', '')
  } catch (_) {}

  const resendApiKey = $secrets.get('RESEND_API_KEY')
  const siteUrl = ($os.getenv('SITE_URL') || 'https://sistemadeindicacoes.com.br').replace(
    /\/$/,
    '',
  )

  // Resolve the partner (referrer) of this new referral.
  let referrer = null
  const referrerId = record.getString('referrer_id')
  if (referrerId) {
    try {
      referrer = $app.findRecordById('customers', referrerId)
    } catch (_) {}
  }

  const refName = (referrer && (referrer.getString('name') || '').split(' ')[0]) || 'Parceiro'
  const referrerEmail = referrer ? referrer.getString('email') : ''
  const referrerCode = referrer ? referrer.getString('referral_code') : ''
  const partnerPortalLink = siteUrl + '/partner/dashboard'
  const referredName = record.getString('referred_name') || 'Novo contato'

  const subject = 'Nova Indicação Recebida! 🎉'

  // Generic email sender (used for both the referrer notification and the
  // welcome email to the referred person). All logging happens inline so it
  // is safe under the JSVM callback scoping rules.
  const sendEmail = (to, emailSubject, html, actionName, extraDetails) => {
    let sendError = ''
    let delivered = false
    if (!resendApiKey) {
      sendError = 'RESEND_API_KEY not configured'
    } else {
      try {
        const res = $http.send({
          url: 'https://api.resend.com/emails',
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + resendApiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Sistema de Indicações <contato@sistemadeindicacoes.com.br>',
            reply_to: 'contato@sistemadeindicacoes.com.br',
            to: [to],
            subject: emailSubject,
            html: html,
          }),
        })
        if (res.statusCode >= 300) {
          sendError = 'HTTP ' + res.statusCode
        } else {
          delivered = true
        }
      } catch (err) {
        sendError = err.message
      }
    }

    try {
      const log = new Record($app.findCollectionByNameOrId('activity_logs'))
      log.set('action', delivered ? actionName : actionName + ' (Falha)')
      log.set('category', 'system')
      log.set(
        'details',
        Object.assign(
          {
            recipient: to,
            email: to,
            subject: emailSubject,
            delivered: delivered,
            referral_id: record.id,
          },
          extraDetails || {},
          sendError ? { error: sendError } : {},
        ),
      )
      $app.saveNoValidate(log)
    } catch (logErr) {
      $app.logger().error('Activity log failed', 'error', logErr.message)
    }
  }

  // 1. Raw "Nova Indicação" audit entry (always).
  try {
    const log = new Record($app.findCollectionByNameOrId('activity_logs'))
    log.set('action', 'Nova Indicação')
    log.set('category', 'system')
    log.set('details', {
      referral_id: record.id,
      referred_name: referredName,
      referrer_id: referrerId,
      referrer_code: referrerCode,
    })
    $app.saveNoValidate(log)
  } catch (err) {
    $app.logger().error('Activity log failed', 'error', err.message)
  }

  // 2. Welcome email to the referred person (when configured).
  const referredEmail = record.getString('referred_email')
  if (
    referredEmail &&
    settings &&
    settings.getString('welcome_email_subject') &&
    settings.getString('welcome_email_body')
  ) {
    let html = settings.getString('welcome_email_body')
    html = html.replace(/{{name}}/g, referredName)
    sendEmail(
      referredEmail,
      settings.getString('welcome_email_subject'),
      html,
      'welcome_email_sent',
      { type: 'welcome' },
    )
  }

  // 3. Portal notification for the partner — ALWAYS created so the partner
  //    sees it in the portal, regardless of email preferences.
  try {
    const log = new Record($app.findCollectionByNameOrId('activity_logs'))
    log.set('action', 'referrer_notification_sent')
    log.set('category', 'system')
    log.set('details', {
      recipient: referrerEmail || referrerCode,
      email: referrerEmail || '',
      subject: subject,
      delivered: !!referrerEmail,
      type: 'new_referral_portal_notification',
      referral_id: record.id,
      referred_name: referredName,
      referrer_id: referrerId,
      partner_portal_link: partnerPortalLink,
      email_sent: false,
    })
    $app.saveNoValidate(log)
  } catch (err) {
    $app.logger().error('Portal notification log failed', 'error', err.message)
  }

  // 4. E-mail notification to the partner (when allowed by preferences).
  const prefEmail = referrer ? referrer.getBool('pref_email') !== false : true
  if (referrer && referrerEmail && prefEmail) {
    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #0f2942; padding: 24px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700;">Sistema de <span style="color: #84cc16;">Indicações</span></h1>
        </div>
        <div style="padding: 32px; color: #334155; line-height: 1.6;">
          <h2 style="color: #0f2942; margin-top: 0;">Nova Indicação Registrada! 🚀</h2>
          <p style="font-size: 16px;">Olá <strong>${refName}</strong>,</p>
          <p style="font-size: 16px;">Ótimas notícias! <strong>${referredName}</strong> acabou de se cadastrar através do seu link exclusivo.</p>
          <p style="font-size: 15px; color: #64748b;">Acompanhe o andamento da negociação diretamente no seu Portal do Parceiro.</p>
          <p style="margin-top: 28px; text-align: center;">
            <a href="${partnerPortalLink}" style="display: inline-block; padding: 12px 24px; background-color: #1d4ed8; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600;">Acessar Portal do Parceiro</a>
          </p>
        </div>
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
          <p style="margin: 0;">© ${new Date().getFullYear()} Sistema de Indicações. Todos os direitos reservados.</p>
        </div>
      </div>
    `
    sendEmail(referrerEmail, subject, html, 'referrer_notification_sent', {
      type: 'new_referral_email',
      referrer_id: referrerId,
    })
  }

  return e.next()
}, 'referrals')
