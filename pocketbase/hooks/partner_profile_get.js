routerAdd('GET', '/backend/v1/partner-profile/{code}', (e) => {
  try {
    const code = e.request.pathValue('code')
    const customer = $app.findFirstRecordByData('customers', 'referral_code', code)
    return e.json(200, customer)
  } catch (_) {
    return e.notFoundError('Parceiro não encontrado')
  }
})
