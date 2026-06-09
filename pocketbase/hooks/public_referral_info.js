routerAdd('GET', '/backend/v1/referral-info/{code}', (e) => {
  try {
    const code = e.request.pathValue('code')
    const customer = $app.findFirstRecordByData('customers', 'referral_code', code)

    if (customer.getString('status') === 'pending' || customer.getString('status') === 'rejected') {
      return e.badRequestError('Parceiro inativo')
    }

    return e.json(200, {
      id: customer.id,
      name: customer.getString('name'),
    })
  } catch (_) {
    return e.notFoundError('Código não encontrado')
  }
})
