onRecordAfterUpdateSuccess((e) => {
  const oldStatus = e.record.original().getString('status')
  const newStatus = e.record.getString('status')

  if (oldStatus === 'pending' && newStatus === 'active') {
    const email = e.record.getString('email')
    if (!email) return e.next()

    let subject = 'Bem-vindo ao programa de indicações!'
    let body = 'Olá {{name}}, seu cadastro foi aprovado! Seu código é {{referral_code}}.'

    try {
      const settingsList = $app.findRecordsByFilter('settings', '', '', 1, 0)
      if (settingsList.length > 0) {
        const s = settingsList[0]
        if (s.getString('welcome_email_subject')) subject = s.getString('welcome_email_subject')
        if (s.getString('welcome_email_body')) body = s.getString('welcome_email_body')
      }
    } catch (_) {}

    const name = e.record.getString('name')
    const code = e.record.getString('referral_code')

    subject = subject.replace(/\{\{name\}\}/g, name).replace(/\{\{referral_code\}\}/g, code)
    body = body.replace(/\{\{name\}\}/g, name).replace(/\{\{referral_code\}\}/g, code)

    $app.logger().info('Welcome email prepared', 'to', email, 'subject', subject)

    const apiKey = $secrets.get('RESEND_API_KEY')
    if (apiKey) {
      try {
        $http.send({
          url: 'https://api.resend.com/emails',
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'contato@sistemadeindicacoes.com.br',
            reply_to: 'contato@sistemadeindicacoes.com.br',
            to: email,
            subject: subject,
            html: body,
          }),
        })
        $app.logger().info('Welcome email sent via Resend', 'to', email)

        try {
          const log = new Record($app.findCollectionByNameOrId('activity_logs'))
          log.set('action', 'welcome_email_sent')
          log.set('category', 'system')
          log.set('details', { email: email, subject: subject, customer_id: e.record.id })
          $app.saveNoValidate(log)
        } catch (logErr) {}
      } catch (err) {
        $app.logger().error('Failed to send welcome email via Resend', 'error', err.message)
        try {
          const log = new Record($app.findCollectionByNameOrId('activity_logs'))
          log.set('action', 'welcome_email_sent (Falha)')
          log.set('category', 'system')
          log.set('details', {
            email: email,
            subject: subject,
            customer_id: e.record.id,
            error: err.message,
          })
          $app.saveNoValidate(log)
        } catch (logErr) {}
      }
    }
  }
  e.next()
}, 'customers')
