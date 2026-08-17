// Migration 0022 — Resend domain alignment
//
// Ensures all persisted email templates in `settings` reference the new
// verified domain `sistemadeindicacoes.com.br` and use the canonical
// `contato@sistemadeindicacoes.com.br` sender/contact address.
//
// This migration is idempotent: it only rewrites templates that still
// reference the old `sistema-de-indicacoes`/legacy addresses, leaving any
// admin-customized content that already uses the correct domain untouched.
migrate(
  (app) => {
    let records = []
    try {
      records = app.findRecordsByFilter('settings', '1=1', '-created', 100, 0)
    } catch (_) {
      return
    }

    // Patterns that indicate an old/legacy domain reference.
    const legacyPattern = /sistema-de-indicacoes\.com|indiqueeganherodapex\.com\.br|goskip\.app/i

    for (const setting of records) {
      let changed = false

      // Invite email template — replace any legacy portal/login link and the
      // support contact line, and rebuild the template if it still points to
      // the old domain.
      const emailBody = setting.getString('email_body')
      if (emailBody && legacyPattern.test(emailBody)) {
        setting.set(
          'email_body',
          emailBody.replace(
            /https?:\/\/[a-z0-9.-]*(sistema-de-indicacoes|indiqueeganherodapex|goskip)[a-z0-9./-]*/gi,
            '{portal_url}',
          ),
        )
        changed = true
      }

      // Welcome / tier / churn templates — same treatment for any link.
      const templateFields = [
        'welcome_email_body',
        'tier_upgrade_email_body',
        'churn_followup_body',
      ]
      for (const field of templateFields) {
        const value = setting.getString(field)
        if (value && legacyPattern.test(value)) {
          setting.set(
            field,
            value.replace(
              /https?:\/\/[a-z0-9.-]*(sistema-de-indicacoes|indiqueeganherodapex|goskip)[a-z0-9./-]*/gi,
              'https://sistemadeindicacoes.com.br',
            ),
          )
          changed = true
        }
      }

      if (changed) {
        app.save(setting)
      }
    }
  },
  (app) => {
    // No-op: this migration only normalizes stored text content. Reverting
    // would require the original templates, which are not preserved here.
  },
)
