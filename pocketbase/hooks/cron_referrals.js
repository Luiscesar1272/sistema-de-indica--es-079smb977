cronAdd('send_referral_links', '0 0 * * *', () => {
  try {
    const now = new Date()
    now.setDate(now.getDate() - 7)
    const targetDateStr = now.toISOString().split('T')[0] + ' 23:59:59.000Z'
    const startDateStr = now.toISOString().split('T')[0] + ' 00:00:00.000Z'

    const customers = $app.findRecordsByFilter(
      'customers',
      'email_sent = false && last_purchase_date >= {:start} && last_purchase_date <= {:end}',
      '',
      100,
      0,
      { start: startDateStr, end: targetDateStr },
    )

    for (const customer of customers) {
      $app
        .logger()
        .info(
          'Triggering referral email',
          'email',
          customer.getString('email'),
          'code',
          customer.getString('referral_code'),
        )
      customer.set('email_sent', true)
      $app.save(customer)
    }
  } catch (err) {
    $app.logger().error('Cron send_referral_links failed', 'error', err.message)
  }
})
