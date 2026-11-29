module.exports = {
  async up(q) {
    // Transação preserva o esquema anterior se houver dados legados inválidos.
    // Nenhum registro existente é reescrito automaticamente.
    await q.sequelize.transaction(async transaction => {
      await q.sequelize.query("ALTER TABLE alunos ADD CONSTRAINT alunos_situacao_check CHECK (situacao IN ('ativo', 'inativo', 'trancado'))", { transaction });
      await q.sequelize.query("ALTER TABLE inscricoes ADD CONSTRAINT inscricoes_situacao_check CHECK (situacao IN ('ativa', 'inativa', 'cancelada'))", { transaction });
    });
  },
  async down(q) {
    await q.sequelize.transaction(async transaction => {
      await q.removeConstraint("inscricoes", "inscricoes_situacao_check", { transaction });
      await q.removeConstraint("alunos", "alunos_situacao_check", { transaction });
    });
  },
};
