routerAdd('POST', '/backend/v1/partner/recover', (e) => {
  const body = e.requestInfo().body
  if (!body || !body.email) return e.badRequestError('Email é obrigatório')

  try {
    const customer = $app.findFirstRecordByData('customers', 'email', body.email)
    const code = customer.getString('referral_code')
    const name = customer.getString('name')

    const resendKey = $secrets.get('RESEND_API_KEY')
    if (resendKey) {
      const res = $http.send({
        url: 'https://api.resend.com/emails',
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + resendKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Sistema de Indicações <contato@indigueeganherodapex.com.br>',
          to: body.email,
          subject: 'Recuperação do seu Código de Parceiro',
          html: `<p>Olá ${name},</p><p>Seu código de parceiro exclusivo para acesso ao portal é: <strong>${code}</strong></p><p>Utilize este código junto ao seu e-mail para entrar.</p>`,
        }),
      })
      if (res.statusCode >= 300) {
        $app.logger().error('Failed to send recovery email', 'status', res.statusCode)
      } else {
        $app.logger().info('Recovery email sent', 'to', body.email)
      }
    } else {
      $app.logger().info('Recovery email mocked', 'code', code, 'to', body.email)
    }

    return e.json(200, { success: true })
  } catch (err) {
    // Record not found or other error.
    // We return 200 anyway to prevent email enumeration.
    return e.json(200, { success: true })
  }
})
