const test = require("node:test");
const assert = require("node:assert/strict");
const modelos = require("../src/models");
const servicos = require("../src/services/cadastroService")(modelos);
test("Todos os cadastros carregam com seus modelos e relacionamentos", async () => {
  try {
    for (const nome of ["usuarios", "planos", "contratos", "alunos", "treinadores", "modalidades", "turmas", "inscricoes"]) {
      const registros = await servicos[nome].listar({ perfil: "ADMIN" });
      assert.ok(Array.isArray(registros), nome + " deve retornar uma lista");
    }
  } finally { await modelos.sequelize.close(); }
});
