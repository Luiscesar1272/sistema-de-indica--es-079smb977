routerAdd('GET', '/backend/v1/referral-info/{code}', (e) => {
  const code = e.request.pathValue('code')
  try {
    const records = $app.findRecordsByFilter('customers', 'referral_code = {:code}', '', 1, 0, {
      code,
    })
    if (records.length === 0) {
      return e.notFoundError('Código de indicação não encontrado.')
    }
    const customer = records[0]

    let photoUrl = ''
    const photoField = customer.getString('photo')
    if (photoField) {
      photoUrl = $app.filesUrl() + '/customers/' + customer.id + '/' + photoField
    }

    return e.json(200, {
      id: customer.id,
      name: customer.getString('name'),
      indicated_company: customer.getString('indicated_company'),
      phone: customer.getString('phone'),
      photo: photoField,
      photo_url: photoUrl,
      referral_message: customer.getString('referral_message'),
    })
  } catch (_) {
    return e.notFoundError('Código de indicação não encontrado.')
  }
})

routerAdd('GET', '/backend/v1/customer-panel/{code}', (e) => {
  const code = e.request.pathValue('code')
  try {
    const records = $app.findRecordsByFilter('customers', 'referral_code = {:code}', '', 1, 0, {
      code,
    })
    if (records.length === 0) {
      return e.notFoundError('Painel não encontrado.')
    }
    const customer = records[0]
    const referrals = $app.findRecordsByFilter(
      'referrals',
      `referrer_id = '${customer.id}'`,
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
  } catch (_) {
    return e.notFoundError('Painel não encontrado.')
  }
})
