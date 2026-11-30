"use strict";
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.createTable("horarios_turma", {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
        turma_id: { type: Sequelize.INTEGER, allowNull: false, references: { model:"turmas", key:"id" }, onDelete:"CASCADE", onUpdate:"CASCADE" },
        dia_semana: { type: Sequelize.SMALLINT, allowNull: false },
        hora_inicio: { type: Sequelize.TIME, allowNull: false },
        hora_fim: { type: Sequelize.TIME, allowNull: false },
      }, { transaction });
      await queryInterface.addIndex("horarios_turma", ["turma_id", "dia_semana", "hora_inicio"], { unique:true, name:"horarios_turma_inicio_unico", transaction });
      await queryInterface.sequelize.query(`ALTER TABLE horarios_turma
        ADD CONSTRAINT horarios_turma_dia_valido CHECK (dia_semana BETWEEN 0 AND 6),
        ADD CONSTRAINT horarios_turma_intervalo_valido CHECK (hora_inicio < hora_fim AND hora_fim < TIME '24:00:00')`, { transaction });
      // O texto antigo permanece intacto: não há conversão automática de horários descritivos.
    });
  },
  async down(queryInterface) { await queryInterface.dropTable("horarios_turma"); },
};
