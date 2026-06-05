onRecordAfterUpdateSuccess((e) => {
  const isConvertedNow =
    e.record.getString('status') === 'converted' &&
    e.record.original().getString('status') !== 'converted'
  if (!isConvertedNow) return e.next()

  try {
    const settings = $app.findFirstRecordByFilter('settings', "id != ''")
    const rewardType = settings.getString('reward_type')
    const rewardAmount = settings.getFloat('reward_amount')

    const referrerId = e.record.getString('referrer_id')
    const customer = $app.findRecordById('customers', referrerId)

    let reward = 0
    if (rewardType === 'fixed') {
      reward = rewardAmount
    } else {
      const convValue = e.record.getFloat('conversion_value') || 0
      reward = convValue * (rewardAmount / 100)
    }

    customer.set('total_rewards', customer.getFloat('total_rewards') + reward)
    $app.save(customer)

    try {
      const logsCol = $app.findCollectionByNameOrId('activity_logs')
      const log = new Record(logsCol)
      log.set('action', 'Referral Converted')
      log.set('category', 'customer')
      log.set('details', {
        referral_id: e.record.id,
        conversion_value: e.record.getFloat('conversion_value'),
        reward: reward,
      })
      $app.save(log)
    } catch (logErr) {
      $app.logger().error('Failed to create activity log', 'error', logErr.message)
    }

    $app.logger().info('Reward added to customer', 'customer', customer.id, 'amount', reward)
  } catch (err) {
    $app.logger().error('Failed to add reward', 'error', err.message)
  }

  return e.next()
}, 'referrals')
