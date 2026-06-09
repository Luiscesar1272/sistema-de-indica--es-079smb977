migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('customers')
    if (!col.fields.getByName('click_count')) {
      col.fields.add(new NumberField({ name: 'click_count', min: 0 }))
    }
    col.listRule = "@request.auth.id != ''"
    col.viewRule = "@request.auth.id != ''"
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('customers')
    if (col.fields.getByName('click_count')) {
      col.fields.removeByName('click_count')
    }
    col.listRule = ''
    col.viewRule = ''
    app.save(col)
  },
)
