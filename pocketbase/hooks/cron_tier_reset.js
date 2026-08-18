// Monthly tier reset — runs on the first day of each month at 00:00.
// Resets every partner's `tier` to `bronze` so the new monthly cycle starts from zero.
// This reset is SILENT: it does not generate activity_logs or e-mail notifications
// (only upgrades during the month trigger those — see on_referral_update.js).
cronAdd('reset_partner_tiers_monthly', '0 0 1 * *', () => {
  try {
    const customers = $app.findRecordsByFilter('customers', "tier != 'bronze'", '-created', 9999, 0)

    const resetIso = new Date().toISOString()
    let resetCount = 0

    for (const customer of customers) {
      customer.set('tier', 'bronze')
      customer.set('tier_reset_at', resetIso)
      $app.saveNoValidate(customer)
      resetCount++
    }

    $app
      .logger()
      .info('Monthly tier reset complete', 'reset_count', resetCount, 'reset_at', resetIso)
  } catch (err) {
    $app.logger().error('Monthly tier reset failed', 'error', err.message)
  }
})
