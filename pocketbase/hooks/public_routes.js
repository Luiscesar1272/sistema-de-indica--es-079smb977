routerAdd('GET', '/backend/v1/referral-info/{code}', (e) => {
  const code = e.request.pathValue('code')
  try {
    const safeCode = code.replace(/'/g, "\\'")
    const records = $app.findRecordsByFilter(
      'customers',
      "referral_code = '" + safeCode + "'",
      '',
      1,
      0,
    )
    if (records.length === 0) {
      return e.notFoundError('Código de indicação não encontrado.')
    }
    const customer = records[0]

    const photoField = customer.getString('photo') || ''
    // $app.filesUrl() does not exist in JSVM — construct the relative path manually.
    // The frontend (ReferralLanding.tsx) already prepends VITE_POCKETBASE_URL for relative URLs.
    const photoUrl = photoField ? '/api/files/customers/' + customer.id + '/' + photoField : ''

    return e.json(200, {
      id: customer.id,
      name: customer.getString('name'),
      indicated_company: customer.getString('indicated_company'),
      phone: customer.getString('phone'),
      photo: photoField,
      photo_url: photoUrl,
      referral_message: customer.getString('referral_message'),
    })
  } catch (err) {
    console.error('Erro ao buscar referral-info:', err)
    return e.json(500, { error: 'Erro interno ao buscar indicação: ' + err.message })
  }
})

routerAdd('GET', '/backend/v1/customer-panel/{code}', (e) => {
  const code = e.request.pathValue('code')
  try {
    const safeCode = code.replace(/'/g, "\\'")
    const records = $app.findRecordsByFilter(
      'customers',
      "referral_code = '" + safeCode + "'",
      '',
      1,
      0,
    )
    if (records.length === 0) {
      return e.notFoundError('Painel não encontrado.')
    }
    const customer = records[0]
    const referrals = $app.findRecordsByFilter(
      'referrals',
      "referrer_id = '" + customer.id + "'",
      '-created',
      100,
      0,
    )

    const mappedReferrals = []
    for (const r of referrals) {
      mappedReferrals.push({
        id: r.id,
        referred_name: r.getString('referred_name'),
        status: r.getString('status'),
        created: r.getString('created'),
      })
    }

    return e.json(200, {
      customer: {
        id: customer.id,
        name: customer.getString('name'),
        total_rewards: customer.getFloat('total_rewards'),
        referral_code: code,
      },
      referrals: mappedReferrals,
    })
  } catch (err) {
    console.error('Erro ao buscar customer-panel:', err)
    return e.json(500, { error: 'Erro interno ao buscar painel: ' + err.message })
  }
})
