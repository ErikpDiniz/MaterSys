module.exports = (sequelize, DataTypes) => sequelize.define("Aviso", {
  id:{type:DataTypes.INTEGER,primaryKey:true,autoIncrement:true},
  turma_id:{type:DataTypes.INTEGER,allowNull:false},
  autor_id:{type:DataTypes.INTEGER,allowNull:true},
  titulo:{type:DataTypes.STRING(150),allowNull:false},
  conteudo:{type:DataTypes.TEXT,allowNull:false},
}, {tableName:"avisos",timestamps:true,createdAt:"created_at",updatedAt:"updated_at"});
