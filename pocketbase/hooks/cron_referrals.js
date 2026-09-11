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
      const siteUrl = ($os.getenv('SITE_URL') || 'https://sistemadeindicacoes.com.br').replace(
        /\/$/,
        '',
      )
      const link = `${siteUrl}/ref/${code}`

      const res = $http.send({
        url: 'https://api.resend.com/emails',
        method: 'POST',
        body: JSON.stringify({
          from: 'Sistema de Indicações <contato@sistemadeindicacoes.com.br>',
          reply_to: 'contato@sistemadeindicacoes.com.br',
          to: [email],
          subject: 'Seu link de indicação chegou!',
          html: `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
              <div style="background-color: #0f2942; padding: 24px; text-align: center;">
                <img src="${siteUrl}/logo.png" alt="Sistema de Indicações" style="width: 64px; height: 64px; object-fit: contain; background: #ffffff; border-radius: 12px; padding: 4px; display: inline-block; margin-bottom: 8px;" />
                <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700;">Sistema de <span style="color: #84cc16;">Indicações</span></h1>
              </div>
              <div style="padding: 32px; color: #334155; line-height: 1.6;">
                <h2 style="color: #0f2942; margin-top: 0;">Olá ${name}, obrigado por sua parceria!</h2>
                <p style="font-size: 16px;">Compartilhe seu link exclusivo com amigos e contatos para ganhar recompensas a cada indicação convertida:</p>
                <div style="background-color: #f8fafc; border-left: 4px solid #65a30d; padding: 16px; margin: 24px 0; border-radius: 4px;">
                  <p style="margin: 0; font-weight: 600; color: #4d7c0f; font-size: 14px; text-transform: uppercase;">Seu Link Exclusivo</p>
                  <p style="margin: 8px 0 0 0; font-size: 16px; word-break: break-all;"><a href="${link}" style="color: #2563eb; text-decoration: underline;">${link}</a></p>
                </div>
              </div>
              <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                <p style="margin: 0;">© ${new Date().getFullYear()} Sistema de Indicações. Todos os direitos reservados.</p>
              </div>
            </div>
          `,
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
