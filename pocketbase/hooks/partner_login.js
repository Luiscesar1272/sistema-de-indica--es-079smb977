routerAdd('POST', '/backend/v1/partner/login', (e) => {
  const body = e.requestInfo().body || {}
  const email = (body.email || '').trim().toLowerCase()
  const code = (body.code || '').trim()

  if (!email || !code) {
    return e.badRequestError('Credenciais inválidas ou cadastro ainda não aprovado.')
  }

  try {
    const customer = $app.findFirstRecordByFilter(
      'customers',
      'email = {:email} && referral_code = {:code}',
      { email: email, code: code },
    )

    if (customer.getString('status') !== 'active') {
      const log = new Record($app.findCollectionByNameOrId('activity_logs'))
      log.set('action', 'partner_login_failed')
      log.set('category', 'auth')
      log.set('details', {
        reason: 'inactive_status',
        email: email,
        status: customer.getString('status'),
      })
      $app.saveNoValidate(log)

      return e.badRequestError('Credenciais inválidas ou cadastro ainda não aprovado.')
    }

    const log = new Record($app.findCollectionByNameOrId('activity_logs'))
    log.set('action', 'partner_login_success')
    log.set('category', 'auth')
    log.set('details', { customer_id: customer.id, email: email })
    $app.saveNoValidate(log)

    return e.json(200, { customer: customer })
  } catch (err) {
    const log = new Record($app.findCollectionByNameOrId('activity_logs'))
    log.set('action', 'partner_login_failed')
    log.set('category', 'auth')
    log.set('details', { reason: 'invalid_credentials', email: email })
    $app.saveNoValidate(log)

    return e.badRequestError('Credenciais inválidas ou cadastro ainda não aprovado.')
  }
})
