module.exports = {
  async up(q, S) {
    await q.createTable("inscricoes", {
      id: { type: S.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      aluno_id: { type: S.INTEGER, allowNull: false, references: { model: "alunos", key: "id" }, onUpdate: "CASCADE", onDelete: "RESTRICT" },
      turma_id: { type: S.INTEGER, allowNull: false, references: { model: "turmas", key: "id" }, onUpdate: "CASCADE", onDelete: "RESTRICT" },
      data_inscricao: { type: S.DATEONLY, allowNull: false },
      situacao: { type: S.STRING(50), allowNull: false, defaultValue: "ativa" },
      created_at: { type: S.DATE, allowNull: false },
      updated_at: { type: S.DATE, allowNull: false },
    });
    await q.addIndex("inscricoes", ["aluno_id"]);
    await q.addIndex("inscricoes", ["turma_id"]);
    await q.addIndex("inscricoes", ["aluno_id", "turma_id"], { unique: true, name: "inscricoes_aluno_turma_unique" });
  },
  async down(q) { await q.dropTable("inscricoes"); },
};
