cronAdd('send_referral_links', '0 0 * * *', () => {
  try {
    const resendKey = $secrets.get('RESEND_API_KEY')
    if (!resendKey) {
      $app.logger().error('RESEND_API_KEY is not set')
      return
    }

    const now = new Date()
    now.setDate(now.getDate() - 7)
    const targetDateStr = now.toISOString().split('T')[0] + ' 23:59:59.000Z'
    const startDateStr = now.toISOString().split('T')[0] + ' 00:00:00.000Z'

    const customers = $app.findRecordsByFilter(
      'customers',
      'email_sent = false && last_purchase_date >= {:start} && last_purchase_date <= {:end}',
      '',
      100,
      0,
      { start: startDateStr, end: targetDateStr },
    )

    for (const customer of customers) {
      const email = customer.getString('email')
      if (!email) continue

      const code = customer.getString('referral_code')
      const name = customer.getString('name')
      const link = `https://sistema-de-indicacoes-7549a.goskip.app/ref/${code}`

      const res = $http.send({
        url: 'https://api.resend.com/emails',
        method: 'POST',
        body: JSON.stringify({
          from: 'Acme <onboarding@resend.dev>',
          to: [email],
          subject: 'Seu link de indicação chegou!',
          html: `<p>Olá ${name}, obrigado por sua compra! Compartilhe este link com seus amigos e ganhe recompensas exclusivas:</p><p><a href="${link}">${link}</a></p>`,
        }),
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 15,
      })

      if (res.statusCode >= 200 && res.statusCode < 300) {
        customer.set('email_sent', true)
        $app.save(customer)
        $app.logger().info('Referral email sent via Resend', 'email', email, 'code', code)
      } else {
        $app.logger().error('Failed to send email via Resend', 'status', res.statusCode)
      }
    }
  } catch (err) {
    $app.logger().error('Cron send_referral_links failed', 'error', err.message)
  }
})
