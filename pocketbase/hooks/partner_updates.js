routerAdd('POST', '/backend/v1/partner/customers/{id}/preferences', (e) => {
  const id = e.request.pathValue('id')
  const body = e.requestInfo().body || {}
  const customer = $app.findRecordById('customers', id)
  if (customer.getString('referral_code') !== body.code) {
    return e.unauthorizedError('Código de parceiro inválido')
  }
  customer.set('pref_email', !!body.pref_email)
  customer.set('pref_whatsapp', !!body.pref_whatsapp)
  $app.save(customer)
  return e.json(200, { success: true })
})

routerAdd('POST', '/backend/v1/partner/customers/{id}/document', (e) => {
  const id = e.request.pathValue('id')
  const code = e.request.header.get('X-Partner-Code')
  const customer = $app.findRecordById('customers', id)
  if (customer.getString('referral_code') !== code) {
    return e.unauthorizedError('Código de parceiro inválido')
  }
  const files = e.findUploadedFiles('document_file')
  if (files && files.length > 0) {
    customer.set('document_file', files[0])
    $app.save(customer)
  }
  const totalReferrals = $app.findRecordsByFilter(
    'referrals',
    "referrer_id='" + customer.id.replace(/'/g, "''") + "'",
    '',
    0,
    0,
  ).length
  const convertedReferrals = $app.findRecordsByFilter(
    'referrals',
    "referrer_id='" + customer.id.replace(/'/g, "''") + "' && status='converted'",
    '',
    0,
    0,
  ).length
  const totalCommissions = $app
    .findRecordsByFilter(
      'referrals',
      "referrer_id='" + customer.id.replace(/'/g, "''") + "' && commission_status='paid'",
      '',
      0,
      0,
    )
    .reduce((acc, r) => acc + (r.getFloat('conversion_value') || 0), 0)
  return e.json(200, {
    success: true,
    customer: {
      id: customer.id,
      name: customer.getString('name'),
      email: customer.getString('email'),
      phone: customer.getString('phone'),
      photo: customer.getString('photo'),
      referral_code: customer.getString('referral_code'),
      indicated_company: customer.getString('indicated_company'),
      referral_message: customer.getString('referral_message'),
      document_file: customer.getString('document_file'),
      document_status: customer.getString('document_file') ? 'submitted' : 'pending',
      document_verified_at: '',
      status: customer.getString('status'),
      tier: customer.getString('tier'),
      total_referrals: totalReferrals,
      converted_referrals: convertedReferrals,
      total_commissions: totalCommissions,
      pref_email: customer.getBool('pref_email'),
      pref_whatsapp: customer.getBool('pref_whatsapp'),
      click_count: customer.getFloat('click_count') || 0,
      total_rewards: customer.getFloat('total_rewards') || 0,
      collectionId: customer.collection().id,
      collectionName: 'customers',
      created: customer.getDateTime('created').toString(),
      updated: customer.getDateTime('updated').toString(),
    },
  })
})

routerAdd('POST', '/backend/v1/partner/referrals/{id}/invoice', (e) => {
  const id = e.request.pathValue('id')
  const code = e.request.header.get('X-Partner-Code')
  const referral = $app.findRecordById('referrals', id)
  const customer = $app.findRecordById('customers', referral.getString('referrer_id'))
  if (customer.getString('referral_code') !== code) {
    return e.unauthorizedError('Código de parceiro inválido')
  }
  const files = e.findUploadedFiles('invoice_file')
  if (files && files.length > 0) {
    referral.set('invoice_file', files[0])
    $app.save(referral)
  }
  return e.json(200, { success: true })
})

routerAdd('POST', '/backend/v1/partner/referrals/{id}/evaluate', (e) => {
  const id = e.request.pathValue('id')
  const body = e.requestInfo().body || {}
  const referral = $app.findRecordById('referrals', id)
  const customer = $app.findRecordById('customers', referral.getString('referrer_id'))
  if (customer.getString('referral_code') !== body.code) {
    return e.unauthorizedError('Código de parceiro inválido')
  }
  referral.set('evaluation_rating', body.rating)
  referral.set('evaluation_comment', body.comment || '')
  $app.save(referral)
  return e.json(200, { success: true })
})

routerAdd('POST', '/backend/v1/partner/customers/{id}/referral-message', (e) => {
  const id = e.request.pathValue('id')
  const body = e.requestInfo().body || {}
  const customer = $app.findRecordById('customers', id)
  if (customer.getString('referral_code') !== body.code) {
    return e.unauthorizedError('Código de parceiro inválido')
  }
  const message = (body.referral_message || '').slice(0, 500)
  customer.set('referral_message', message)
  $app.save(customer)
  const totalReferrals = $app.findRecordsByFilter(
    'referrals',
    "referrer_id='" + customer.id.replace(/'/g, "''") + "'",
    '',
    0,
    0,
  ).length
  const convertedReferrals = $app.findRecordsByFilter(
    'referrals',
    "referrer_id='" + customer.id.replace(/'/g, "''") + "' && status='converted'",
    '',
    0,
    0,
  ).length
  const totalCommissions = $app
    .findRecordsByFilter(
      'referrals',
      "referrer_id='" + customer.id.replace(/'/g, "''") + "' && commission_status='paid'",
      '',
      0,
      0,
    )
    .reduce((acc, r) => acc + (r.getFloat('conversion_value') || 0), 0)
  return e.json(200, {
    success: true,
    customer: {
      id: customer.id,
      name: customer.getString('name'),
      email: customer.getString('email'),
      phone: customer.getString('phone'),
      photo: customer.getString('photo'),
      referral_code: customer.getString('referral_code'),
      indicated_company: customer.getString('indicated_company'),
      referral_message: customer.getString('referral_message'),
      document_file: customer.getString('document_file'),
      document_status: customer.getString('document_file') ? 'submitted' : 'pending',
      document_verified_at: '',
      status: customer.getString('status'),
      tier: customer.getString('tier'),
      total_referrals: totalReferrals,
      converted_referrals: convertedReferrals,
      total_commissions: totalCommissions,
      pref_email: customer.getBool('pref_email'),
      pref_whatsapp: customer.getBool('pref_whatsapp'),
      click_count: customer.getFloat('click_count') || 0,
      total_rewards: customer.getFloat('total_rewards') || 0,
      collectionId: customer.collection().id,
      collectionName: 'customers',
      created: customer.getDateTime('created').toString(),
      updated: customer.getDateTime('updated').toString(),
    },
  })
})

routerAdd('POST', '/backend/v1/partner/customers/{id}/photo', (e) => {
  const id = e.request.pathValue('id')
  const code = e.request.header.get('X-Partner-Code')
  const customer = $app.findRecordById('customers', id)
  if (customer.getString('referral_code') !== code) {
    return e.unauthorizedError('Código de parceiro inválido')
  }
  const files = e.findUploadedFiles('photo')
  if (files && files.length > 0) {
    customer.set('photo', files[0])
    $app.save(customer)
  }
  const totalReferrals = $app.findRecordsByFilter(
    'referrals',
    "referrer_id='" + customer.id.replace(/'/g, "''") + "'",
    '',
    0,
    0,
  ).length
  const convertedReferrals = $app.findRecordsByFilter(
    'referrals',
    "referrer_id='" + customer.id.replace(/'/g, "''") + "' && status='converted'",
    '',
    0,
    0,
  ).length
  const totalCommissions = $app
    .findRecordsByFilter(
      'referrals',
      "referrer_id='" + customer.id.replace(/'/g, "''") + "' && commission_status='paid'",
      '',
      0,
      0,
    )
    .reduce((acc, r) => acc + (r.getFloat('conversion_value') || 0), 0)
  return e.json(200, {
    success: true,
    customer: {
      id: customer.id,
      name: customer.getString('name'),
      email: customer.getString('email'),
      phone: customer.getString('phone'),
      photo: customer.getString('photo'),
      referral_code: customer.getString('referral_code'),
      indicated_company: customer.getString('indicated_company'),
      referral_message: customer.getString('referral_message'),
      document_file: customer.getString('document_file'),
      document_status: customer.getString('document_file') ? 'submitted' : 'pending',
      document_verified_at: '',
      status: customer.getString('status'),
      tier: customer.getString('tier'),
      total_referrals: totalReferrals,
      converted_referrals: convertedReferrals,
      total_commissions: totalCommissions,
      pref_email: customer.getBool('pref_email'),
      pref_whatsapp: customer.getBool('pref_whatsapp'),
      click_count: customer.getFloat('click_count') || 0,
      total_rewards: customer.getFloat('total_rewards') || 0,
      collectionId: customer.collection().id,
      collectionName: 'customers',
      created: customer.getDateTime('created').toString(),
      updated: customer.getDateTime('updated').toString(),
    },
  })
})
