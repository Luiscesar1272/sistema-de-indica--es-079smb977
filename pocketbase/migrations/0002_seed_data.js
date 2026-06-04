migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    let adminId = ''

    try {
      const existing = app.findAuthRecordByEmail('_pb_users_auth_', 'cesar@rodapex.com.br')
      adminId = existing.id
    } catch (_) {
      const record = new Record(users)
      record.setEmail('cesar@rodapex.com.br')
      record.setPassword('Skip@Pass')
      record.setVerified(true)
      record.set('name', 'Cesar Admin')
      app.save(record)
      adminId = record.id
    }

    const settingsCol = app.findCollectionByNameOrId('settings')
    try {
      app.findFirstRecordByFilter('settings', '1=1')
    } catch (_) {
      const s = new Record(settingsCol)
      s.set('reward_type', 'fixed')
      s.set('reward_amount', 50.0)
      app.save(s)
    }

    const customersCol = app.findCollectionByNameOrId('customers')
    let customer1Id = ''
    try {
      const c1 = app.findFirstRecordByData('customers', 'email', 'maurice@example.com')
      customer1Id = c1.id
    } catch (_) {
      const c1 = new Record(customersCol)
      c1.set('name', 'Maurice Robbins')
      c1.set('email', 'maurice@example.com')
      c1.set('phone', '(11) 99999-9999')
      const d1 = new Date()
      d1.setDate(d1.getDate() - 6)
      c1.set('last_purchase_date', d1.toISOString().split('T')[0] + ' 10:00:00.000Z')
      c1.set('referral_code', 'maurice-r-123')
      c1.set('total_rewards', 150.0)
      c1.set('email_sent', false)
      app.save(c1)
      customer1Id = c1.id
    }

    let customer2Id = ''
    try {
      const c2 = app.findFirstRecordByData('customers', 'email', 'logan@example.com')
      customer2Id = c2.id
    } catch (_) {
      const c2 = new Record(customersCol)
      c2.set('name', 'Logan Harrington')
      c2.set('email', 'logan@example.com')
      c2.set('phone', '(11) 88888-8888')
      const d2 = new Date()
      d2.setDate(d2.getDate() - 10)
      c2.set('last_purchase_date', d2.toISOString().split('T')[0] + ' 10:00:00.000Z')
      c2.set('referral_code', 'logan-h-456')
      c2.set('total_rewards', 0.0)
      c2.set('email_sent', true)
      app.save(c2)
      customer2Id = c2.id
    }

    const referralsCol = app.findCollectionByNameOrId('referrals')
    try {
      app.findFirstRecordByData('referrals', 'referred_email', 'georgia@example.com')
    } catch (_) {
      const r1 = new Record(referralsCol)
      r1.set('referrer_id', customer1Id)
      r1.set('referred_name', 'Georgia Mollie')
      r1.set('referred_email', 'georgia@example.com')
      r1.set('status', 'converted')
      r1.set('conversion_value', 500.0)
      app.save(r1)

      const r2 = new Record(referralsCol)
      r2.set('referrer_id', customer2Id)
      r2.set('referred_name', 'Alice Wonderland')
      r2.set('referred_email', 'alice@example.com')
      r2.set('status', 'pending')
      app.save(r2)
    }
  },
  (app) => {
    try {
      app.truncateCollection(app.findCollectionByNameOrId('referrals'))
      app.truncateCollection(app.findCollectionByNameOrId('customers'))
      app.truncateCollection(app.findCollectionByNameOrId('settings'))
    } catch (_) {}
  },
)
