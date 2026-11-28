const { Sequelize, DataTypes } = require("sequelize");
const configs = require("../configs/database");

function criarModelos(sequelize) {
  const Usuario = require("./usuario")(sequelize, DataTypes);
  const Plano = require("./plano")(sequelize, DataTypes);
  const Contrato = require("./contrato")(sequelize, DataTypes);
  const Aluno = require("./aluno")(sequelize, DataTypes);
  const Treinador = require("./treinador")(sequelize, DataTypes);
  const modelos = { Usuario, Aluno, Treinador, Plano, Contrato };
  Aluno.associate(modelos);
  Treinador.associate(modelos);
  Usuario.hasOne(Aluno, { foreignKey: "usuario_id", as: "cadastroAluno" });
  Usuario.hasOne(Treinador, { foreignKey: "usuario_id", as: "cadastroTreinador" });
  Usuario.hasMany(Contrato, { foreignKey: "usuario_id", as: "contratos" });
  Contrato.belongsTo(Usuario, { foreignKey: "usuario_id", as: "aluno" });
  Plano.hasMany(Contrato, { foreignKey: "plano_id", as: "contratos" });
  Contrato.belongsTo(Plano, { foreignKey: "plano_id", as: "plano" });
  return { sequelize, ...modelos };
}

const config = configs[process.env.NODE_ENV || "development"];
if (!config) throw new Error("NODE_ENV inválido");
module.exports = { ...criarModelos(new Sequelize(config)), criarModelos };
