module.exports = {
  async up(q, S) {
    await q.createTable("modalidades", {
      id: { type: S.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      nome: { type: S.STRING(100), allowNull: false, unique: true },
      descricao: { type: S.TEXT, allowNull: false, defaultValue: "" },
      created_at: { type: S.DATE, allowNull: false },
      updated_at: { type: S.DATE, allowNull: false },
    });
  },
  async down(q) { await q.dropTable("modalidades"); },
};
