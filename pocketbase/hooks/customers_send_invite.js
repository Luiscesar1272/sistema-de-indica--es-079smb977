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
    const inviteLink = `https://sistema-de-indicacoes-7549a.goskip.app/ref/${referralCode}`
    const customerName = customer.getString('name')

    const htmlBody = `
    <h2>Olá, ${customerName}!</h2>
    <p>Temos um programa de indicações especial para você.</p>
    <p>Indique amigos e ganhe recompensas exclusivas!</p>
    <p>Seu link de indicação: <a href="${inviteLink}">${inviteLink}</a></p>
  `

    const res = $http.send({
      url: 'https://api.resend.com/emails',
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + resendApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Indicacoes <onboarding@resend.dev>',
        to: customer.getString('email'),
        subject: 'Participe do nosso programa de indicações!',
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
