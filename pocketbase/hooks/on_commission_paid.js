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
    const phone = customer.getString('phone')

    const prefEmail = customer.getBool('pref_email') !== false
    const prefWhatsapp = customer.getBool('pref_whatsapp') !== false

    // EMAIL NOTIFICATION
    if (email && prefEmail) {
      const resendKey = $secrets.get('RESEND_API_KEY')
      const siteUrl = ($os.getenv('SITE_URL') || 'https://sistemadeindicacoes.com.br').replace(
        /\/$/,
        '',
      )
      if (resendKey) {
        const res = $http.send({
          url: 'https://api.resend.com/emails',
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + resendKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Sistema de Indicações <contato@sistemadeindicacoes.com.br>',
            reply_to: 'contato@sistemadeindicacoes.com.br',
            to: email,
            subject: 'Seu pagamento de comissão foi realizado!',
            html: `
              <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
                <div style="background-color: #0f2942; padding: 24px; text-align: center;">
                  <img src="${siteUrl}/logo.png" alt="Sistema de Indicações" style="width: 64px; height: 64px; object-fit: contain; background: #ffffff; border-radius: 12px; padding: 4px; display: inline-block; margin-bottom: 8px;" />
                  <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700;">Sistema de <span style="color: #84cc16;">Indicações</span></h1>
                </div>
                <div style="padding: 32px; color: #334155; line-height: 1.6;">
                  <h2 style="color: #0f2942; margin-top: 0;">Pagamento Confirmado! 🎉</h2>
                  <p style="font-size: 16px;">Olá <strong>${name}</strong>,</p>
                  <p style="font-size: 16px;">O pagamento referente à comissão da indicação de <strong>${e.record.getString('referred_name')}</strong> foi realizado com sucesso.</p>
                  <div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 16px; margin: 24px 0; border-radius: 4px;">
                    <p style="margin: 0; color: #15803d; font-weight: 600;">Acesse seu painel para visualizar o comprovante ou acompanhar novas indicações.</p>
                  </div>
                </div>
                <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                  <p style="margin: 0;">© ${new Date().getFullYear()} Sistema de Indicações. Todos os direitos reservados.</p>
                </div>
              </div>
            `,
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
    }

    // WHATSAPP NOTIFICATION
    if (phone && prefWhatsapp) {
      const waApiUrl = $secrets.get('WHATSAPP_API_URL')
      const waApiKey = $secrets.get('WHATSAPP_API_KEY')

      if (waApiUrl && waApiKey) {
        const waRes = $http.send({
          url: waApiUrl + '/messages',
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + waApiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: phone,
            type: 'text',
            text: {
              body: `Olá ${name}! O pagamento da sua comissão pela indicação de ${e.record.getString('referred_name')} foi realizado. Acesse seu portal para ver o comprovante!`,
            },
          }),
        })
        if (waRes.statusCode >= 300) {
          $app.logger().error('Failed to send WhatsApp message', 'status', waRes.statusCode)
        } else {
          $app.logger().info('WhatsApp message sent', 'to', phone)
        }
      } else {
        $app.logger().info('WhatsApp message mocked (no API credentials)', 'to', phone)
      }
    }
  } catch (err) {
    $app.logger().error('Failed to process commission notification', 'error', err.message)
  }

  return e.next()
}, 'referrals')
