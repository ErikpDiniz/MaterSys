"use strict";
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async transaction => {
    await queryInterface.createTable("avisos", {
      id:{type:Sequelize.INTEGER,primaryKey:true,autoIncrement:true,allowNull:false},
      turma_id:{type:Sequelize.INTEGER,allowNull:false,references:{model:"turmas",key:"id"},onDelete:"CASCADE",onUpdate:"CASCADE"},
      autor_id:{type:Sequelize.INTEGER,allowNull:true,references:{model:"usuarios",key:"id"},onDelete:"SET NULL",onUpdate:"CASCADE"},
      titulo:{type:Sequelize.STRING(150),allowNull:false},
      conteudo:{type:Sequelize.TEXT,allowNull:false},
      created_at:{type:Sequelize.DATE,allowNull:false},
      updated_at:{type:Sequelize.DATE,allowNull:false},
    }, { transaction });
    await queryInterface.addIndex("avisos",["turma_id","created_at"], { transaction });
    });
  },
  async down(queryInterface) { await queryInterface.dropTable("avisos"); },
};
