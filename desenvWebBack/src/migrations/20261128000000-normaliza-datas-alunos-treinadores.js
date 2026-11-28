// Compatibiliza as migrations anteriores com os campos de data dos modelos.
module.exports = {
  async up(q) {
    await q.sequelize.transaction(async transaction => {
      for (const tabela of ["alunos", "treinadores"]) {
        const colunas = await q.describeTable(tabela, { transaction });
        for (const [antigo, novo] of [["createdAt", "created_at"], ["updatedAt", "updated_at"]]) {
          if (colunas[antigo] && !colunas[novo]) await q.renameColumn(tabela, antigo, novo, { transaction });
        }
      }
    });
  },
  async down(q) {
    await q.sequelize.transaction(async transaction => {
      for (const tabela of ["alunos", "treinadores"]) {
        const colunas = await q.describeTable(tabela, { transaction });
        for (const [antigo, novo] of [["created_at", "createdAt"], ["updated_at", "updatedAt"]]) {
          if (colunas[antigo] && !colunas[novo]) await q.renameColumn(tabela, antigo, novo, { transaction });
        }
      }
    });
  },
};
