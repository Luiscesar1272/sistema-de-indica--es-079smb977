routerAdd('POST', '/backend/v1/track-click/{code}', (e) => {
  try {
    const code = e.request.pathValue('code')
    const customer = $app.findFirstRecordByData('customers', 'referral_code', code)

    if (customer.getString('status') === 'pending' || customer.getString('status') === 'rejected') {
      return e.badRequestError('Parceiro inativo')
    }

    const clicks = customer.getInt('click_count') || 0
    customer.set('click_count', clicks + 1)
    $app.saveNoValidate(customer)
    return e.json(200, { success: true })
  } catch (_) {
    return e.notFoundError('Código não encontrado')
  }
})
