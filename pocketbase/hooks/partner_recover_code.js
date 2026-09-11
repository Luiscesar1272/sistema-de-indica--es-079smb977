routerAdd('POST', '/backend/v1/partner/recover', (e) => {
  const body = e.requestInfo().body
  if (!body || !body.email) return e.badRequestError('Email é obrigatório')

  try {
    const customer = $app.findFirstRecordByData('customers', 'email', body.email)
    const code = customer.getString('referral_code')
    const name = customer.getString('name')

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
          to: body.email,
          subject: 'Recuperação do seu Código de Parceiro',
          html: `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
              <div style="background-color: #0f2942; padding: 24px; text-align: center;">
                <img src="${siteUrl}/logo.png" alt="Sistema de Indicações" style="width: 64px; height: 64px; object-fit: contain; background: #ffffff; border-radius: 12px; padding: 4px; display: inline-block; margin-bottom: 8px;" />
                <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700;">Sistema de <span style="color: #84cc16;">Indicações</span></h1>
              </div>
              <div style="padding: 32px; color: #334155; line-height: 1.6;">
                <h2 style="color: #0f2942; margin-top: 0;">Recuperação de Código de Acesso</h2>
                <p style="font-size: 16px;">Olá <strong>${name}</strong>,</p>
                <p style="font-size: 16px;">Seu código de acesso exclusivo para o Portal do Parceiro é:</p>
                <div style="background-color: #f1f5f9; text-align: center; padding: 16px; margin: 20px 0; border-radius: 8px;">
                  <span style="font-size: 24px; font-weight: 800; color: #1d4ed8; letter-spacing: 2px; font-family: monospace;">${code}</span>
                </div>
                <p style="font-size: 14px; color: #64748b;">Utilize este código junto com seu e-mail para realizar login.</p>
              </div>
              <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                <p style="margin: 0;">© ${new Date().getFullYear()} Sistema de Indicações. Todos os direitos reservados.</p>
              </div>
            </div>
          `,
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
