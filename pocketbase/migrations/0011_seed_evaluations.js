/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // Try to find some referrals to add evaluations to, ensuring we have data for the charts.
    let referrals = []
    try {
      referrals = app.findRecordsByFilter(
        'referrals',
        'evaluation_rating = 0 || evaluation_rating = null',
        '-created',
        10,
        0,
      )
    } catch (err) {
      // If none found, just ignore
    }

    // Pre-determined realistic distribution
    const ratingsToApply = [
      { r: 5, c: 'Excelente suporte, indicação convertida super rápido!' },
      { r: 4, c: 'Muito bom, mas demorou um pouco para atualizar o status.' },
      { r: 5, c: 'Tudo perfeito.' },
      { r: 2, c: 'O cliente reclamou do atendimento e burocracia.' },
      { r: 1, c: 'Não recebi a comissão correta e o suporte não me atendeu.' },
      { r: 3, c: 'Ok, dentro do esperado.' },
      { r: 5, c: 'Melhor programa de parcerias da nossa empresa!' },
      { r: 4, c: 'Indico sempre. Retorno rápido.' },
      { r: 5, c: 'Top demais!' },
      { r: 2, c: 'Processo muito longo.' },
    ]

    for (let i = 0; i < referrals.length; i++) {
      const record = referrals[i]
      if (i < ratingsToApply.length) {
        record.set('evaluation_rating', ratingsToApply[i].r)
        record.set('evaluation_comment', ratingsToApply[i].c)
        app.save(record)
      }
    }
  },
  (app) => {
    // No strict down migration needed for data seed
  },
)
