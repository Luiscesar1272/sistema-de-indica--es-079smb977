routerAdd('GET', '/backend/v1/partner/{code}/referrals', (e) => {
  const code = e.request.pathValue('code')

  let customer
  try {
    customer = $app.findFirstRecordByData('customers', 'referral_code', code)
  } catch (_) {
    return e.notFoundError('Parceiro não encontrado')
  }

  const customerId = customer.id
  const refs = $app.findRecordsByFilter(
    'referrals',
    "referrer_id='" + customerId.replace(/'/g, "''") + "'",
    '-created',
    0,
    0,
  )

  const result = refs.map((r) => ({
    id: r.id,
    referrer_id: r.getString('referrer_id'),
    referred_name: r.getString('referred_name'),
    referred_email: r.getString('referred_email'),
    referred_phone: r.getString('referred_phone'),
    status: r.getString('status'),
    conversion_value: r.getNum('conversion_value') || 0,
    commission_status: r.getString('commission_status'),
    receipt_file: r.getString('receipt_file'),
    receipt_url: r.getString('receipt_url'),
    invoice_file: r.getString('invoice_file'),
    evaluation_rating: r.getNum('evaluation_rating') || 0,
    evaluation_comment: r.getString('evaluation_comment'),
    collectionId: r.collection().id,
    collectionName: 'referrals',
    created: r.getDateTime('created').toString(),
    updated: r.getDateTime('updated').toString(),
  }))

  return e.json(200, result)
})
