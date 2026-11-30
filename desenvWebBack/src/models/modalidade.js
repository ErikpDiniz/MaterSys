module.exports = (sequelize, DataTypes) => sequelize.define("Modalidade", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nome: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  descricao: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
}, { tableName: "modalidades", timestamps: true, createdAt: "created_at", updatedAt: "updated_at" });
