migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('customers')

    // Photo / avatar field (file) — optional, image only.
    if (!col.fields.getByName('photo')) {
      col.fields.add(
        new FileField({
          name: 'photo',
          maxSelect: 1,
          maxSize: 5242880,
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        }),
      )
    }

    // Personalized referral message (text) — optional.
    if (!col.fields.getByName('referral_message')) {
      col.fields.add(new TextField({ name: 'referral_message', max: 500 }))
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('customers')
    const photo = col.fields.getByName('photo')
    if (photo) col.fields.remove(photo)
    const msg = col.fields.getByName('referral_message')
    if (msg) col.fields.remove(msg)
    app.save(col)
  },
)
