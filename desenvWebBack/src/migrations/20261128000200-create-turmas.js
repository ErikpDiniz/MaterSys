module.exports = {
  async up(q, S) {
    await q.createTable("turmas", {
      id: { type: S.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      modalidade_id: { type: S.INTEGER, allowNull: false, references: { model: "modalidades", key: "id" }, onUpdate: "CASCADE", onDelete: "RESTRICT" },
      treinador_id: { type: S.INTEGER, allowNull: false, references: { model: "treinadores", key: "id" }, onUpdate: "CASCADE", onDelete: "RESTRICT" },
      nivel: { type: S.STRING(50), allowNull: false },
      capacidade: { type: S.INTEGER, allowNull: false },
      local: { type: S.STRING(255), allowNull: false },
      horario_semanal: { type: S.TEXT, allowNull: false, defaultValue: "" },
      created_at: { type: S.DATE, allowNull: false },
      updated_at: { type: S.DATE, allowNull: false },
    });
    await q.addIndex("turmas", ["modalidade_id"]);
    await q.addIndex("turmas", ["treinador_id"]);
    await q.sequelize.query("ALTER TABLE turmas ADD CONSTRAINT turmas_capacidade_check CHECK (capacidade >= 1)");
  },
  async down(q) { await q.dropTable("turmas"); },
};
