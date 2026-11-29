module.exports = (sequelize, DataTypes) => {
  const Turma = sequelize.define("Turma", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    modalidade_id: { type: DataTypes.INTEGER, allowNull: false },
    treinador_id: { type: DataTypes.INTEGER, allowNull: false },
    nivel: { type: DataTypes.STRING(50), allowNull: false },
    capacidade: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 2147483647, isInt: true } },
    local: { type: DataTypes.STRING(255), allowNull: false },
    horario_semanal: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
  }, { tableName: "turmas", timestamps: true, createdAt: "created_at", updatedAt: "updated_at" });

  Turma.associate = (models) => {
    Turma.belongsTo(models.Modalidade, { foreignKey: "modalidade_id", as: "modalidade" });
    Turma.belongsTo(models.Treinador, { foreignKey: "treinador_id", as: "treinador" });
  };

  return Turma;
};
