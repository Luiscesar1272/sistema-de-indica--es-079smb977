migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('customers')
    col.addIndex('idx_customers_created', false, 'created', '')
    col.addIndex('idx_customers_total_rewards', false, 'total_rewards', '')
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('customers')
    col.removeIndex('idx_customers_created')
    col.removeIndex('idx_customers_total_rewards')
    app.save(col)
  },
)
