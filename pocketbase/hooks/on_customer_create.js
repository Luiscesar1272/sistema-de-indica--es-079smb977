onRecordCreate((e) => {
  const code = e.record.getString('referral_code')

  if (!code) {
    let unique = false
    let newCode = ''

    // Ensure the auto-generated code is unique against the idx_customers_code index
    for (let i = 0; i < 5; i++) {
      newCode =
        'PARTNER-' + $security.randomStringWithAlphabet(6, '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ')
      try {
        $app.findFirstRecordByData('customers', 'referral_code', newCode)
      } catch (_) {
        // Not found means it's unique
        unique = true
        break
      }
    }

    if (unique) {
      e.record.set('referral_code', newCode)
    }
  }

  e.next()
}, 'customers')
