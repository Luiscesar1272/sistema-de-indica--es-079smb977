migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    try {
      app.findAuthRecordByEmail('_pb_users_auth_', 'cesar@rodapex.com.br')
    } catch (_) {
      const record = new Record(users)
      record.setEmail('cesar@rodapex.com.br')
      record.setPassword('Skip@Pass')
      record.setVerified(true)
      record.set('name', 'Admin')
      app.save(record)
    }

    const settings = app.findCollectionByNameOrId('settings')
    if (app.countRecords('settings') === 0) {
      const s = new Record(settings)
      s.set('reward_type', 'fixed')
      s.set('reward_amount', 100)
      app.save(s)
    }
  },
  (app) => {
    try {
      const record = app.findAuthRecordByEmail('_pb_users_auth_', 'cesar@rodapex.com.br')
      app.delete(record)
    } catch (_) {}
  },
)
