migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('customers')
    if (!col.fields.getByName('indicated_company')) {
      col.fields.add(new TextField({ name: 'indicated_company' }))
    }
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('customers')
    const f = col.fields.getByName('indicated_company')
    if (f) col.fields.remove(f)
    app.save(col)
  },
)
