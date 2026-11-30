"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.createTable("matricula_sequencias", {
        ano: { type: Sequelize.INTEGER, primaryKey: true, allowNull: false },
        ultimo: { type: Sequelize.BIGINT, allowNull: false },
      }, { transaction });
      // Preserva matrículas anteriores e começa após a maior sequência de cada ano.
      await queryInterface.sequelize.query(`
        INSERT INTO matricula_sequencias (ano, ultimo)
        SELECT substring(matricula, 1, 4)::integer,
               max(substring(matricula, 5)::bigint)
        FROM alunos WHERE matricula ~ '^[0-9]{4}[0-9]{2,14}$'
        GROUP BY substring(matricula, 1, 4)::integer
      `, { transaction });
    });
  },
  async down(queryInterface) { await queryInterface.dropTable("matricula_sequencias"); },
};
