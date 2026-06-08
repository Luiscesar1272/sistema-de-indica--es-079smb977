migrate(
  (app) => {
    const referrals = app.findCollectionByNameOrId('referrals')
    if (!referrals.fields.getByName('invoice_file')) {
      referrals.fields.add(
        new FileField({
          name: 'invoice_file',
          maxSelect: 1,
          maxSize: 5242880,
          mimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
        }),
      )
    }
    if (!referrals.fields.getByName('evaluation_rating')) {
      referrals.fields.add(new NumberField({ name: 'evaluation_rating', min: 1, max: 5 }))
    }
    if (!referrals.fields.getByName('evaluation_comment')) {
      referrals.fields.add(new TextField({ name: 'evaluation_comment' }))
    }
    app.save(referrals)

    const customers = app.findCollectionByNameOrId('customers')
    if (!customers.fields.getByName('document_file')) {
      customers.fields.add(
        new FileField({
          name: 'document_file',
          maxSelect: 1,
          maxSize: 5242880,
          mimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
        }),
      )
    }
    if (!customers.fields.getByName('pref_email')) {
      customers.fields.add(new BoolField({ name: 'pref_email' }))
    }
    if (!customers.fields.getByName('pref_whatsapp')) {
      customers.fields.add(new BoolField({ name: 'pref_whatsapp' }))
    }
    app.save(customers)

    // Set default values for existing customers
    app
      .db()
      .newQuery(
        'UPDATE customers SET pref_email = 1, pref_whatsapp = 1 WHERE pref_email IS NULL OR pref_email = 0',
      )
      .execute()
  },
  (app) => {
    // Down migration intentionally empty to prevent data loss.
  },
)
