const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
require("../src/configs/load-env");
const modelos = require("../src/models");
const { criarApp } = require("../src/app");
const bcrypt = require("bcryptjs");

test("Integração PostgreSQL: login, permissões e CRUD de todas as entidades", { skip: !process.env.DB_NAME, timeout: 60000 }, async t => {
  const server = criarApp(modelos).listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const prefix = "teste-" + Date.now();
  const criados = { usuarios: [], planos: [], contratos: [], modalidades: [], turmas: [], inscricoes: [], alunos: [] };
  const contratosInscricao=[];
  async function api(path, method = "GET", body, token) {
    const response = await fetch(base + path, {
      method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  }
  try {
    await t.test("Banco conectado e rotas privadas protegidas", async () => {
      assert.equal((await api("/health")).status, 200);
      assert.equal((await api("/usuarios")).status, 401);
      assert.equal((await api("/planos")).status, 401);
      assert.equal((await api("/contratos")).status, 401);
      assert.equal((await api("/usuarios", "GET", undefined, "token-falso")).status, 401);
    });
    await t.test("Credenciais inválidas não autenticam", async () => {
      assert.equal((await api("/login", "POST", { email: "inexistente@teste.com", senha: "errada" })).status, 401);
      assert.equal((await api("/login", "POST", { email: { teste: true }, senha: "123456" })).status, 400);
    });
    const login = await api("/login", "POST", {
      email: process.env.ADMIN_SEED_EMAIL || "admin@teste.com",
      senha: process.env.ADMIN_SEED_PASSWORD || "123456",
    });
    assert.equal(login.status, 200, "Execute npm run db:seed antes dos testes.");
    const admin = login.body.token;
    await t.test("Login retorna sessão válida e nunca retorna hash da senha", async () => {
      assert.ok(admin && admin !== "token-fake-123");
      assert.equal(login.body.usuario.perfil, "ADMIN");
      assert.equal(login.body.usuario.senha, undefined);
      assert.equal((await api("/auth/me", "GET", undefined, admin)).status, 200);
      assert.equal((await api("/usuarios", "GET", undefined, admin)).body.some(u => u.senha), false);
    });
    const usuario = await api("/usuarios", "POST", { nome: "Aluno de teste", email: prefix + "@teste.com", senha: "123456", perfil: "ALUNO" }, admin);
    assert.equal(usuario.status, 201);
    criados.usuarios.push(usuario.body.id);
    await t.test("Cadastro salva hash, valida campos e impede duplicidade", async () => {
      assert.equal(usuario.body.senha, undefined);
      const salvo = await modelos.Usuario.scope("comSenha").findByPk(usuario.body.id);
      assert.notEqual(salvo.senha, "123456");
      assert.equal(await bcrypt.compare("123456", salvo.senha), true);
      assert.equal((await api("/usuarios", "POST", { nome: "Duplicado", email: prefix + "@teste.com", senha: "123456" }, admin)).status, 409);
      assert.equal((await api("/usuarios", "POST", { nome: "Inválido", email: "invalido", senha: "123456" }, admin)).status, 400);
    });
    const loginAluno = await api("/login", "POST", { email: prefix + "@teste.com", senha: "123456" });
    const aluno = loginAluno.body.token;
    const plano = await api("/planos", "POST", { nome: prefix, valor_mensal: "180.50", limite_modalidades: 2 }, admin);
    assert.equal(plano.status, 201);
    criados.planos.push(plano.body.id);
    await t.test("Aluno consulta planos, mas não administra cadastros", async () => {
      assert.equal((await api("/planos", "GET", undefined, aluno)).status, 200);
      assert.equal((await api("/usuarios", "GET", undefined, aluno)).status, 403);
      assert.equal((await api("/planos", "POST", { nome: "Proibido", valor_mensal: 1 }, aluno)).status, 403);
      assert.equal((await api("/planos", "POST", { nome: "Negativo", valor_mensal: -1 }, admin)).status, 400);
    });
    const contrato = await api("/contratos", "POST", {
      usuario_id: usuario.body.id, plano_id: plano.body.id, data_inicio: "2026-01-01", data_fim: "2026-12-31",
    }, admin);
    assert.equal(contrato.status, 201);
    criados.contratos.push(contrato.body.id);
    await t.test("Contrato usa valor do plano e valida conta do aluno e datas", async () => {
      assert.equal(Number(contrato.body.valor_mensal), 180.5);
      assert.equal((await api("/contratos", "POST", { usuario_id: login.body.usuario.id, plano_id: plano.body.id, data_inicio: "2026-01-01", data_fim: "2026-12-31" }, admin)).status, 400);
      assert.equal((await api("/contratos/" + contrato.body.id, "PUT", { data_fim: "2025-12-31" }, admin)).status, 400);
      assert.equal((await api("/contratos/" + contrato.body.id, "PUT", { data_inicio: "2026-02-30" }, admin)).status, 400);
    });
    await t.test("Aluno acessa somente seus próprios contratos", async () => {
      const lista = await api("/contratos", "GET", undefined, aluno);
      assert.equal(lista.status, 200);
      assert.equal(lista.body.length, 1);
      assert.equal(lista.body[0].id, contrato.body.id);
      assert.equal(lista.body[0].aluno.senha, undefined);
      const outro = await modelos.Contrato.findOne({ where: { observacoes: "Contrato demonstrativo IRONGATE" } });
      assert.ok(outro);
      assert.equal((await api("/contratos/" + outro.id, "GET", undefined, aluno)).status, 404);
    });
    await t.test("Preço do contrato preservado e chaves estrangeiras protegidas", async () => {
      assert.equal((await api("/planos/" + plano.body.id, "PUT", { valor_mensal: "250.00" }, admin)).status, 200);
      assert.equal(Number((await api("/contratos/" + contrato.body.id, "GET", undefined, admin)).body.valor_mensal), 180.5);
      assert.equal((await api("/planos/" + plano.body.id, "DELETE", undefined, admin)).status, 409);
      assert.equal((await api("/planos/" + plano.body.id, "PUT", { ativo: false }, admin)).status, 200);
      assert.equal((await api("/contratos/" + contrato.body.id, "PUT", { plano_id: plano.body.id, status: "CANCELADO" }, admin)).status, 200);
      assert.equal((await api("/usuarios/" + usuario.body.id, "DELETE", undefined, admin)).status, 409);
    });
    await t.test("Edição do usuário e revogação de sessão ao desativar", async () => {
      assert.equal((await api("/usuarios/" + usuario.body.id, "PUT", { nome: "Aluno alterado", ativo: false }, admin)).status, 200);
      assert.equal((await api("/auth/me", "GET", undefined, aluno)).status, 401);
      assert.equal((await api("/contratos/" + contrato.body.id, "PUT", { usuario_id: usuario.body.id, status: "ENCERRADO" }, admin)).status, 200);
      assert.equal((await api("/login", "POST", { email: prefix + "@teste.com", senha: "123456" })).status, 401);
      assert.equal((await api("/usuarios/" + login.body.usuario.id, "PUT", { ativo: false }, admin)).status, 400);
    });
    await t.test("Exclusão na ordem correta remove somente as fixtures de teste", async () => {
      for (const nome of ["contratos", "planos", "usuarios"]) {
        for (const id of criados[nome]) assert.equal((await api("/" + nome + "/" + id, "DELETE", undefined, admin)).status, 204);
      }
    });

    // --- Modalidade, Turma e Inscrição ---
    await t.test("Modalidade: CRUD e validações básicas", async () => {
      // nome obrigatório
      assert.equal((await api("/modalidades", "POST", { nome: "" }, admin)).status, 400);
      // criar
      const mod = await api("/modalidades", "POST", { nome: prefix + "-mod", descricao: "Luta em pé" }, admin);
      assert.equal(mod.status, 201);
      assert.equal(mod.body.nome, prefix + "-mod");
      criados.modalidades.push(mod.body.id);
      // nome único
      assert.equal((await api("/modalidades", "POST", { nome: prefix + "-mod" }, admin)).status, 409);
      // obter
      assert.equal((await api("/modalidades/" + mod.body.id, "GET", undefined, admin)).status, 200);
      // atualizar
      assert.equal((await api("/modalidades/" + mod.body.id, "PUT", { descricao: "Atualizado" }, admin)).status, 200);
      // listar inclui o criado
      const lista = (await api("/modalidades", "GET", undefined, admin)).body;
      assert.ok(lista.some(m => m.id === mod.body.id));
    });

    await t.test("Turma: CRUD, relacionamentos e validações básicas", async () => {
      const modId = criados.modalidades[0];
      // buscar treinador do seed
      const treinadores = (await api("/treinadores", "GET", undefined, admin)).body;
      assert.ok(treinadores.length > 0, "Execute npm run db:seed para ter um treinador de teste.");
      const treinadorId = treinadores[0].id;
      // campos obrigatórios
      assert.equal((await api("/turmas", "POST", { modalidade_id: modId, treinador_id: treinadorId, nivel: "", capacidade: 10, local: "Sala A", horario_semanal: "Seg 19h" }, admin)).status, 400);
      assert.equal((await api("/turmas", "POST", { modalidade_id: modId, treinador_id: treinadorId, nivel: "Iniciante", capacidade: 0, local: "Sala A", horario_semanal: "Seg 19h" }, admin)).status, 400);
      // modalidade inexistente
      assert.equal((await api("/turmas", "POST", { modalidade_id: 999999, treinador_id: treinadorId, nivel: "Iniciante", capacidade: 10, local: "Sala A", horario_semanal: "Seg 19h" }, admin)).status, 404);
      // criar com sucesso
      const turma = await api("/turmas", "POST", { modalidade_id: modId, treinador_id: treinadorId, nivel: "Iniciante", capacidade: 2, local: "Sala A", horario_semanal: "Seg e Qua 19h" }, admin);
      assert.equal(turma.status, 201);
      assert.equal(turma.body.modalidade.id, modId);
      assert.equal(turma.body.treinador.id, treinadorId);
      criados.turmas.push(turma.body.id);
      // obter retorna relacionamentos
      const obtida = (await api("/turmas/" + turma.body.id, "GET", undefined, admin)).body;
      assert.ok(obtida.modalidade);
      assert.ok(obtida.treinador);
    });

    await t.test("Inscrição: CRUD, isolamento e capacidade máxima", async () => {
      const turmaId = criados.turmas[0];
      // criar usuário e aluno de teste para inscrição
      const uAluno1 = await api("/usuarios", "POST", { nome: "Aluno Inscricao 1", email: prefix + "-insc1@teste.com", senha: "123456", perfil: "ALUNO" }, admin);
      assert.equal(uAluno1.status, 201);
      criados.usuarios.push(uAluno1.body.id);
      const aAluno1 = await api("/alunos", "POST", { usuario_id: uAluno1.body.id, matricula: prefix + "-m1", nascimento: "2000-01-01", data_ingresso: "2026-01-01" }, admin);
      assert.equal(aAluno1.status, 201);
      criados.alunos.push(aAluno1.body.id);

      const uAluno2 = await api("/usuarios", "POST", { nome: "Aluno Inscricao 2", email: prefix + "-insc2@teste.com", senha: "123456", perfil: "ALUNO" }, admin);
      assert.equal(uAluno2.status, 201);
      criados.usuarios.push(uAluno2.body.id);
      const aAluno2 = await api("/alunos", "POST", { usuario_id: uAluno2.body.id, matricula: prefix + "-m2", nascimento: "2001-05-10", data_ingresso: "2026-01-01" }, admin);
      assert.equal(aAluno2.status, 201);
      criados.alunos.push(aAluno2.body.id);

      const uAluno3 = await api("/usuarios", "POST", { nome: "Aluno Inscricao 3", email: prefix + "-insc3@teste.com", senha: "123456", perfil: "ALUNO" }, admin);
      assert.equal(uAluno3.status, 201);
      criados.usuarios.push(uAluno3.body.id);
      const aAluno3 = await api("/alunos", "POST", { usuario_id: uAluno3.body.id, matricula: prefix + "-m3", nascimento: "2002-09-20", data_ingresso: "2026-01-01" }, admin);
      assert.equal(aAluno3.status, 201);
      criados.alunos.push(aAluno3.body.id);

      const planoInscricao=await modelos.Plano.findOne({where:{limite_modalidades:null,ativo:true}});
      for (const u of [uAluno1,uAluno2,uAluno3]) {
        const c=await api("/contratos","POST",{usuario_id:u.body.id,plano_id:planoInscricao.id,data_inicio:"2026-01-01",data_fim:"2026-12-31"},admin);
        assert.equal(c.status,201);contratosInscricao.push(c.body.id);criados.contratos.push(c.body.id);
      }

      // data obrigatória e válida
      assert.equal((await api("/inscricoes", "POST", { aluno_id: aAluno1.body.id, turma_id: turmaId, data_inscricao: "data-errada", situacao: "ativa" }, admin)).status, 400);
      // aluno inexistente
      assert.equal((await api("/inscricoes", "POST", { aluno_id: 999999, turma_id: turmaId, data_inscricao: "2026-01-10", situacao: "ativa" }, admin)).status, 404);

      // preencher as 2 vagas disponíveis (capacidade = 2)
      const insc1 = await api("/inscricoes", "POST", { aluno_id: aAluno1.body.id, turma_id: turmaId, data_inscricao: "2026-01-10", situacao: "ativa" }, admin);
      assert.equal(insc1.status, 201);
      assert.ok(insc1.body.aluno);
      assert.ok(insc1.body.turma);
      criados.inscricoes.push(insc1.body.id);

      const insc2 = await api("/inscricoes", "POST", { aluno_id: aAluno2.body.id, turma_id: turmaId, data_inscricao: "2026-01-11", situacao: "ativa" }, admin);
      assert.equal(insc2.status, 201);
      criados.inscricoes.push(insc2.body.id);

      // turma lotada — terceira inscrição deve ser rejeitada
      assert.equal((await api("/inscricoes", "POST", { aluno_id: aAluno3.body.id, turma_id: turmaId, data_inscricao: "2026-01-12", situacao: "ativa" }, admin)).status, 400);

      // isolamento: aluno1 só vê suas próprias inscrições
      const loginAluno1 = await api("/login", "POST", { email: prefix + "-insc1@teste.com", senha: "123456" });
      const tokenAluno1 = loginAluno1.body.token;
      const listaAluno1 = await api("/inscricoes", "GET", undefined, tokenAluno1);
      assert.equal(listaAluno1.status, 200);
      assert.ok(listaAluno1.body.every(i => i.id === insc1.body.id));
      // aluno1 não acessa inscrição do aluno2
      assert.equal((await api("/inscricoes/" + insc2.body.id, "GET", undefined, tokenAluno1)).status, 404);
    });

    await t.test("Limpeza das fixtures de Modalidade, Turma e Inscrição", async () => {
      for (const id of criados.inscricoes) assert.equal((await api("/inscricoes/" + id, "DELETE", undefined, admin)).status, 204);
      for (const id of contratosInscricao) assert.equal((await api("/contratos/"+id,"DELETE",undefined,admin)).status,204);
      for (const id of criados.alunos) assert.equal((await api("/alunos/" + id, "DELETE", undefined, admin)).status, 204);
      // usuários dos alunos de inscrição criados neste bloco
      for (let i = criados.usuarios.length - 3; i < criados.usuarios.length; i++) {
        assert.equal((await api("/usuarios/" + criados.usuarios[i], "DELETE", undefined, admin)).status, 204);
      }
      for (const id of criados.turmas) assert.equal((await api("/turmas/" + id, "DELETE", undefined, admin)).status, 204);
      for (const id of criados.modalidades) assert.equal((await api("/modalidades/" + id, "DELETE", undefined, admin)).status, 204);
    });
  } finally {
    // Apenas os IDs criados por este teste; nunca apaga os seeds nem outros cadastros.
    for (const [nome, model] of [
      ["inscricoes", modelos.Inscricao],
      ["alunos", modelos.Aluno],
      ["turmas", modelos.Turma],
      ["modalidades", modelos.Modalidade],
      ["contratos", modelos.Contrato],
      ["planos", modelos.Plano],
      ["usuarios", modelos.Usuario],
    ]) {
      if (criados[nome] && criados[nome].length) await model.destroy({ where: { id: criados[nome] } });
    }
    await new Promise(resolve => server.close(resolve));
    await modelos.sequelize.close();
  }
});
