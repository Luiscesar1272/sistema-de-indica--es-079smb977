onRecordAfterCreateSuccess((e) => {
  if (e.record.getString('status') === 'pending') {
    $app
      .logger()
      .info(
        'New partner registration pending approval',
        'customerId',
        e.record.id,
        'email',
        e.record.getString('email'),
      )
  }
  e.next()
}, 'customers')
