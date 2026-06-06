migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('referrals')
    if (!col.fields.getByName('commission_status')) {
      col.fields.add(
        new SelectField({
          name: 'commission_status',
          values: ['pending', 'paid'],
          maxSelect: 1,
        }),
      )
    }
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('referrals')
    col.fields.removeByName('commission_status')
    app.save(col)
  },
)
