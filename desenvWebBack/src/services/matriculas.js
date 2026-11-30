const { hoje } = require("../utils/validacoes");

module.exports = async function gerarMatricula(sequelize, transaction) {
  const ano = Number(hoje().slice(0, 4));
  // O PostgreSQL serializa cadastros concorrentes no contador do ano.
  // GREATEST também contempla matrículas inseridas por seeds/importações.
  const [linhas] = await sequelize.query(`
    INSERT INTO matricula_sequencias (ano, ultimo)
    SELECT :ano, COALESCE(MAX(substring(matricula, 5)::bigint), 0) + 1
    FROM alunos WHERE matricula ~ :padrao
    ON CONFLICT (ano) DO UPDATE SET ultimo = GREATEST(
      matricula_sequencias.ultimo + 1, EXCLUDED.ultimo
    ) RETURNING ultimo
  `, { replacements: { ano, padrao: `^${ano}[0-9]{2,14}$` }, transaction });
  return String(ano) + String(linhas[0].ultimo).padStart(2, "0");
};
