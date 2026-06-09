migrate(
  (app) => {
    const records = app.findRecordsByFilter('settings', '1=1', '-created', 1, 0)
    if (records && records.length > 0) {
      const setting = records[0]
      let currentBody = setting.getString('email_body')
      if (!currentBody.includes('{portal_url}')) {
        const newBody =
          currentBody +
          `
<br/>
<h3>Acesso ao Portal do Parceiro</h3>
<p>Acesse seu painel para acompanhar suas indicações e comissões:</p>
<ul>
  <li><strong>Link de acesso:</strong> <a href="{portal_url}">{portal_url}</a></li>
  <li><strong>Email:</strong> {login_email}</li>
  <li><strong>Código de acesso:</strong> {referral_code}</li>
</ul>
`
        setting.set('email_body', newBody)
        app.save(setting)
      }
    }
  },
  (app) => {
    const records = app.findRecordsByFilter('settings', '1=1', '-created', 1, 0)
    if (records && records.length > 0) {
      const setting = records[0]
      let currentBody = setting.getString('email_body')
      if (currentBody.includes('Acesso ao Portal do Parceiro')) {
        const parts = currentBody.split('<br/>\n<h3>Acesso ao Portal do Parceiro</h3>')
        setting.set('email_body', parts[0])
        app.save(setting)
      }
    }
  },
)
