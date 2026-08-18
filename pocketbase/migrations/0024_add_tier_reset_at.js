migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('customers')

    if (!col.fields.getByName('tier_reset_at')) {
      col.fields.add(new DateField({ name: 'tier_reset_at' }))
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('customers')
    const f = col.fields.getByName('tier_reset_at')
    if (f) {
      col.fields.remove(f)
    }
    app.save(col)
  },
)
