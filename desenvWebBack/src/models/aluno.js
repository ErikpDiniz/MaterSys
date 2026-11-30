'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Aluno extends Model {
    static associate(models) {
      Aluno.belongsTo(models.Usuario, {
        foreignKey: 'usuario_id',
        as: 'usuario'
      });
    }
  }

  Aluno.init({
    usuario_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true
    },
    matricula: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    nascimento: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    telefone: {
      type: DataTypes.STRING,
      allowNull: true
    },
    data_ingresso: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    situacao: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'ativo',
      validate: { isIn: [['ativo', 'inativo', 'trancado']] }
    }
  }, {
    sequelize,
    modelName: 'Aluno',
    tableName: 'alunos',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Aluno;
};
