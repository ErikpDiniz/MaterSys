module.exports = (sequelize, DataTypes) => sequelize.define("HorarioTurma", {
  id: { type:DataTypes.INTEGER, primaryKey:true, autoIncrement:true },
  turma_id: { type:DataTypes.INTEGER, allowNull:false },
  dia_semana: { type:DataTypes.SMALLINT, allowNull:false, validate:{min:0,max:6,isInt:true} },
  hora_inicio: { type:DataTypes.TIME, allowNull:false },
  hora_fim: { type:DataTypes.TIME, allowNull:false },
}, { tableName:"horarios_turma", timestamps:false });
