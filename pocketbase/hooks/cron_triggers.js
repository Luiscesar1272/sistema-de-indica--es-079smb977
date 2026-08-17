cronAdd('trigger_referral_emails', '0 10 * * *', () => {
  try {
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const dateStr = sevenDaysAgo.toISOString().split('T')[0]

    const customers = $app.findRecordsByFilter(
      'customers',
      `email_sent = false && last_purchase_date >= '${dateStr} 00:00:00' && last_purchase_date <= '${dateStr} 23:59:59'`,
      '-created',
      100,
      0,
    )

    for (const customer of customers) {
      const link = `${($os.getenv('SITE_URL') || 'https://sistemadeindicacoes.com.br').replace(/\/$/, '')}/ref/${customer.getString('referral_code')}`
      $app
        .logger()
        .info(`Sending referral link email to ${customer.getString('email')}`, 'link', link)

      customer.set('email_sent', true)
      $app.saveNoValidate(customer)
    }
  } catch (err) {
    $app.logger().error('Cron trigger_referral_emails failed', 'error', err.message)
  }
})
