routerAdd(
  'POST',
  '/backend/v1/customers/{id}/send-invite',
  (e) => {
    const id = e.request.pathValue('id')
    const customer = $app.findRecordById('customers', id)

    if (!customer.getString('email')) {
      return e.badRequestError('Cliente não possui email cadastrado.')
    }

    const resendApiKey = $secrets.get('RESEND_API_KEY')
    if (!resendApiKey) {
      return e.internalServerError('Configuração de email (Resend) ausente.')
    }

    const referralCode = customer.getString('referral_code')
    const siteUrl = ($os.getenv('SITE_URL') || 'https://sistemadeindicacoes.com.br').replace(
      /\/$/,
      '',
    )
    const inviteLink = `${siteUrl}/ref/${referralCode}`
    const customerName = customer.getString('name')
    const customerEmail = customer.getString('email')
    const portalUrl = `${siteUrl}/partner/login`
    const logoUrl = `${siteUrl}/logo.png`

    let subject = 'Participe do nosso programa de indicações!'
    let htmlBody = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: #0f2942; padding: 24px; text-align: center;">
        <img src="${logoUrl}" alt="Sistema de Indicações" style="width: 64px; height: 64px; object-fit: contain; background: #ffffff; border-radius: 12px; padding: 4px; display: inline-block; margin-bottom: 8px;" />
        <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700;">Sistema de <span style="color: #84cc16;">Indicações</span></h1>
      </div>
      <div style="padding: 32px; color: #334155; line-height: 1.6;">
        <h2 style="color: #0f2942; margin-top: 0;">Olá, ${customerName}!</h2>
        <p style="font-size: 16px;">Temos o prazer de convidar você para participar do nosso programa de indicações.</p>
        <p style="font-size: 16px;">Indique amigos, parceiros e clientes para ganhar comissões e recompensas exclusivas!</p>
        
        <div style="background-color: #f8fafc; border-left: 4px solid #1d4ed8; padding: 16px; margin: 24px 0; border-radius: 4px;">
          <p style="margin: 0; font-weight: 600; color: #1d4ed8; font-size: 14px; text-transform: uppercase;">Seu Link de Indicação</p>
          <p style="margin: 8px 0 0 0; font-size: 16px; word-break: break-all;"><a href="${inviteLink}" style="color: #2563eb; text-decoration: underline;">${inviteLink}</a></p>
        </div>

        <h3 style="color: #0f2942; border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; margin-top: 32px;">Acesso ao Portal do Parceiro</h3>
        <p style="font-size: 15px;">Acesse seu painel exclusivo para acompanhar o status de suas indicações e comissões acumuladas:</p>
        <ul style="background-color: #f1f5f9; padding: 16px 24px; border-radius: 8px; list-style: none; margin: 16px 0;">
          <li style="margin-bottom: 8px;"><strong>Link do Portal:</strong> <a href="${portalUrl}" style="color: #2563eb;">${portalUrl}</a></li>
          <li style="margin-bottom: 8px;"><strong>E-mail:</strong> ${customerEmail}</li>
          <li><strong>Código de Acesso:</strong> <span style="background-color: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-family: monospace;">${referralCode}</span></li>
        </ul>
      </div>
      <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
        <p style="margin: 0;">© ${new Date().getFullYear()} Sistema de Indicações. Todos os direitos reservados.</p>
        <p style="margin: 4px 0 0 0;">Contato: suporte@sistemadeindicacoes.com.br</p>
      </div>
    </div>
  `

    try {
      const settingsRecords = $app.findRecordsByFilter('settings', '1=1', '-created', 1, 0)
      if (settingsRecords.length > 0) {
        const setting = settingsRecords[0]
        if (setting.getString('email_subject')) {
          subject = setting
            .getString('email_subject')
            .replace(/{nome}/g, customerName)
            .replace(/{link}/g, inviteLink)
            .replace(/{portal_url}/g, portalUrl)
            .replace(/{login_email}/g, customerEmail)
            .replace(/{referral_code}/g, referralCode)
        }
        if (setting.getString('email_body')) {
          htmlBody = setting
            .getString('email_body')
            .replace(/{nome}/g, customerName)
            .replace(/{link}/g, inviteLink)
            .replace(/{portal_url}/g, portalUrl)
            .replace(/{login_email}/g, customerEmail)
            .replace(/{referral_code}/g, referralCode)
        }
      }
    } catch (_) {}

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
        to: customer.getString('email'),
        subject: subject,
        html: htmlBody,
      }),
    })

    if (res.statusCode >= 400) {
      $app
        .logger()
        .error(
          'Erro ao enviar email via Resend',
          'status',
          res.statusCode,
          'response',
          res.json || res.body,
        )
      return e.internalServerError('Falha ao enviar email pelo provedor.')
    }

    customer.set('email_sent', true)
    customer.set('invite_status', 'manual')
    $app.save(customer)

    try {
      const logCol = $app.findCollectionByNameOrId('activity_logs')
      const logRecord = new Record(logCol)
      logRecord.set('action', 'Convite Enviado Manualmente')
      logRecord.set('category', 'customer')
      logRecord.set('details', { customer_id: customer.id, customer_name: customerName })
      if (e.auth) {
        logRecord.set('operator_id', e.auth.id)
      }
      $app.save(logRecord)
    } catch (err) {
      $app.logger().error('Erro ao registrar log', 'error', err.message)
    }

    return e.json(200, { success: true })
  },
  $apis.requireAuth(),
)
