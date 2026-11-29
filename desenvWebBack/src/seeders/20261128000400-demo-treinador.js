require("../configs/load-env");
const bcrypt = require("bcryptjs");
module.exports = {
  async up(q) {
    if (process.env.NODE_ENV === "production") throw new Error("Seed de demonstração permitido apenas em desenvolvimento/teste.");
    const now = new Date();
    const [[existente]] = await q.sequelize.query(
      "SELECT id FROM usuarios WHERE email = :email",
      { replacements: { email: "treinador@teste.com" } }
    );
    if (existente) return;
    await q.bulkInsert("usuarios", [{
      nome: "Treinador Demonstração", email: "treinador@teste.com",
      senha: await bcrypt.hash("123456", 10), perfil: "TREINADOR", ativo: true,
      created_at: now, updated_at: now,
    }]);
    const [[usuario]] = await q.sequelize.query(
      "SELECT id FROM usuarios WHERE email = :email",
      { replacements: { email: "treinador@teste.com" } }
    );
    await q.bulkInsert("treinadores", [{
      usuario_id: usuario.id, especializacao: "Jiu-Jitsu",
      apresentacao: "Treinador demonstrativo IRONGATE.",
      data_ingresso: "2026-01-01", created_at: now, updated_at: now,
    }]);
  },
  async down(q) {
    const [[usuario]] = await q.sequelize.query(
      "SELECT id FROM usuarios WHERE email = :email",
      { replacements: { email: "treinador@teste.com" } }
    );
    if (!usuario) return;
    await q.bulkDelete("treinadores", { usuario_id: usuario.id }, {});
    await q.bulkDelete("usuarios", { email: "treinador@teste.com" }, {});
  },
};
