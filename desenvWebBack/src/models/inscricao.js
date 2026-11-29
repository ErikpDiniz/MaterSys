module.exports = (sequelize, DataTypes) => {
  const Inscricao = sequelize.define("Inscricao", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    aluno_id: { type: DataTypes.INTEGER, allowNull: false },
    turma_id: { type: DataTypes.INTEGER, allowNull: false },
    data_inscricao: { type: DataTypes.DATEONLY, allowNull: false },
    situacao: { type: DataTypes.STRING(50), allowNull: false, defaultValue: "ativa", validate: { isIn: [["ativa", "inativa", "cancelada"]] } },
  }, { tableName: "inscricoes", timestamps: true, createdAt: "created_at", updatedAt: "updated_at" });

  Inscricao.associate = (models) => {
    Inscricao.belongsTo(models.Aluno, { foreignKey: "aluno_id", as: "aluno" });
    Inscricao.belongsTo(models.Turma, { foreignKey: "turma_id", as: "turma" });
  };

  return Inscricao;
};
