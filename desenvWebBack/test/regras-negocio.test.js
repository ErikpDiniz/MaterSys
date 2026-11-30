const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const crypto = require("node:crypto");
const modelos = require("../src/models");
const { criarApp } = require("../src/app");

test("Regressões QOL: permissões, vínculos e vagas concorrentes", { skip: !process.env.DB_NAME, timeout: 60000 }, async t => {
  const server = criarApp(modelos).listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const prefix = "qol-" + crypto.randomUUID().slice(0, 8);
  const criados = { usuarios: [], alunos: [], treinadores: [], modalidades: [], turmas: [], inscricoes: [], planos: [], contratos: [] };
  let sequencia = 0;
  let planoLivre;
  async function api(route, method = "GET", body, token = admin) {
    const r = await fetch(base + route, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { status: r.status, body: r.status === 204 ? null : await r.json() };
  }
  let admin;
  async function criar(nome, body) {
    const r = await api("/" + nome, "POST", body);
    assert.equal(r.status, 201, nome + ": " + JSON.stringify(r.body));
    criados[nome].push(r.body.id);
    return r.body;
  }
  async function usuario(perfil = "ALUNO") {
    return criar("usuarios", { nome: prefix, email: prefix + (++sequencia) + "@teste.com", senha: "123456", perfil });
  }
  async function aluno() {
    const u = await usuario();
    const a = await criar("alunos", { usuario_id: u.id, matricula: prefix + (++sequencia), nascimento: "2000-01-01", data_ingresso: "2026-01-01", telefone: "11999999999" });
    await criar("contratos", {usuario_id:u.id,plano_id:planoLivre.id,data_inicio:"2026-01-01",data_fim:"2026-12-31"});
    return { ...a, conta: u };
  }
  let modalidade, treinador;
  async function turma(capacidade = 1) {
    return criar("turmas", { modalidade_id: modalidade.id, treinador_id: treinador.id, nivel: prefix, local: "Sala de teste", capacidade });
  }
  const inscricao = (a, turma, situacao = "ativa") => ({ aluno_id: a.id, turma_id: turma.id, data_inscricao: "2026-11-29", situacao });
  try {
    const login = await api("/login", "POST", { email: process.env.ADMIN_SEED_EMAIL || "admin@teste.com", senha: process.env.ADMIN_SEED_PASSWORD || "123456" }, null);
    assert.equal(login.status, 200); admin = login.body.token;
    planoLivre=await criar("planos",{nome:prefix+" ilimitado",valor_mensal:"100.00",limite_modalidades:null});
    const [a1, a2, a3] = await Promise.all([aluno(), aluno(), aluno()]);
    const contaTreinador = await usuario("TREINADOR");
    treinador = await criar("treinadores", { usuario_id: contaTreinador.id, especializacao: "Boxe", data_ingresso: "2026-01-01" });
    modalidade = await criar("modalidades", { nome: prefix });

    await t.test("Aluno se inscreve somente por sua conta, sem duplicar e com reativação validada", async () => {
      const a=await aluno();
      const token=(await api("/login","POST",{email:a.conta.email,senha:"123456"},null)).body.token;
      const tr=await turma(2);
      for (const body of [{turma_id:tr.id,aluno_id:a1.id},{turma_id:tr.id,situacao:"inativa"},{turma_id:tr.id,data_inscricao:"2000-01-01"}]) assert.equal((await api("/aluno/inscricoes","POST",body,token)).status,400);
      assert.equal((await api("/aluno/inscricoes","POST",{turma_id:tr.id},admin)).status,403);
      const r=await api("/aluno/inscricoes","POST",{turma_id:tr.id},token);
      assert.equal(r.status,201);criados.inscricoes.push(r.body.id);
      assert.equal(r.body.aluno_id,a.id);assert.equal(r.body.situacao,"ativa");
      assert.equal(r.body.data_inscricao,require("../src/utils/validacoes").hoje());
      assert.equal((await api("/aluno/inscricoes","POST",{turma_id:tr.id},token)).status,409);
      const catalogo=(await api("/aluno/turmas","GET",undefined,token)).body;
      const minha=catalogo.find(t=>t.id===tr.id);
      assert.equal(minha.vagas_disponiveis,1);assert.equal(minha.minha_inscricao,"ativa");
      assert.equal(minha.inscricoes,undefined);
      await api("/inscricoes/"+r.body.id,"PUT",{situacao:"cancelada"});
      const reativada=await api("/aluno/inscricoes","POST",{turma_id:tr.id},token);
      assert.equal(reativada.status,201);assert.equal(reativada.body.id,r.body.id);
      assert.equal(await modelos.Inscricao.count({where:{aluno_id:a.id,turma_id:tr.id}}),1);
      const semCadastro=await usuario();
      const semToken=(await api("/login","POST",{email:semCadastro.email,senha:"123456"},null)).body.token;
      assert.equal((await api("/aluno/inscricoes","POST",{turma_id:tr.id},semToken)).status,400);
    });

    await t.test("Autoinscrição respeita vagas concorrentes e limite do plano", async () => {
      const a=await aluno(),b=await aluno();
      const tokenA=(await api("/login","POST",{email:a.conta.email,senha:"123456"},null)).body.token;
      const tokenB=(await api("/login","POST",{email:b.conta.email,senha:"123456"},null)).body.token;
      const tr=await turma(1);
      const rs=await Promise.all([api("/aluno/inscricoes","POST",{turma_id:tr.id},tokenA),api("/aluno/inscricoes","POST",{turma_id:tr.id},tokenB)]);
      for (const r of rs) if(r.status===201)criados.inscricoes.push(r.body.id);
      assert.deepEqual(rs.map(r=>r.status).sort(),[201,400]);
      assert.equal(await modelos.Inscricao.count({where:{turma_id:tr.id,situacao:"ativa"}}),1);
      const basico=await criar("planos",{nome:prefix+" auto básico",valor_mensal:"120.00",limite_modalidades:1});
      const c=await modelos.Contrato.findOne({where:{usuario_id:a.usuario_id}});
      await api("/contratos/"+c.id,"PUT",{plano_id:basico.id});
      const ta=await turma(5);
      const primeira=await api("/aluno/inscricoes","POST",{turma_id:ta.id},tokenA);
      assert.equal(primeira.status,201);criados.inscricoes.push(primeira.body.id);
      const m=await criar("modalidades",{nome:prefix+" auto outra"});
      const tb=await criar("turmas",{modalidade_id:m.id,treinador_id:treinador.id,nivel:prefix,local:"Sala",capacidade:5});
      const negada=await api("/aluno/inscricoes","POST",{turma_id:tb.id},tokenA);
      assert.equal(negada.status,400);assert.equal(negada.body.mensagem,"O limite do seu plano é 1 modalidade.");
      assert.equal(await modelos.Inscricao.count({where:{aluno_id:a.id,turma_id:tb.id}}),0);
    });

    await t.test("Plano limita modalidades distintas, preserva transferências e exige contrato ativo", async () => {
      const a=await aluno();
      const contrato=await modelos.Contrato.findOne({where:{usuario_id:a.usuario_id}});
      const basico=await criar("planos",{nome:prefix+" básico",valor_mensal:"120.00",limite_modalidades:1});
      const standard=await criar("planos",{nome:prefix+" standard",valor_mensal:"220.00",limite_modalidades:2});
      assert.equal((await api("/contratos/"+contrato.id,"PUT",{plano_id:basico.id})).status,200);
      const modB=await criar("modalidades",{nome:prefix+" B"});
      const ta=await turma(10), ta2=await turma(10);
      const tb=await criar("turmas",{modalidade_id:modB.id,treinador_id:treinador.id,nivel:prefix,capacidade:10,local:"Sala B"});
      const tb2=await criar("turmas",{modalidade_id:modB.id,treinador_id:treinador.id,nivel:prefix,capacidade:10,local:"Sala B2"});
      const ia=await criar("inscricoes",inscricao(a,ta));
      const ia2=await criar("inscricoes",inscricao(a,ta2));
      assert.equal((await api("/inscricoes","POST",inscricao(a,tb))).status,400);
      const ib=await criar("inscricoes",inscricao(a,tb,"cancelada"));
      assert.equal((await api("/inscricoes/"+ib.id,"PUT",{situacao:"ativa"})).status,400);
      assert.equal((await api("/inscricoes/"+ia2.id,"PUT",{turma_id:tb2.id})).status,400);
      await api("/inscricoes/"+ia.id,"PUT",{situacao:"cancelada"});
      assert.equal((await api("/inscricoes/"+ia2.id,"PUT",{turma_id:tb2.id})).status,200);
      assert.equal((await api("/turmas/"+tb2.id,"PUT",{modalidade_id:modalidade.id})).status,400);
      const c2=await criar("contratos",{usuario_id:a.usuario_id,plano_id:standard.id,data_inicio:"2026-01-01",data_fim:"2026-12-31"});
      assert.equal((await api("/inscricoes/"+ia.id,"PUT",{situacao:"ativa"})).status,200);
      assert.equal((await api("/contratos/"+c2.id,"PUT",{status:"CANCELADO"})).status,400);
      assert.equal((await api("/contratos/"+c2.id,"DELETE")).status,400);
      assert.equal((await api("/planos/"+standard.id,"PUT",{limite_modalidades:1})).status,400);
      assert.equal((await modelos.Plano.findByPk(standard.id)).limite_modalidades,2);
      await api("/inscricoes/"+ia.id,"PUT",{situacao:"cancelada"});
      await api("/inscricoes/"+ia2.id,"PUT",{situacao:"cancelada"});
      assert.equal((await api("/contratos/"+c2.id,"PUT",{status:"ENCERRADO"})).status,200);
      assert.equal((await api("/contratos/"+contrato.id,"PUT",{status:"ENCERRADO"})).status,200);
      assert.equal((await api("/inscricoes/"+ib.id,"PUT",{situacao:"ativa"})).status,400);
      assert.equal((await modelos.Inscricao.findByPk(ib.id)).situacao,"cancelada");
    });

    await t.test("Inscrições concorrentes não ultrapassam a última modalidade permitida", async () => {
      const a=await aluno();
      const plano=await criar("planos",{nome:prefix+" concorrência",valor_mensal:"120.00",limite_modalidades:1});
      const c=await modelos.Contrato.findOne({where:{usuario_id:a.usuario_id}});
      await api("/contratos/"+c.id,"PUT",{plano_id:plano.id});
      const mod=await criar("modalidades",{nome:prefix+" concorrente"});
      const t1=await turma(10),t2=await criar("turmas",{modalidade_id:mod.id,treinador_id:treinador.id,nivel:prefix,capacidade:10,local:"Sala"});
      const r=await Promise.all([api("/inscricoes","POST",inscricao(a,t1)),api("/inscricoes","POST",inscricao(a,t2))]);
      for (const item of r) if (item.status===201) criados.inscricoes.push(item.body.id);
      assert.deepEqual(r.map(item=>item.status).sort(),[201,400]);
    });

    await t.test("Vínculos de identidade não transferem inscrições e turmas para outra conta", async () => {
      const outroAluno=await usuario(), outroTreinador=await usuario("TREINADOR");
      assert.equal((await api("/alunos/"+a1.id,"PUT",{usuario_id:outroAluno.id})).status,400);
      assert.equal((await modelos.Aluno.findByPk(a1.id)).usuario_id,a1.usuario_id);
      assert.equal((await api("/treinadores/"+treinador.id,"PUT",{usuario_id:outroTreinador.id})).status,400);
      assert.equal((await modelos.Treinador.findByPk(treinador.id)).usuario_id,contaTreinador.id);
      assert.equal((await api("/alunos/"+a1.id,"PUT",{usuario_id:a1.usuario_id,telefone:"11988887777"})).status,200);
      assert.equal((await api("/treinadores/"+treinador.id,"PUT",{usuario_id:contaTreinador.id,especializacao:"Boxe"})).status,200);
    });

    await t.test("Aluno e treinador são impedidos de criar, editar e excluir em todas as rotas administrativas", async () => {
      for (const conta of [a1.conta,contaTreinador]) {
        const token=(await api("/login","POST",{email:conta.email,senha:"123456"},null)).body.token;
        for (const recurso of ["usuarios","alunos","treinadores","planos","contratos","modalidades","turmas","inscricoes"]) {
          for (const method of ["POST","PUT","DELETE"]) {
            const route="/"+recurso+(method === "POST" ? "" : "/1");
            assert.equal((await api(route,method,method === "DELETE" ? undefined : {},token)).status,403,conta.perfil+" "+method+" "+route);
          }
        }
      }
    });

    await t.test("Avisos respeitam turma, autor, inscrição ativa e perfil em todas as operações", async () => {
      const minha=await turma(5);
      const uOutro=await usuario("TREINADOR");
      const outro=await criar("treinadores",{usuario_id:uOutro.id,especializacao:"Boxe",data_ingresso:"2026-01-01"});
      const alheia=await criar("turmas",{modalidade_id:modalidade.id,treinador_id:outro.id,nivel:"Outra",capacidade:5,local:"Sala"});
      const tokens={};
      for (const u of [contaTreinador,uOutro,a1.conta,a2.conta]) tokens[u.id]=(await api("/login","POST",{email:u.email,senha:"123456"},null)).body.token;
      const token=tokens[contaTreinador.id], alunoToken=tokens[a1.conta.id], canceladoToken=tokens[a2.conta.id];
      const i=await criar("inscricoes",inscricao(a1,minha));
      await criar("inscricoes",inscricao(a2,minha,"cancelada"));
      const body={turma_id:minha.id,titulo:"Troca de horário",conteudo:"A aula começa às 19h.\nLevem água.",autor_id:uOutro.id};
      assert.equal((await api("/avisos","POST",body,null)).status,401);
      assert.equal((await api("/avisos","POST",body,alunoToken)).status,403);
      assert.equal((await api("/avisos","POST",{...body,titulo:" "},token)).status,400);
      assert.equal((await api("/avisos","POST",{...body,turma_id:alheia.id},token)).status,403);
      const criado=await api("/avisos","POST",body,token);
      assert.equal(criado.status,201);assert.equal(criado.body.autor_id,contaTreinador.id);
      const avisoAdmin=await api("/avisos","POST",{...body,titulo:"Aviso da recepção"},admin);
      const outroAviso=await api("/avisos","POST",{...body,turma_id:alheia.id,titulo:"Privado de outra turma"},tokens[uOutro.id]);
      assert.equal(outroAviso.status,201);
      const lista=(await api("/avisos?turma_id="+alheia.id,"GET",undefined,alunoToken)).body;
      assert.ok(lista.some(a=>a.id===criado.body.id));assert.ok(!lista.some(a=>a.id===outroAviso.body.id));
      assert.deepEqual(Object.keys(lista.find(a=>a.id===criado.body.id).autor).sort(),["id","nome"]);
      assert.equal((await api("/avisos","GET",undefined,canceladoToken)).body.length,0);
      assert.deepEqual((await api("/avisos/turmas","GET",undefined,alunoToken)).body.map(t=>t.id),[minha.id]);
      assert.equal((await api("/avisos/"+criado.body.id,"PUT",{...body,titulo:"Ataque"},tokens[uOutro.id])).status,403);
      assert.equal((await api("/avisos/"+criado.body.id,"DELETE",undefined,alunoToken)).status,403);
      assert.equal((await api("/avisos/"+avisoAdmin.body.id,"PUT",body,token)).status,403);
      assert.equal((await api("/avisos/"+criado.body.id,"PUT",{...body,turma_id:alheia.id},token)).status,400);
      assert.equal((await api("/avisos/"+criado.body.id,"PUT",{titulo:"Atualizado",conteudo:"Mensagem revisada"},token)).status,200);
      await api("/inscricoes/"+i.id,"PUT",{situacao:"cancelada"});
      assert.equal((await api("/avisos","GET",undefined,alunoToken)).body.length,0);
      await api("/turmas/"+minha.id,"PUT",{treinador_id:outro.id});
      assert.equal((await api("/avisos/"+criado.body.id,"DELETE",undefined,token)).status,403);
      assert.equal((await api("/avisos/"+criado.body.id,"DELETE",undefined,tokens[uOutro.id])).status,403);
      assert.equal((await api("/avisos/"+criado.body.id,"DELETE",undefined,admin)).status,204);
      assert.equal(await modelos.Aviso.findByPk(criado.body.id),null);
    });

    await t.test("Grade estruturada salva vários dias e rejeita sobreposições sem alterar a turma", async () => {
      const tr = await turma(5);
      const horarios = [{dia_semana:0,hora_inicio:"19:00",hora_fim:"20:00"},{dia_semana:2,hora_inicio:"18:00",hora_fim:"19:30"}];
      let r=await api("/turmas/"+tr.id,"PUT",{horarios});
      assert.equal(r.status,200); assert.equal(r.body.horarios.length,2);
      assert.equal((await api("/turmas/"+tr.id)).body.horarios[1].hora_fim,"19:30:00");
      const invalido=await api("/turmas/"+tr.id,"PUT",{nivel:"Não deve salvar",horarios:[...horarios,{dia_semana:0,hora_inicio:"19:30",hora_fim:"21:00"}]});
      assert.equal(invalido.status,400); assert.equal((await modelos.Turma.findByPk(tr.id)).nivel,tr.nivel);
      assert.equal(await modelos.HorarioTurma.count({where:{turma_id:tr.id}}),2);
      const outra=await turma();
      assert.equal((await api("/turmas/"+outra.id,"PUT",{horarios:[{dia_semana:0,hora_inicio:"19:30",hora_fim:"20:30"}]})).status,400);
      assert.equal((await api("/turmas/"+outra.id,"PUT",{horarios:[{dia_semana:0,hora_inicio:"20:00",hora_fim:"21:00"}]})).status,200);
      assert.equal((await api("/turmas/"+tr.id,"PUT",{horarios:[]})).status,200);
      assert.equal(await modelos.HorarioTurma.count({where:{turma_id:tr.id}}),0);
    });

    await t.test("Duas reservas concorrentes não duplicam horário do mesmo treinador", async () => {
      const a=await turma(), b=await turma();
      const horarios=[{dia_semana:4,hora_inicio:"08:00",hora_fim:"09:00"}];
      const respostas=await Promise.all([api("/turmas/"+a.id,"PUT",{horarios}),api("/turmas/"+b.id,"PUT",{horarios})]);
      assert.deepEqual(respostas.map(r=>r.status).sort(),[200,400]);
    });

    await t.test("Troca de treinador revalida a grade e exclusão remove horários vinculados", async () => {
      const u=await usuario("TREINADOR");
      const outro=await criar("treinadores",{usuario_id:u.id,especializacao:"Boxe",data_ingresso:"2026-01-01"});
      const horarios=[{dia_semana:3,hora_inicio:"10:00",hora_fim:"11:00"}];
      const tr=await criar("turmas",{modalidade_id:modalidade.id,treinador_id:outro.id,nivel:prefix,capacidade:2,local:"Sala",horarios});
      const minha=await turma();
      assert.equal((await api("/turmas/"+minha.id,"PUT",{horarios})).status,200);
      assert.equal((await api("/turmas/"+tr.id,"PUT",{treinador_id:treinador.id})).status,400);
      assert.equal((await modelos.Turma.findByPk(tr.id)).treinador_id,outro.id);
      assert.equal((await api("/turmas/"+tr.id,"DELETE")).status,204);
      assert.equal(await modelos.HorarioTurma.count({where:{turma_id:tr.id}}),0);
    });

    await t.test("Falha ao substituir horários desfaz também a alteração da turma", async () => {
      const tr=await turma();
      const horarios=[{dia_semana:5,hora_inicio:"09:00",hora_fim:"10:00"}];
      assert.equal((await api("/turmas/"+tr.id,"PUT",{horarios})).status,200);
      modelos.HorarioTurma.addHook("beforeBulkCreate","falha-grade",()=>{throw new Error("Falha controlada");});
      try {
        assert.equal((await api("/turmas/"+tr.id,"PUT",{nivel:"Não salvar",horarios:[{dia_semana:6,hora_inicio:"10:00",hora_fim:"11:00"}]})).status,500);
        assert.equal((await modelos.Turma.findByPk(tr.id)).nivel,tr.nivel);
        assert.equal((await modelos.HorarioTurma.findOne({where:{turma_id:tr.id}})).dia_semana,5);
      } finally { modelos.HorarioTurma.removeHook("beforeBulkCreate","falha-grade"); }
    });

    await t.test("Área do treinador lista somente suas turmas e seus alunos, sem dados pessoais extras", async () => {
      const minha = await turma(4);
      await api("/turmas/"+minha.id,"PUT",{horarios:[{dia_semana:1,hora_inicio:"17:00",hora_fim:"18:00"}]});
      await criar("inscricoes", inscricao(a1, minha));
      await criar("inscricoes", inscricao(a2, minha, "cancelada"));
      const outroUsuario = await usuario("TREINADOR");
      const outro = await criar("treinadores", { usuario_id: outroUsuario.id, especializacao: "Boxe", data_ingresso: "2026-01-01" });
      const alheia = await criar("turmas", { modalidade_id: modalidade.id, treinador_id: outro.id, nivel: "Outra turma", local: "Outra sala", capacidade: 5 });
      await criar("inscricoes", inscricao(a3, alheia));
      const login = await api("/login", "POST", { email: contaTreinador.email, senha: "123456" }, null);
      const resposta = await api("/treinador/turmas?treinador_id=" + outro.id, "GET", undefined, login.body.token);
      assert.equal(resposta.status, 200);
      assert.ok(resposta.body.some(t=>t.id===minha.id));
      assert.ok(!resposta.body.some(t=>t.id===alheia.id));
      const minhaResposta=resposta.body.find(t=>t.id===minha.id);
      assert.equal(minhaResposta.horarios[0].hora_inicio,"17:00:00");
      assert.deepEqual(minhaResposta.inscricoes.map(i => i.aluno_id).sort((a,b)=>a-b), [a1.id,a2.id].sort((a,b)=>a-b));
      assert.deepEqual(Object.keys(minhaResposta.inscricoes[0].aluno).sort(), ["id", "matricula", "usuario"]);
      assert.deepEqual(Object.keys(minhaResposta.inscricoes[0].aluno.usuario), ["nome"]);
      const loginOutro = await api("/login", "POST", { email: outroUsuario.email, senha: "123456" }, null);
      const deOutro = await api("/treinador/turmas", "GET", undefined, loginOutro.body.token);
      assert.deepEqual(deOutro.body.map(t=>t.id), [alheia.id]);
      const semCadastro = await usuario("TREINADOR");
      const loginSemCadastro = await api("/login", "POST", { email: semCadastro.email, senha: "123456" }, null);
      assert.deepEqual((await api("/treinador/turmas", "GET", undefined, loginSemCadastro.body.token)).body, []);
      const loginAluno = await api("/login", "POST", { email: a1.conta.email, senha: "123456" }, null);
      const minhasInscricoes=await api("/inscricoes","GET",undefined,loginAluno.body.token);
      assert.equal(minhasInscricoes.body.find(i=>i.turma_id===minha.id).turma.horarios[0].hora_fim,"18:00:00");
      assert.equal((await api("/treinador/turmas", "GET", undefined, loginAluno.body.token)).status, 403);
      assert.equal((await api("/treinador/turmas", "GET", undefined, admin)).status, 403);
      assert.equal((await api("/treinador/turmas", "GET", undefined, null)).status, 401);
      assert.equal((await api("/turmas/" + minha.id, "PUT", { capacidade: 10 }, login.body.token)).status, 403);
      assert.equal((await api("/alunos/" + a1.id, "GET", undefined, login.body.token)).status, 403);
    });

    await t.test("Matrículas automáticas são únicas e sequenciais em cadastros concorrentes", async () => {
      const ano = require("../src/utils/validacoes").hoje().slice(0, 4);
      const matriculas = [a1, a2, a3].map(a => a.matricula);
      assert.equal(new Set(matriculas).size, 3);
      assert.ok(matriculas.every(m => m.startsWith(ano) && /^\d{6,}$/.test(m)));
      const numeros = matriculas.map(m => Number(m.slice(4))).sort((a, b) => a - b);
      assert.deepEqual(numeros, [numeros[0], numeros[0] + 1, numeros[0] + 2]);
      assert.equal((await api("/alunos/" + a1.id, "PUT", { matricula: "alterada" })).status, 400);
      assert.equal((await modelos.Aluno.findByPk(a1.id)).matricula, a1.matricula);
    });

    await t.test("API rejeita datas futuras e relações de datas inconsistentes", async () => {
      for (const campo of ["nascimento", "data_ingresso"]) {
        assert.equal((await api("/alunos/" + a1.id, "PUT", { [campo]: "9999-12-31" })).status, 400);
      }
      assert.equal((await api("/alunos/" + a1.id, "PUT", { nascimento: "2026-02-01" })).status, 400);
      assert.equal((await api("/treinadores/" + treinador.id, "PUT", { data_ingresso: "9999-12-31" })).status, 400);
      const tr = await turma(3);
      assert.equal((await api("/inscricoes", "POST", { ...inscricao(a1, tr), data_inscricao: "9999-12-31" })).status, 400);
      assert.equal((await api("/inscricoes", "POST", { ...inscricao(a1, tr), data_inscricao: "2025-12-31" })).status, 400);
      await criar("inscricoes", { ...inscricao(a1, tr), data_inscricao: "2026-01-10" });
      assert.equal((await api("/alunos/" + a1.id, "PUT", { data_ingresso: "2026-02-01" })).status, 400);
      const plano = await modelos.Plano.findOne();
      assert.equal((await api("/contratos", "POST", { usuario_id: a1.usuario_id, plano_id: plano.id, data_inicio: "2090-01-01", data_fim: "2091-01-01", data_assinatura: "9999-12-31" })).status, 400);
    });

    await t.test("Aluno e treinador não consultam cadastros pessoais de terceiros", async () => {
      for (const conta of [a1.conta, contaTreinador]) {
        const login = await api("/login", "POST", { email: conta.email, senha: "123456" }, null);
        for (const route of ["/usuarios", "/alunos", "/alunos/" + a2.id, "/treinadores", "/treinadores/" + treinador.id]) {
          assert.equal((await api(route, "GET", undefined, login.body.token)).status, 403, route);
        }
        for (const route of ["/planos", "/modalidades", "/turmas", "/contratos", "/inscricoes"]) {
          assert.equal((await api(route, "GET", undefined, login.body.token)).status, 200, route);
        }
      }
    });

    await t.test("Transferência para turma lotada é rejeitada sem alterar a origem", async () => {
      const destino = await turma(), origem = await turma();
      await criar("inscricoes", inscricao(a1, destino));
      const i = await criar("inscricoes", inscricao(a2, origem));
      assert.equal((await api("/inscricoes/" + i.id, "PUT", { turma_id: destino.id })).status, 400);
      assert.equal((await modelos.Inscricao.findByPk(i.id)).turma_id, origem.id);
    });

    await t.test("Cancelar libera vaga e reativar exige vaga disponível", async () => {
      const tr = await turma();
      const i = await criar("inscricoes", inscricao(a1, tr));
      assert.equal((await api("/inscricoes/" + i.id, "PUT", { situacao: "cancelada" })).status, 200);
      const outra = await criar("inscricoes", inscricao(a2, tr));
      assert.equal((await api("/inscricoes/" + i.id, "PUT", { situacao: "ativa" })).status, 400);
      assert.equal((await api("/inscricoes/" + outra.id, "PUT", { situacao: "inativa" })).status, 200);
      assert.equal((await api("/inscricoes/" + i.id, "PUT", { situacao: "ativa" })).status, 200);
      // Editar a própria inscrição ativa não exige uma segunda vaga.
      assert.equal((await api("/inscricoes/" + i.id, "PUT", { data_inscricao: "2026-11-28" })).status, 200);
    });

    await t.test("Inscrições inativas não ocupam vagas e sua ativação é validada", async () => {
      const tr = await turma();
      await criar("inscricoes", inscricao(a1, tr));
      const inativa = await criar("inscricoes", inscricao(a2, tr, "inativa"));
      assert.equal((await api("/inscricoes/" + inativa.id, "PUT", { situacao: "ativa" })).status, 400);
    });

    await t.test("Capacidade não pode ficar abaixo da ocupação ativa", async () => {
      const tr = await turma(2);
      const i = await criar("inscricoes", inscricao(a1, tr));
      await criar("inscricoes", inscricao(a2, tr));
      assert.equal((await api("/turmas/" + tr.id, "PUT", { capacidade: 1 })).status, 400);
      assert.equal((await modelos.Turma.findByPk(tr.id)).capacidade, 2);
      await api("/inscricoes/" + i.id, "PUT", { situacao: "cancelada" });
      assert.equal((await api("/turmas/" + tr.id, "PUT", { capacidade: 1 })).status, 200);
    });

    await t.test("Duas criações concorrentes disputam a última vaga sem ultrapassar o limite", async () => {
      const tr = await turma();
      const respostas = await Promise.all([api("/inscricoes", "POST", inscricao(a1, tr)), api("/inscricoes", "POST", inscricao(a2, tr))]);
      for (const r of respostas) if (r.status === 201) criados.inscricoes.push(r.body.id);
      assert.deepEqual(respostas.map(r => r.status).sort(), [201, 400]);
      assert.equal(await modelos.Inscricao.count({ where: { turma_id: tr.id, situacao: "ativa" } }), 1);
    });

    await t.test("Duas transferências concorrentes também respeitam a última vaga", async () => {
      const tr1 = await turma(), tr2 = await turma(), destino = await turma();
      const i1 = await criar("inscricoes", inscricao(a1, tr1));
      const i2 = await criar("inscricoes", inscricao(a2, tr2));
      const respostas = await Promise.all([api("/inscricoes/" + i1.id, "PUT", { turma_id: destino.id }), api("/inscricoes/" + i2.id, "PUT", { turma_id: destino.id })]);
      assert.deepEqual(respostas.map(r => r.status).sort(), [200, 400]);
      assert.equal(await modelos.Inscricao.count({ where: { turma_id: destino.id, situacao: "ativa" } }), 1);
    });

    await t.test("Redução de capacidade e nova inscrição concorrentes preservam o limite", async () => {
      const tr = await turma(2);
      await criar("inscricoes", inscricao(a1, tr));
      const respostas = await Promise.all([api("/turmas/" + tr.id, "PUT", { capacidade: 1 }), api("/inscricoes", "POST", inscricao(a2, tr))]);
      if (respostas[1].status === 201) criados.inscricoes.push(respostas[1].body.id);
      assert.ok((respostas[0].status === 200 && respostas[1].status === 400) || (respostas[0].status === 400 && respostas[1].status === 201));
      const atual = await modelos.Turma.findByPk(tr.id);
      assert.ok(await modelos.Inscricao.count({ where: { turma_id: tr.id, situacao: "ativa" } }) <= atual.capacidade);
    });

    await t.test("Status inválido e capacidade fora do intervalo retornam erro de preenchimento", async () => {
      const tr = await turma(2);
      for (const situacao of ["inexistente", "", null]) {
        assert.equal((await api("/inscricoes", "POST", inscricao(a1, tr, situacao))).status, 400);
        assert.equal((await api("/alunos/" + a1.id, "PUT", { situacao })).status, 400);
      }
      for (const capacidade of [0, -1, 1.5, 2147483648, "abc"]) {
        assert.equal((await api("/turmas/" + tr.id, "PUT", { capacidade })).status, 400);
      }
    });

    await t.test("Conta desativada ou cadastro inativo não recebe nova inscrição ativa", async () => {
      const tr = await turma(3);
      assert.equal((await api("/usuarios/" + a3.usuario_id, "PUT", { ativo: false })).status, 200);
      assert.equal((await api("/inscricoes", "POST", inscricao(a3, tr))).status, 400);
      await api("/usuarios/" + a3.usuario_id, "PUT", { ativo: true });
      await api("/alunos/" + a3.id, "PUT", { situacao: "trancado" });
      assert.equal((await api("/inscricoes", "POST", inscricao(a3, tr))).status, 400);
      await api("/alunos/" + a3.id, "PUT", { situacao: "ativo" });
    });

    await t.test("Cancelamento de inscrição existente continua disponível para conta desativada", async () => {
      const tr = await turma();
      const i = await criar("inscricoes", inscricao(a3, tr));
      await api("/usuarios/" + a3.usuario_id, "PUT", { ativo: false });
      assert.equal((await api("/inscricoes/" + i.id, "PUT", { situacao: "cancelada" })).status, 200);
      await api("/usuarios/" + a3.usuario_id, "PUT", { ativo: true });
    });

    await t.test("Vínculos impedem trocar perfil; conta sem vínculo pode mudar", async () => {
      assert.equal((await api("/usuarios/" + a1.usuario_id, "PUT", { perfil: "TREINADOR" })).status, 400);
      assert.equal((await api("/usuarios/" + treinador.usuario_id, "PUT", { perfil: "ALUNO" })).status, 400);
      const livre = await usuario();
      assert.equal((await api("/usuarios/" + livre.id, "PUT", { perfil: "TREINADOR" })).status, 200);
      assert.equal((await modelos.Usuario.findByPk(a1.usuario_id)).perfil, "ALUNO");
    });

    await t.test("Treinador desativado não é atribuído a uma nova turma", async () => {
      await api("/usuarios/" + treinador.usuario_id, "PUT", { ativo: false });
      assert.equal((await api("/turmas", "POST", { modalidade_id: modalidade.id, treinador_id: treinador.id, nivel: "Teste", local: "Sala", capacidade: 2 })).status, 400);
      await api("/usuarios/" + treinador.usuario_id, "PUT", { ativo: true });
    });

    await t.test("Desativar usuário inativa aluno, cancela inscrições e libera as vagas", async () => {
      const tr1 = await turma(), tr2 = await turma();
      const i1 = await criar("inscricoes", inscricao(a3, tr1));
      const i2 = await criar("inscricoes", inscricao(a3, tr2));
      assert.equal((await api("/usuarios/" + a3.usuario_id, "PUT", { ativo: false })).status, 200);
      assert.equal((await modelos.Aluno.findByPk(a3.id)).situacao, "inativo");
      for (const i of [i1, i2]) assert.equal((await modelos.Inscricao.findByPk(i.id)).situacao, "cancelada");
      await criar("inscricoes", inscricao(a2, tr1));
      await api("/usuarios/" + a3.usuario_id, "PUT", { ativo: true });
      assert.equal((await modelos.Aluno.findByPk(a3.id)).situacao, "ativo");
      assert.equal((await modelos.Inscricao.findByPk(i1.id)).situacao, "cancelada");
    });

    await t.test("Inativar ou trancar aluno também bloqueia a conta e cancela sua inscrição", async () => {
      for (const situacao of ["inativo", "trancado"]) {
        const tr = await turma();
        const i = await criar("inscricoes", inscricao(a3, tr));
        assert.equal((await api("/alunos/" + a3.id, "PUT", { situacao })).status, 200);
        assert.equal((await modelos.Usuario.findByPk(a3.usuario_id)).ativo, false);
        assert.equal((await modelos.Inscricao.findByPk(i.id)).situacao, "cancelada");
        await api("/alunos/" + a3.id, "PUT", { situacao: "ativo" });
        assert.equal((await modelos.Usuario.findByPk(a3.usuario_id)).ativo, true);
        assert.equal((await modelos.Inscricao.findByPk(i.id)).situacao, "cancelada");
      }
    });

    await t.test("Desativação concorrente com inscrição não deixa inscrição ativa", async () => {
      const tr = await turma();
      const respostas = await Promise.all([api("/usuarios/" + a3.usuario_id, "PUT", { ativo: false }), api("/inscricoes", "POST", inscricao(a3, tr))]);
      assert.equal(respostas[0].status, 200);
      assert.ok([201, 400].includes(respostas[1].status));
      if (respostas[1].status === 201) criados.inscricoes.push(respostas[1].body.id);
      assert.equal(await modelos.Inscricao.count({ where: { aluno_id: a3.id, situacao: "ativa" } }), 0);
      await api("/alunos/" + a3.id, "PUT", { situacao: "ativo" });
    });

    await t.test("Falha no cancelamento desfaz toda a desativação", async () => {
      const tr = await turma();
      const i = await criar("inscricoes", inscricao(a3, tr));
      modelos.Inscricao.addHook("beforeBulkUpdate", "qol-falha-cancelamento", () => { throw new Error("Falha controlada de teste"); });
      try {
        assert.equal((await api("/usuarios/" + a3.usuario_id, "PUT", { ativo: false })).status, 500);
        assert.equal((await modelos.Usuario.findByPk(a3.usuario_id)).ativo, true);
        assert.equal((await modelos.Aluno.findByPk(a3.id)).situacao, "ativo");
        assert.equal((await modelos.Inscricao.findByPk(i.id)).situacao, "ativa");
      } finally { modelos.Inscricao.removeHook("beforeBulkUpdate", "qol-falha-cancelamento"); }
    });

    await t.test("Criar cadastro de aluno inativo também desativa a conta", async () => {
      const u = await usuario();
      await criar("alunos", { usuario_id: u.id, matricula: prefix + (++sequencia), nascimento: "2000-01-01", data_ingresso: "2026-01-01", situacao: "inativo" });
      assert.equal((await modelos.Usuario.findByPk(u.id)).ativo, false);
    });

    await t.test("Banco rejeita situações inválidas mesmo em atualização SQL direta", async () => {
      const transaction = await modelos.sequelize.transaction();
      try {
        await assert.rejects(modelos.sequelize.query("UPDATE alunos SET situacao = :situacao WHERE id = :id", { replacements: { situacao: "inexistente", id: a1.id }, transaction }), e => e.original?.code === "23514");
      } finally { await transaction.rollback(); }
    });
  } finally {
    for (const [nome, model] of [["inscricoes", modelos.Inscricao], ["turmas", modelos.Turma], ["modalidades", modelos.Modalidade], ["alunos", modelos.Aluno], ["treinadores", modelos.Treinador], ["contratos", modelos.Contrato], ["planos", modelos.Plano], ["usuarios", modelos.Usuario]]) {
      if (criados[nome].length) await model.destroy({ where: { id: criados[nome] } });
    }
    await new Promise(resolve => server.close(resolve));
    await modelos.sequelize.close();
  }
});
