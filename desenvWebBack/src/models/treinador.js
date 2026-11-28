'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Treinador extends Model {
    static associate(models) {
      Treinador.belongsTo(models.Usuario, {
        foreignKey: 'usuario_id',
        as: 'usuario'
      });
    }
  }

  Treinador.init({
    usuario_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true
    },
    especializacao: {
      type: DataTypes.STRING,
      allowNull: false
    },
    apresentacao: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    data_ingresso: {
      type: DataTypes.DATEONLY,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'Treinador',
    tableName: 'treinadores',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Treinador;
};
