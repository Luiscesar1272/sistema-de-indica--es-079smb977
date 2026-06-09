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
    const inviteLink = `https://www.indiqueeganherodapex.com.br/ref/${referralCode}`
    const customerName = customer.getString('name')
    const customerEmail = customer.getString('email')
    const portalUrl = 'https://www.indiqueeganherodapex.com.br/partner/login'

    let subject = 'Participe do nosso programa de indicações!'
    let htmlBody = `
    <h2>Olá, ${customerName}!</h2>
    <p>Temos um programa de indicações especial para você.</p>
    <p>Indique amigos e ganhe recompensas exclusivas!</p>
    <p>Seu link de indicação: <a href="${inviteLink}">${inviteLink}</a></p>
    <br/>
    <h3>Acesso ao Portal do Parceiro</h3>
    <p>Acesse seu painel para acompanhar suas indicações e comissões:</p>
    <ul>
      <li><strong>Link de acesso:</strong> <a href="${portalUrl}">${portalUrl}</a></li>
      <li><strong>Email:</strong> ${customerEmail}</li>
      <li><strong>Código de acesso:</strong> ${referralCode}</li>
    </ul>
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
        from: 'Indicacoes <contato@indiqueeganherodapex.com.br>',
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
