migrate(
  (app) => {
    // Busca o registro settings existente pelo id e só atualiza se existir.
    try {
      const settingsCol = app.findCollectionByNameOrId('settings')
      const record = app.findFirstRecordByData('settings', 'id', 'id1r714613nkdsp')

      // Atualiza apenas os valores de comissão por nível (tier).
      // reward_amount (10) e reward_type (percentage) permanecem inalterados.
      record.set('reward_amount_bronze', 10)
      record.set('reward_amount_silver', 15)
      record.set('reward_amount_gold', 20)
      app.save(record)
    } catch (_) {
      // Registro settings não existe — nada a fazer.
    }
  },
  (app) => {
    // Reverte para os valores anteriores (apenas se o registro existir).
    try {
      const record = app.findFirstRecordByData('settings', 'id', 'id1r714613nkdsp')
      record.set('reward_amount_bronze', 5)
      record.set('reward_amount_silver', 7)
      record.set('reward_amount_gold', 10)
      app.save(record)
    } catch (_) {}
  },
)
