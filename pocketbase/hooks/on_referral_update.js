onRecordAfterUpdateSuccess((e) => {
  const isConvertedNow =
    e.record.getString('status') === 'converted' &&
    e.record.original().getString('status') !== 'converted'
  if (!isConvertedNow) return e.next()

  try {
    const settings = $app.findFirstRecordByFilter('settings', "id != ''")
    const rewardType = settings.getString('reward_type')

    const referrerId = e.record.getString('referrer_id')
    const customer = $app.findRecordById('customers', referrerId)

    // Tier-based commission: pick the field matching the partner's current tier.
    // Fallback to the legacy reward_amount when the tier-specific value is absent.
    const partnerTier = customer.getString('tier') || 'bronze'
    let tierField = 'reward_amount'
    if (partnerTier === 'gold') {
      tierField = 'reward_amount_gold'
    } else if (partnerTier === 'silver') {
      tierField = 'reward_amount_silver'
    } else if (partnerTier === 'bronze') {
      tierField = 'reward_amount_bronze'
    }
    let rewardAmount = settings.getFloat(tierField)
    if (!rewardAmount) {
      rewardAmount = settings.getFloat('reward_amount')
    }

    let reward = 0
    if (rewardType === 'fixed') {
      reward = rewardAmount
    } else {
      const convValue = e.record.getFloat('conversion_value') || 0
      reward = convValue * (rewardAmount / 100)
    }

    customer.set('total_rewards', customer.getFloat('total_rewards') + reward)

    const convertedRecords = $app.findRecordsByFilter(
      'referrals',
      "referrer_id = '" + customer.id + "' && status = 'converted'",
      '',
      9999,
      0,
    )
    const convertedCount = convertedRecords.length

    let newTier = 'bronze'
    if (convertedCount >= 15) {
      newTier = 'gold'
    } else if (convertedCount >= 5) {
      newTier = 'silver'
    }

    const oldTier = customer.getString('tier') || 'bronze'
    const tierChanged = oldTier !== newTier
    if (tierChanged) {
      customer.set('tier', newTier)
    }

    $app.save(customer)

    if (tierChanged) {
      try {
        const logsCol = $app.findCollectionByNameOrId('activity_logs')
        const log = new Record(logsCol)
        log.set('action', 'Tier Upgrade')
        log.set('category', 'system')
        log.set('details', {
          customer_id: customer.id,
          old_tier: oldTier,
          new_tier: newTier,
          conversions: convertedCount,
        })
        $app.save(log)

        const tierSubject = settings.getString('tier_upgrade_email_subject')
        const tierBody = settings.getString('tier_upgrade_email_body')
        const email = customer.getString('email')

        if (tierSubject && tierBody && email) {
          const message = new MailerMessage({
            from: {
              address: $app.settings().meta.senderAddress || 'contato@sistemadeindicacoes.com.br',
              name: $app.settings().meta.senderName || 'Sistema de Indicações',
            },
            headers: {
              'Reply-To': 'contato@sistemadeindicacoes.com.br',
            },
            to: [{ address: email }],
            subject: tierSubject
              .replace(/{{tier}}/g, newTier)
              .replace(/{{name}}/g, customer.getString('name')),
            html: tierBody
              .replace(/{{tier}}/g, newTier)
              .replace(/{{name}}/g, customer.getString('name')),
          })
          $app.newMailClient().send(message)
        }
      } catch (err) {
        $app.logger().error('Failed to process tier upgrade', 'error', err.message)
      }
    }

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
