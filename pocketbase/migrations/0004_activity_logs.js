migrate(
  (app) => {
    const customers = app.findCollectionByNameOrId('customers')
    if (!customers.fields.getByName('invite_status')) {
      customers.fields.add(
        new SelectField({
          name: 'invite_status',
          values: ['pending', 'manual', 'automatic'],
          maxSelect: 1,
        }),
      )
      app.save(customers)
    }

    app
      .db()
      .newQuery(`UPDATE customers SET invite_status = 'manual' WHERE email_sent = 1`)
      .execute()
    app
      .db()
      .newQuery(
        `UPDATE customers SET invite_status = 'pending' WHERE email_sent = 0 OR email_sent IS NULL`,
      )
      .execute()

    if (!app.hasTable('activity_logs')) {
      const logsCol = new Collection({
        name: 'activity_logs',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'action', type: 'text', required: true },
          {
            name: 'category',
            type: 'select',
            values: ['customer', 'system', 'auth'],
            required: true,
            maxSelect: 1,
          },
          { name: 'details', type: 'json' },
          { name: 'operator_id', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(logsCol)
    }
  },
  (app) => {
    try {
      const logs = app.findCollectionByNameOrId('activity_logs')
      app.delete(logs)
    } catch (_) {}
    try {
      const customers = app.findCollectionByNameOrId('customers')
      customers.fields.removeByName('invite_status')
      app.save(customers)
    } catch (_) {}
  },
)
