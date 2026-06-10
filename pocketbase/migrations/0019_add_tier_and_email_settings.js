migrate(
  (app) => {
    const customers = app.findCollectionByNameOrId('customers')
    if (!customers.fields.getByName('tier')) {
      customers.fields.add(
        new SelectField({
          name: 'tier',
          values: ['bronze', 'silver', 'gold'],
          maxSelect: 1,
        }),
      )
      app.save(customers)
    }

    const settings = app.findCollectionByNameOrId('settings')
    if (!settings.fields.getByName('tier_upgrade_email_subject')) {
      settings.fields.add(new TextField({ name: 'tier_upgrade_email_subject' }))
    }
    if (!settings.fields.getByName('tier_upgrade_email_body')) {
      settings.fields.add(new TextField({ name: 'tier_upgrade_email_body' }))
    }
    if (!settings.fields.getByName('churn_followup_subject')) {
      settings.fields.add(new TextField({ name: 'churn_followup_subject' }))
    }
    if (!settings.fields.getByName('churn_followup_body')) {
      settings.fields.add(new TextField({ name: 'churn_followup_body' }))
    }
    app.save(settings)
  },
  (app) => {
    const customers = app.findCollectionByNameOrId('customers')
    customers.fields.removeByName('tier')
    app.save(customers)

    const settings = app.findCollectionByNameOrId('settings')
    settings.fields.removeByName('tier_upgrade_email_subject')
    settings.fields.removeByName('tier_upgrade_email_body')
    settings.fields.removeByName('churn_followup_subject')
    settings.fields.removeByName('churn_followup_body')
    app.save(settings)
  },
)
