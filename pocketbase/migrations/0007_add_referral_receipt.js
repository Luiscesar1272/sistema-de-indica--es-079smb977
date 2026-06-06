migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('referrals')
    col.fields.add(
      new FileField({
        name: 'receipt_file',
        maxSelect: 1,
        maxSize: 5242880,
        mimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
      }),
    )
    col.fields.add(new URLField({ name: 'receipt_url' }))
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('referrals')
    col.fields.removeByName('receipt_file')
    col.fields.removeByName('receipt_url')
    app.save(col)
  },
)
