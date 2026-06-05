onRecordAfterUpdateSuccess((e) => {
  try {
    const logCol = $app.findCollectionByNameOrId('activity_logs')
    const logRecord = new Record(logCol)
    logRecord.set('action', 'Perfil de Usuário Atualizado')
    logRecord.set('category', 'auth')
    logRecord.set('details', { user_id: e.record.id, user_email: e.record.getString('email') })
    logRecord.set('operator_id', e.record.id)
    $app.save(logRecord)
  } catch (err) {
    $app.logger().error('Erro ao salvar log de perfil', 'err', err.message)
  }
  return e.next()
}, 'users')
