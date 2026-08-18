routerAdd('GET', '/backend/v1/partner-profile/{code}', (e) => {
  try {
    const code = e.request.pathValue('code')
    const customer = $app.findFirstRecordByData('customers', 'referral_code', code)

    // Count referrals converted in the CURRENT month (UTC), used for the
    // monthly tier progress bar in the partner dashboard.
    const now = new Date()
    const year = now.getUTCFullYear()
    const month = now.getUTCMonth() + 1 // 1-12
    const monthPadded = month < 10 ? '0' + month : '' + month
    const monthStart = year + '-' + monthPadded + '-01 00:00:00.000'
    let nextYear = year
    let nextMonth = month + 1
    if (nextMonth > 12) {
      nextMonth = 1
      nextYear = year + 1
    }
    const nextMonthPadded = nextMonth < 10 ? '0' + nextMonth : '' + nextMonth
    const monthEnd = nextYear + '-' + nextMonthPadded + '-01 00:00:00.000'

    const cid = customer.id.replace(/'/g, "''")
    const monthlyConversions = $app.findRecordsByFilter(
      'referrals',
      "referrer_id='" +
        cid +
        "' && status='converted' && " +
        "((updated >= '" +
        monthStart +
        "' && updated < '" +
        monthEnd +
        "') || " +
        "(updated = '' && created >= '" +
        monthStart +
        "' && created < '" +
        monthEnd +
        "'))",
      '',
      9999,
      0,
    ).length

    return e.json(200, {
      id: customer.id,
      name: customer.getString('name'),
      email: customer.getString('email'),
      phone: customer.getString('phone'),
      last_purchase_date: customer.getString('last_purchase_date'),
      referral_code: customer.getString('referral_code'),
      total_rewards: customer.getFloat('total_rewards') || 0,
      email_sent: customer.getBool('email_sent'),
      invite_status: customer.getString('invite_status'),
      category: customer.getString('category'),
      document_file: customer.getString('document_file'),
      pref_email: customer.getBool('pref_email'),
      pref_whatsapp: customer.getBool('pref_whatsapp'),
      status: customer.getString('status'),
      click_count: customer.getFloat('click_count') || 0,
      tier: customer.getString('tier') || 'bronze',
      indicated_company: customer.getString('indicated_company'),
      photo: customer.getString('photo'),
      referral_message: customer.getString('referral_message'),
      tier_reset_at: customer.getString('tier_reset_at'),
      monthly_conversions: monthlyConversions,
      collectionId: customer.collection().id,
      collectionName: 'customers',
      created: customer.getDateTime('created').toString(),
      updated: customer.getDateTime('updated').toString(),
    })
  } catch (_) {
    return e.notFoundError('Parceiro não encontrado')
  }
})
