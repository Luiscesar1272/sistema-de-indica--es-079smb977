migrate(
  (app) => {
    // Remove possible duplicate emails before adding unique index
    app
      .db()
      .newQuery(`
    DELETE FROM customers WHERE id NOT IN (
      SELECT MIN(id) FROM customers GROUP BY email
    ) AND email != ''
  `)
      .execute()

    const col = app.findCollectionByNameOrId('customers')
    col.createRule = ''
    col.addIndex('idx_customers_email', true, 'email', "email != ''")
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('customers')
    col.createRule = "@request.auth.id != ''"
    col.removeIndex('idx_customers_email')
    app.save(col)
  },
)
