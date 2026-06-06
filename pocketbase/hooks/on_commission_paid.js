onRecordAfterUpdateSuccess((e) => {
  const isPaidNow =
    e.record.getString('commission_status') === 'paid' &&
    e.record.original().getString('commission_status') !== 'paid'

  if (!isPaidNow) return e.next()

  try {
    const referrerId = e.record.getString('referrer_id')
    const customer = $app.findRecordById('customers', referrerId)
    const email = customer.getString('email')
    const name = customer.getString('name')

    if (!email) return e.next()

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
          from: 'Sistema de Indicações <onboarding@resend.dev>',
          to: email,
          subject: 'Seu pagamento de comissão foi realizado!',
          html: `<p>Olá ${name},</p><p>O pagamento referente à indicação de <strong>${e.record.getString('referred_name')}</strong> foi realizado com sucesso.</p><p>Você pode acessar seu painel para verificar o comprovante ou acompanhar o histórico de indicações.</p>`,
        }),
      })
      if (res.statusCode >= 300) {
        $app.logger().error('Failed to send commission email', 'status', res.statusCode)
      } else {
        $app.logger().info('Commission email sent', 'to', email)
      }
    } else {
      $app.logger().info('Commission email mocked (no RESEND_API_KEY)', 'to', email)
    }
  } catch (err) {
    $app.logger().error('Failed to process commission email', 'error', err.message)
  }

  return e.next()
}, 'referrals')
