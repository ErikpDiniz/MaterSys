const { Router } = require("express");
module.exports = (modelos) => {
  const router = Router();
  const auth = require("../services/authService")(modelos);
  const { autenticar, administrador } = require("../middlewares/auth")(auth);
  const servicos = require("../services/cadastroService")(modelos);
  router.use(require("./authRoutes")(auth));
  router.use(autenticar);
  router.get("/auth/me", (req, res) => res.json({ usuario: req.usuario }));
  const aluno=require("../controllers/alunoController")(servicos);
  router.get("/aluno/turmas",aluno.turmas);
  router.post("/aluno/inscricoes",aluno.inscrever);
  const avisos=require("../controllers/avisosController")(require("../services/avisosService")(modelos));
  router.get("/avisos/turmas",avisos.turmas);
  router.get("/avisos",avisos.listar);
  router.post("/avisos",avisos.criar);
  router.put("/avisos/:id",avisos.atualizar);
  router.delete("/avisos/:id",avisos.excluir);
  const treinador = require("../services/treinadorService")(modelos);
  router.get("/treinador/turmas", async (req, res) => {
    if (req.usuario.perfil !== "TREINADOR") return res.status(403).json({ mensagem: "Área exclusiva do treinador." });
    res.json(await treinador.turmas(req.usuario));
  });

  for (const nome of ["usuarios", "planos", "contratos", "alunos", "treinadores", "modalidades", "turmas", "inscricoes"]) {
    const recurso = Router();
    const controller = require("../controllers/cadastroController")(servicos[nome]);
    if (["usuarios", "alunos", "treinadores"].includes(nome)) recurso.use(administrador);
    recurso.get("/", controller.listar);
    recurso.get("/:id", controller.obter);
    recurso.post("/", administrador, controller.criar);
    recurso.put("/:id", administrador, controller.atualizar);
    recurso.delete("/:id", administrador, controller.excluir);
    router.use("/" + nome, recurso);
  }
  return router;
};
