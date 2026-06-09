migrate(
  (app) => {
    const customers = app.findCollectionByNameOrId('customers')

    if (!customers.fields.getByName('status')) {
      customers.fields.add(
        new SelectField({
          name: 'status',
          values: ['pending', 'active', 'rejected'],
        }),
      )
    }
    customers.addIndex('idx_customers_status', false, 'status', '')
    app.save(customers)

    const settings = app.findCollectionByNameOrId('settings')
    if (!settings.fields.getByName('welcome_email_subject')) {
      settings.fields.add(new TextField({ name: 'welcome_email_subject' }))
    }
    if (!settings.fields.getByName('welcome_email_body')) {
      settings.fields.add(new TextField({ name: 'welcome_email_body' }))
    }
    app.save(settings)

    app
      .db()
      .newQuery("UPDATE customers SET status = 'active' WHERE status IS NULL OR status = ''")
      .execute()
  },
  (app) => {
    const customers = app.findCollectionByNameOrId('customers')
    customers.fields.removeByName('status')
    customers.removeIndex('idx_customers_status')
    app.save(customers)

    const settings = app.findCollectionByNameOrId('settings')
    settings.fields.removeByName('welcome_email_subject')
    settings.fields.removeByName('welcome_email_body')
    app.save(settings)
  },
)
