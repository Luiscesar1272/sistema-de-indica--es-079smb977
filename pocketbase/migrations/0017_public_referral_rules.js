migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('referrals')
    col.createRule = ''
    app.save(col)
  },
  (app) => {
    // Safe down migration: leave as is to avoid breaking existing flow.
  },
)
