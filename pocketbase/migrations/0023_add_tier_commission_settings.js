migrate(
  (app) => {
    const settings = app.findCollectionByNameOrId('settings')

    if (!settings.fields.getByName('reward_amount_bronze')) {
      settings.fields.add(new NumberField({ name: 'reward_amount_bronze', onlyInt: false }))
    }
    if (!settings.fields.getByName('reward_amount_silver')) {
      settings.fields.add(new NumberField({ name: 'reward_amount_silver', onlyInt: false }))
    }
    if (!settings.fields.getByName('reward_amount_gold')) {
      settings.fields.add(new NumberField({ name: 'reward_amount_gold', onlyInt: false }))
    }
    app.save(settings)

    // Seed defaults on existing settings records, leaving any already-set value untouched.
    const records = app.findRecordsByFilter('settings', "id != ''", '', 100, 0)
    for (let i = 0; i < records.length; i++) {
      const r = records[i]
      let changed = false
      if (!r.get('reward_amount_bronze')) {
        r.set('reward_amount_bronze', 10)
        changed = true
      }
      if (!r.get('reward_amount_silver')) {
        r.set('reward_amount_silver', 15)
        changed = true
      }
      if (!r.get('reward_amount_gold')) {
        r.set('reward_amount_gold', 20)
        changed = true
      }
      if (changed) app.save(r)
    }
  },
  (app) => {
    const settings = app.findCollectionByNameOrId('settings')
    settings.fields.removeByName('reward_amount_bronze')
    settings.fields.removeByName('reward_amount_silver')
    settings.fields.removeByName('reward_amount_gold')
    app.save(settings)
  },
)
