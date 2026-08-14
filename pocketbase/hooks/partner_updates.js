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
  return e.json(200, { success: true })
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
  return e.json(200, { success: true, referral_message: message })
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
  return e.json(200, { success: true })
})
