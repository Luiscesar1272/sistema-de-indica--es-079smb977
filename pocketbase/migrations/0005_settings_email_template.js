migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('settings')

    if (!col.fields.getByName('email_subject')) {
      col.fields.add(new TextField({ name: 'email_subject', required: true }))
    }
    if (!col.fields.getByName('email_body')) {
      col.fields.add(new TextField({ name: 'email_body', required: true }))
    }

    app.save(col)

    let record
    try {
      const records = app.findRecordsByFilter('settings', '1=1', '-created', 1, 0)
      if (records.length > 0) {
        record = records[0]
      }
    } catch (_) {}

    if (!record) {
      record = new Record(col)
      record.set('reward_type', 'fixed')
      record.set('reward_amount', 50)
    }

    if (!record.getString('email_subject')) {
      record.set('email_subject', 'Participe do nosso programa de indicações!')
    }
    if (!record.getString('email_body')) {
      record.set(
        'email_body',
        '<h2>Olá, {nome}!</h2><p>Temos um programa de indicações especial para você.</p><p>Indique amigos e ganhe recompensas exclusivas!</p><p>Seu link de indicação: <a href="{link}">{link}</a></p>',
      )
    }

    app.save(record)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('settings')
    col.fields.removeByName('email_subject')
    col.fields.removeByName('email_body')
    app.save(col)
  },
)
