const { Op } = require("sequelize");

module.exports = context => {
  const {
    Usuario, Aluno, Treinador, Modalidade, Turma, Inscricao, HorarioTurma, sequelize,
    erro, id, texto, data, hoje, situacao, capacidade, buscar, includesTurma, includesInscricao,
  } = context;
  const horariosService = require("./horariosService")(context);
  const limiteModalidades = require("./limiteModalidadesService")(context);

  function dadosTurma(body, novo) {
    const d = {};
    if (novo || body.nivel !== undefined) d.nivel = texto(body.nivel, "Nível", 50);
    if (novo || body.capacidade !== undefined) d.capacidade = capacidade(body.capacidade);
    if (novo || body.local !== undefined) d.local = texto(body.local, "Local", 255);
    return d;
  }

  async function relacoesTurma(body, atual, transaction) {
    const d = {};
    if (!atual || body.modalidade_id !== undefined) {
      d.modalidade_id = (await buscar(Modalidade, body.modalidade_id, { transaction })).id;
    }
    if (!atual || body.treinador_id !== undefined) {
      const treinador = await buscar(Treinador, body.treinador_id, { transaction });
      if (!atual || treinador.id !== atual.treinador_id) {
        const usuario = await Usuario.findByPk(treinador.usuario_id, { transaction });
        if (!usuario?.ativo || usuario.perfil !== "TREINADOR") throw erro("Selecione um treinador com conta ativa.");
      }
      d.treinador_id = treinador.id;
    }
    return d;
  }

  function dadosInscricao(body, novo) {
    const d = {};
    if (novo || body.aluno_id !== undefined) d.aluno_id = id(body.aluno_id);
    if (novo || body.turma_id !== undefined) d.turma_id = id(body.turma_id);
    if (novo || body.data_inscricao !== undefined) d.data_inscricao = data(body.data_inscricao, "Data da inscrição", true);
    if (body.situacao !== undefined) d.situacao = situacao(body.situacao, ["ativa", "inativa", "cancelada"]);
    else if (novo) d.situacao = "ativa";
    return d;
  }

  async function ocupacao(turmaId, transaction, ignorarId) {
    return Inscricao.count({
      where: { turma_id: turmaId, situacao: "ativa", ...(ignorarId ? { id: { [Op.ne]: ignorarId } } : {}) },
      transaction,
    });
  }

  async function salvarInscricao(valor, body, solicitante) {
    let d = solicitante ? null : dadosInscricao(body, !valor);
    return sequelize.transaction(async transaction => {
      await limiteModalidades.bloquear(transaction);
      if (solicitante) {
        const meuCadastro=await Aluno.findOne({where:{usuario_id:solicitante.id},attributes:["id"],transaction});
        if (!meuCadastro) throw erro("Seu cadastro de aluno ainda não foi concluído. Fale com a recepção.");
        const turmaId=id(body.turma_id);
        const existente=await Inscricao.findOne({where:{aluno_id:meuCadastro.id,turma_id:turmaId},transaction});
        if (existente?.situacao === "ativa") throw erro("Você já está inscrito nesta turma.",409);
        valor=existente?.id || null;
        d=dadosInscricao({aluno_id:meuCadastro.id,turma_id:turmaId,situacao:"ativa",data_inscricao:hoje()},!valor);
      }
      const anterior = valor ? await buscar(Inscricao, valor, { transaction }) : null;
      const final = { ...(anterior?.get({ plain: true }) || {}), ...d };

      // Mesmo bloqueio usado na edição de perfil, antes de validar a conta.
      const alunoInicial = await buscar(Aluno, final.aluno_id, { transaction });
      const usuario = await buscar(Usuario, alunoInicial.usuario_id, { transaction, lock: transaction.LOCK.UPDATE });
      const aluno = await buscar(Aluno, final.aluno_id, { transaction, lock: transaction.LOCK.UPDATE });
      if (final.data_inscricao < aluno.data_ingresso) throw erro("A data da inscrição não pode ser anterior à data de ingresso do aluno.");
      if (aluno.usuario_id !== usuario.id) throw erro("O cadastro do aluno mudou. Atualize a página e tente novamente.", 409);

      // Bloqueia origem e destino em ordem fixa para transferências concorrentes.
      const turmaIds = [...new Set([anterior?.turma_id, final.turma_id].filter(Boolean))].sort((a, b) => a - b);
      const turmas = new Map();
      for (const turmaId of turmaIds) {
        turmas.set(turmaId, await buscar(Turma, turmaId, { transaction, lock: transaction.LOCK.UPDATE }));
      }
      let inscricao;
      if (anterior) {
        inscricao = await buscar(Inscricao, valor, { transaction, lock: transaction.LOCK.UPDATE });
        if (inscricao.turma_id !== anterior.turma_id || inscricao.aluno_id !== anterior.aluno_id || inscricao.situacao !== anterior.situacao || inscricao.updated_at.getTime() !== anterior.updated_at.getTime()) {
          throw erro("A inscrição foi alterada por outra operação. Atualize a página e tente novamente.", 409);
        }
      }

      const novaOcupacao = !anterior || anterior.situacao !== "ativa" || anterior.turma_id !== final.turma_id || anterior.aluno_id !== final.aluno_id;
      if (final.situacao === "ativa") {
        if (novaOcupacao) await limiteModalidades.validar(usuario.id,transaction,{modalidadeId:turmas.get(final.turma_id).modalidade_id,ignorarInscricao:anterior?.id});
        if (novaOcupacao && (!usuario.ativo || usuario.perfil !== "ALUNO" || aluno.situacao !== "ativo")) {
          throw erro("A inscrição exige um aluno ativo com conta ativa e perfil ALUNO.");
        }
        if (await ocupacao(final.turma_id, transaction, anterior?.id) >= turmas.get(final.turma_id).capacidade) {
          throw erro("Turma sem vagas disponíveis.");
        }
      }
      if (inscricao) await inscricao.update(d, { transaction });
      else inscricao = await Inscricao.create(d, { transaction });
      return Inscricao.findByPk(inscricao.id, { include: includesInscricao, transaction });
    });
  }

  return {
    turmas: {
      async disponiveisAluno(usuario) {
        if (usuario.perfil !== "ALUNO") throw erro("Área exclusiva do aluno.",403);
        const [turmas,contagens,aluno]=await Promise.all([
          Turma.findAll({include:includesTurma,order:[["id","ASC"]]}),
          Inscricao.count({attributes:["turma_id"],where:{situacao:"ativa"},group:["turma_id"]}),
          Aluno.findOne({where:{usuario_id:usuario.id},attributes:["id"]}),
        ]);
        const minhas=aluno ? await Inscricao.findAll({where:{aluno_id:aluno.id},attributes:["turma_id","situacao"]}) : [];
        const ocupadas=new Map(contagens.map(c=>[c.turma_id,Number(c.count)]));
        const situacoes=new Map(minhas.map(i=>[i.turma_id,i.situacao]));
        return turmas.map(t=>({...t.get({plain:true}),vagas_disponiveis:Math.max(0,t.capacidade-(ocupadas.get(t.id)||0)),minha_inscricao:situacoes.get(t.id)||null}));
      },
      listar: () => Turma.findAll({ include: includesTurma, order: [["id", "ASC"]] }),
      async obter(valor) { return buscar(Turma, valor, { include: includesTurma }); },
      async criar(body) {
        const d = dadosTurma(body, true);
        const horarios = horariosService.validar(body.horarios === undefined ? [] : body.horarios);
        return sequelize.transaction(async transaction => {
          await horariosService.bloquear(transaction);
          const relacoes = await relacoesTurma(body, null, transaction);
          await horariosService.conferir(relacoes.treinador_id, null, horarios, transaction);
          const turma = await Turma.create({ ...d, ...relacoes }, { transaction });
          await horariosService.salvar(turma.id, horarios, transaction);
          return Turma.findByPk(turma.id, { include: includesTurma, transaction });
        });
      },
      async atualizar(valor, body) {
        const d = dadosTurma(body, false);
        const novosHorarios = body.horarios === undefined ? undefined : horariosService.validar(body.horarios);
        return sequelize.transaction(async transaction => {
          await limiteModalidades.bloquear(transaction);
          await horariosService.bloquear(transaction);
          const turma = await buscar(Turma, valor, { transaction, lock: transaction.LOCK.UPDATE });
          if (d.capacidade !== undefined && d.capacidade < await ocupacao(turma.id, transaction)) {
            throw erro("A capacidade não pode ser menor que a quantidade de inscrições ativas.");
          }
          Object.assign(d, await relacoesTurma(body, turma, transaction));
          if (d.modalidade_id !== undefined && d.modalidade_id !== turma.modalidade_id && await ocupacao(turma.id,transaction)) throw erro("Uma turma com inscrições ativas não pode trocar de modalidade. Transfira ou cancele as inscrições antes.");
          const horarios = novosHorarios === undefined ? (await HorarioTurma.findAll({where:{turma_id:turma.id},transaction})).map(h=>({dia_semana:h.dia_semana,hora_inicio:h.hora_inicio.slice(0,5),hora_fim:h.hora_fim.slice(0,5)})) : novosHorarios;
          await horariosService.conferir(d.treinador_id || turma.treinador_id, turma.id, horarios, transaction);
          await turma.update(d, { transaction });
          if (novosHorarios !== undefined) await horariosService.salvar(turma.id, novosHorarios, transaction);
          return Turma.findByPk(turma.id, { include: includesTurma, transaction });
        });
      },
      async excluir(valor) { await (await buscar(Turma, valor)).destroy(); },
    },
    inscricoes: {
      inscrever(body,usuario) {
        if (usuario.perfil !== "ALUNO") throw erro("Área exclusiva do aluno.",403);
        if (Object.keys(body).some(campo=>campo !== "turma_id")) throw erro("Informe apenas a turma desejada.");
        return salvarInscricao(null,body,usuario);
      },
      async listar(usuario) {
        if (usuario.perfil === "ADMIN") return Inscricao.findAll({ include: includesInscricao, order: [["id", "ASC"]] });
        const aluno = await Aluno.findOne({ where: { usuario_id: usuario.id } });
        return aluno ? Inscricao.findAll({ where: { aluno_id: aluno.id }, include: includesInscricao, order: [["id", "ASC"]] }) : [];
      },
      async obter(valor, usuario) {
        const inscricao = await buscar(Inscricao, valor, { include: includesInscricao });
        if (usuario.perfil !== "ADMIN") {
          const aluno = await Aluno.findOne({ where: { usuario_id: usuario.id } });
          if (!aluno || inscricao.aluno_id !== aluno.id) throw erro("Inscrição não encontrada.", 404);
        }
        return inscricao;
      },
      criar: body => salvarInscricao(null, body),
      atualizar: (valor, body) => salvarInscricao(id(valor), body),
      async excluir(valor) { await (await buscar(Inscricao, valor)).destroy(); },
    },
  };
};
