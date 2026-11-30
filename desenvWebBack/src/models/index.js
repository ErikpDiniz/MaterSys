const { Sequelize, DataTypes } = require("sequelize");
const configs = require("../configs/database");

function criarModelos(sequelize) {
  const Usuario = require("./usuario")(sequelize, DataTypes);
  const Plano = require("./plano")(sequelize, DataTypes);
  const Contrato = require("./contrato")(sequelize, DataTypes);
  const Aluno = require("./aluno")(sequelize, DataTypes);
  const Treinador = require("./treinador")(sequelize, DataTypes);
  const Modalidade = require("./modalidade")(sequelize, DataTypes);
  const Turma = require("./turma")(sequelize, DataTypes);
  const Inscricao = require("./inscricao")(sequelize, DataTypes);
  const HorarioTurma = require("./horarioTurma")(sequelize, DataTypes);
  const Aviso = require("./aviso")(sequelize, DataTypes);
  const modelos = { Usuario, Aluno, Treinador, Plano, Contrato, Modalidade, Turma, Inscricao, HorarioTurma, Aviso };
  Aluno.associate(modelos);
  Treinador.associate(modelos);
  Turma.associate(modelos);
  Inscricao.associate(modelos);
  Usuario.associate(modelos);
  Contrato.belongsTo(Usuario, { foreignKey: "usuario_id", as: "aluno" });
  Plano.hasMany(Contrato, { foreignKey: "plano_id", as: "contratos" });
  Contrato.belongsTo(Plano, { foreignKey: "plano_id", as: "plano" });
  Modalidade.hasMany(Turma, { foreignKey: "modalidade_id", as: "turmas" });
  Treinador.hasMany(Turma, { foreignKey: "treinador_id", as: "turmas" });
  Turma.hasMany(Inscricao, { foreignKey: "turma_id", as: "inscricoes" });
  Turma.hasMany(HorarioTurma, { foreignKey: "turma_id", as: "horarios" });
  HorarioTurma.belongsTo(Turma, { foreignKey: "turma_id", as: "turma" });
  Aviso.belongsTo(Turma, {foreignKey:"turma_id",as:"turma"});
  Aviso.belongsTo(Usuario, {foreignKey:"autor_id",as:"autor"});
  Aluno.hasMany(Inscricao, { foreignKey: "aluno_id", as: "inscricoes" });
  return { sequelize, ...modelos };
}

const config = configs[process.env.NODE_ENV || "development"];
if (!config) throw new Error("NODE_ENV inválido");
module.exports = { ...criarModelos(new Sequelize(config)), criarModelos };
