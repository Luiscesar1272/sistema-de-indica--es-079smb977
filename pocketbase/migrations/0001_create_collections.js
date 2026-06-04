migrate(
  (app) => {
    const customers = new Collection({
      name: 'customers',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'email', type: 'email', required: true },
        { name: 'phone', type: 'text' },
        { name: 'last_purchase_date', type: 'date' },
        { name: 'referral_code', type: 'text', required: true },
        { name: 'total_rewards', type: 'number' },
        { name: 'email_sent', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_customers_code ON customers (referral_code)'],
    })
    app.save(customers)

    const referrals = new Collection({
      name: 'referrals',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'referrer_id',
          type: 'relation',
          required: true,
          collectionId: customers.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'referred_name', type: 'text', required: true },
        { name: 'referred_email', type: 'email', required: true },
        { name: 'referred_phone', type: 'text' },
        {
          name: 'status',
          type: 'select',
          values: ['pending', 'converted', 'lost'],
          required: true,
        },
        { name: 'conversion_value', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(referrals)

    const settings = new Collection({
      name: 'settings',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'reward_type', type: 'select', values: ['fixed', 'percentage'], required: true },
        { name: 'reward_amount', type: 'number', required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(settings)
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('settings'))
    app.delete(app.findCollectionByNameOrId('referrals'))
    app.delete(app.findCollectionByNameOrId('customers'))
  },
)
