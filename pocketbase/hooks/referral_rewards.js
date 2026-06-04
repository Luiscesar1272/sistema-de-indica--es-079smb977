onRecordAfterUpdateSuccess((e) => {
  const oldStatus = e.record.original().getString('status')
  const newStatus = e.record.getString('status')

  if (oldStatus !== 'converted' && newStatus === 'converted') {
    try {
      const settings = $app.findFirstRecordByFilter('settings', "id != ''")
      const rewardType = settings.getString('reward_type')
      const rewardAmount = settings.getFloat('reward_amount')

      const referrerId = e.record.getString('referrer_id')
      const customer = $app.findRecordById('customers', referrerId)

      let addition = 0
      if (rewardType === 'fixed') {
        addition = rewardAmount
      } else if (rewardType === 'percentage') {
        const conversionValue = e.record.getFloat('conversion_value') || 0
        addition = conversionValue * (rewardAmount / 100)
      }

      customer.set('total_rewards', customer.getFloat('total_rewards') + addition)
      $app.save(customer)
    } catch (err) {
      $app
        .logger()
        .error('Failed to apply referral reward', 'error', err.message, 'referral_id', e.record.id)
    }
  }

  e.next()
}, 'referrals')
