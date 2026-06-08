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
      if (resendKey) {
        const res = $http.send({
          url: 'https://api.resend.com/emails',
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + resendKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Sistema de Indicações <contato@indiqueeganherodapex.com.br>',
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
