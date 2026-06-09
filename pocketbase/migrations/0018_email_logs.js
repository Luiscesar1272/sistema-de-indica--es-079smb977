migrate(
  (app) => {
    // Ajustes de log de e-mail foram aplicados diretamente nos hooks
    // on_referral_after_create.js e on_customer_approval_email.js.
    // Nenhum ajuste de esquema necessário para os activity_logs.
  },
  (app) => {},
)
