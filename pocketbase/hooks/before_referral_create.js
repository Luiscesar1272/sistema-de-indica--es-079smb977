onRecordCreateRequest((e) => {
  const body = e.requestInfo().body
  const referrerId = body.referrer_id
  const email = body.referred_email

  if (referrerId && email) {
    try {
      const existing = $app.findFirstRecordByFilter(
        'referrals',
        'referrer_id = {:referrerId} && referred_email = {:email}',
        { referrerId, email },
      )
      if (existing) {
        throw new BadRequestError('Este email já foi indicado por você.', {
          referred_email: new ValidationError('not_unique', 'Este email já foi indicado por você.'),
        })
      }
    } catch (err) {
      if (err instanceof BadRequestError) throw err
      // If error is because record wasn't found, we can proceed safely
    }
  }

  return e.next()
}, 'referrals')
