const bcrypt = require("bcryptjs");

function erro(mensagem, status = 400) { return Object.assign(new Error(mensagem), { status }); }

function id(valor) {
  if (!/^[1-9]\d*$/.test(String(valor)) || (!Number.isSafeInteger(Number(valor)) || Number(valor) > 2147483647)) throw erro("Identificador inválido.");
  return Number(valor);
}

function texto(valor, campo, max, vazio = false) {
  if (typeof valor !== "string" || (!vazio && !valor.trim()) || valor.trim().length > max) throw erro(campo + " inválido.");
  return valor.trim();
}

function dinheiro(valor) {
  if (!/^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(String(valor))) throw erro("Informe um valor positivo com até duas casas decimais.");
  return Number(valor).toFixed(2);
}

function data(valor, campo) {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)
    || Number.isNaN(Date.parse(valor)) || new Date(valor).toISOString().slice(0, 10) !== valor) throw erro(campo + " inválida.");
  return valor;
}

function booleano(valor) { if (typeof valor !== "boolean") throw erro("Ativo deve ser verdadeiro ou falso."); return valor; }

module.exports = function criarCadastroService({ Usuario, Aluno, Treinador, Plano, Contrato, Modalidade, Turma, Inscricao, sequelize }) {
  async function buscar(model, valor) {
    const registro = await model.findByPk(id(valor));
    if (!registro) throw erro("Registro não encontrado.", 404);
    return registro;
  }

  async function dadosUsuario(body, novo) {
    const d = {};
    if (novo || body.nome !== undefined) d.nome = texto(body.nome, "Nome", 255);
    if (novo || body.email !== undefined) d.email = texto(body.email, "Email", 255).toLowerCase();
    if (novo || body.senha !== undefined) {
      if (typeof body.senha !== "string" || body.senha.length < 6 || Buffer.byteLength(body.senha, "utf8") > 72) throw erro("A senha deve ter no mínimo 6 caracteres e no máximo 72 bytes.");
      d.senha = await bcrypt.hash(body.senha, 10);
    }
    if (body.perfil !== undefined) {
      if (!["ADMIN", "TREINADOR", "ALUNO"].includes(body.perfil)) throw erro("Perfil inválido.");
      d.perfil = body.perfil;
    }
    if (body.ativo !== undefined) d.ativo = booleano(body.ativo);
    return d;
  }

  // Validações específicas para Aluno
  function dadosAluno(body, novo) {
    const d = {};
    if (novo || body.matricula !== undefined) d.matricula = texto(body.matricula, "Matrícula", 50);
    if (novo || body.nascimento !== undefined) d.nascimento = data(body.nascimento, "Data de nascimento");
    if (body.telefone !== undefined) d.telefone = body.telefone ? texto(body.telefone, "Telefone", 20, true) : null;
    if (novo || body.data_ingresso !== undefined) d.data_ingresso = data(body.data_ingresso, "Data de ingresso");
    if (body.situacao !== undefined) d.situacao = texto(body.situacao, "Situação", 50);
    return d;
  }

  // Validações específicas para Treinador
  function dadosTreinador(body, novo) {
    const d = {};
    if (novo || body.especializacao !== undefined) d.especializacao = texto(body.especializacao, "Especialização", 100);
    if (body.apresentacao !== undefined) d.apresentacao = body.apresentacao ? texto(body.apresentacao, "Apresentação", 5000, true) : null;
    if (novo || body.data_ingresso !== undefined) d.data_ingresso = data(body.data_ingresso, "Data de ingresso");
    return d;
  }

  function dadosPlano(body, novo) {
    const d = {};
    if (novo || body.nome !== undefined) d.nome = texto(body.nome, "Nome", 100);
    if (novo || body.valor_mensal !== undefined) d.valor_mensal = dinheiro(body.valor_mensal);
    if (body.descricao !== undefined) d.descricao = texto(body.descricao, "Descrição", 5000, true);
    if (body.limite_modalidades !== undefined) d.limite_modalidades = body.limite_modalidades === null ? null : id(body.limite_modalidades);
    if (body.ativo !== undefined) d.ativo = booleano(body.ativo);
    return d;
  }

  async function dadosContrato(body, atual) {
    const novo = !atual;
    const d = {};
    if (novo || body.usuario_id !== undefined) {
      const aluno = await buscar(Usuario, body.usuario_id);
      if ((aluno.perfil !== "ALUNO" || !aluno.ativo) && (novo || aluno.id !== atual.usuario_id)) throw erro("Selecione a conta de um aluno ativo.");
      d.usuario_id = aluno.id;
    }
    let plano;
    if (novo || body.plano_id !== undefined) {
      plano = await buscar(Plano, body.plano_id);
      if (!plano.ativo && (novo || plano.id !== atual.plano_id)) throw erro("Selecione um plano ativo.");
      d.plano_id = plano.id;
    }
    if (novo || body.data_inicio !== undefined) d.data_inicio = data(body.data_inicio, "Data inicial");
    if (novo || body.data_fim !== undefined) d.data_fim = data(body.data_fim, "Data final");
    if ((d.data_fim || atual?.data_fim) < (d.data_inicio || atual?.data_inicio)) throw erro("A data final deve ser igual ou posterior à inicial.");
    if (body.valor_mensal !== undefined) d.valor_mensal = dinheiro(body.valor_mensal);
    else if (novo) d.valor_mensal = plano.valor_mensal;
    if (body.status !== undefined) {
      if (!["ATIVO", "CANCELADO", "ENCERRADO"].includes(body.status)) throw erro("Status inválido.");
      d.status = body.status;
    }
    if (body.data_assinatura !== undefined) d.data_assinatura = body.data_assinatura === null ? null : data(body.data_assinatura, "Data da assinatura");
    if (body.observacoes !== undefined) d.observacoes = texto(body.observacoes, "Observações", 5000, true);
    return d;
  }

  function dadosModalidade(body, novo) {
    const d = {};
    if (novo || body.nome !== undefined) d.nome = texto(body.nome, "Nome", 100);
    if (body.descricao !== undefined) d.descricao = body.descricao ? texto(body.descricao, "Descrição", 5000, true) : "";
    return d;
  }

  function dadosTurma(body, novo) {
    const d = {};
    if (novo || body.nivel !== undefined) d.nivel = texto(body.nivel, "Nível", 50);
    if (novo || body.capacidade !== undefined) {
      if (!/^[1-9]\d*$/.test(String(body.capacidade)) || Number(body.capacidade) < 1) throw erro("Capacidade deve ser um número inteiro positivo.");
      d.capacidade = Number(body.capacidade);
    }
    if (novo || body.local !== undefined) d.local = texto(body.local, "Local", 255);
    if (novo || body.horario_semanal !== undefined) d.horario_semanal = body.horario_semanal ? texto(body.horario_semanal, "Horário semanal", 5000, true) : "";
    return d;
  }

  async function dadosTurmaRelacoes(body, novo, d) {
    if (novo || body.modalidade_id !== undefined) {
      const modalidade = await buscar(Modalidade, body.modalidade_id);
      d.modalidade_id = modalidade.id;
    }
    if (novo || body.treinador_id !== undefined) {
      const treinador = await buscar(Treinador, body.treinador_id);
      d.treinador_id = treinador.id;
    }
    return d;
  }

  async function dadosInscricao(body, novo) {
    const d = {};
    if (novo || body.aluno_id !== undefined) {
      const aluno = await buscar(Aluno, body.aluno_id);
      d.aluno_id = aluno.id;
    }
    if (novo || body.turma_id !== undefined) {
      const turma = await buscar(Turma, body.turma_id);
      d.turma_id = turma.id;
    }
    if (novo || body.data_inscricao !== undefined) d.data_inscricao = data(body.data_inscricao, "Data da inscrição");
    if (body.situacao !== undefined) d.situacao = texto(body.situacao, "Situação", 50);
    return d;
  }

  const includesTurma = [
    { model: Modalidade, as: "modalidade" },
    { model: Treinador, as: "treinador", include: [{ model: Usuario, as: "usuario", attributes: ["id", "nome", "email"] }] },
  ];

  const includesInscricao = [
    { model: Aluno, as: "aluno", include: [{ model: Usuario, as: "usuario", attributes: ["id", "nome", "email"] }] },
    { model: Turma, as: "turma", include: [{ model: Modalidade, as: "modalidade" }] },
  ];

  const includesContrato = [
    { model: Usuario, as: "aluno", attributes: ["id", "nome", "email"] },
    { model: Plano, as: "plano" },
  ];

  const includesAluno = [{ model: Usuario, as: "usuario", attributes: ["id", "nome", "email", "perfil", "ativo"] }];
  const includesTreinador = [{ model: Usuario, as: "usuario", attributes: ["id", "nome", "email", "perfil", "ativo"] }];

  return {
    id, buscar,
    usuarios: {
      listar: () => Usuario.findAll({ order: [["id", "ASC"]] }),
      obter: (valor) => buscar(Usuario, valor),
      async criar(body) {
        const usuario = await Usuario.create(await dadosUsuario(body, true));
        return Usuario.findByPk(usuario.id);
      },
      async atualizar(valor, body, autor) {
        const usuario = await buscar(Usuario, valor);
        if (usuario.id === autor.id && ((body.perfil !== undefined && body.perfil !== "ADMIN") || body.ativo === false)) throw erro("Você não pode remover seu próprio acesso de administrador.");
        await usuario.update(await dadosUsuario(body, false));
        return Usuario.findByPk(usuario.id);
      },
      async excluir(valor, autor) {
        const usuario = await buscar(Usuario, valor);
        if (usuario.id === autor.id) throw erro("Você não pode excluir sua própria conta.");
        await usuario.destroy();
      },
    },
    alunos: {
      listar: () => Aluno.findAll({ include: includesAluno, order: [["id", "ASC"]] }),
      obter: (valor) => Aluno.findByPk(id(valor), { include: includesAluno }).then(res => { if (!res) throw erro("Aluno não encontrado.", 404); return res; }),
      async criar(body) {
        const usuario = await buscar(Usuario, body.usuario_id);
        if (usuario.perfil !== "ALUNO") throw erro("Selecione uma conta com perfil ALUNO.");
        const d = dadosAluno(body, true);
        d.usuario_id = usuario.id;
        const aluno = await Aluno.create(d);
        return Aluno.findByPk(aluno.id, { include: includesAluno });
      },
      async atualizar(valor, body) {
        const aluno = await Aluno.findByPk(id(valor));
        if (!aluno) throw erro("Aluno não encontrado.", 404);
        const d = dadosAluno(body, false);
        if (body.usuario_id !== undefined) {
          const usuario = await buscar(Usuario, body.usuario_id);
          if (usuario.perfil !== "ALUNO") throw erro("Selecione uma conta com perfil ALUNO.");
          d.usuario_id = usuario.id;
        }
        await aluno.update(d);
        return Aluno.findByPk(aluno.id, { include: includesAluno });
      },
      async excluir(valor) {
        const aluno = await Aluno.findByPk(id(valor));
        if (!aluno) throw erro("Aluno não encontrado.", 404);
        await aluno.destroy();
      }
    },
    treinadores: {
      listar: () => Treinador.findAll({ include: includesTreinador, order: [["id", "ASC"]] }),
      obter: (valor) => Treinador.findByPk(id(valor), { include: includesTreinador }).then(res => { if (!res) throw erro("Treinador não encontrado.", 404); return res; }),
      async criar(body) {
        const usuario = await buscar(Usuario, body.usuario_id);
        if (usuario.perfil !== "TREINADOR") throw erro("Selecione uma conta com perfil TREINADOR.");
        const d = dadosTreinador(body, true);
        d.usuario_id = usuario.id;
        const treinador = await Treinador.create(d);
        return Treinador.findByPk(treinador.id, { include: includesTreinador });
      },
      async atualizar(valor, body) {
        const treinador = await Treinador.findByPk(id(valor));
        if (!treinador) throw erro("Treinador não encontrado.", 404);
        const d = dadosTreinador(body, false);
        if (body.usuario_id !== undefined) {
          const usuario = await buscar(Usuario, body.usuario_id);
          if (usuario.perfil !== "TREINADOR") throw erro("Selecione uma conta com perfil TREINADOR.");
          d.usuario_id = usuario.id;
        }
        await treinador.update(d);
        return Treinador.findByPk(treinador.id, { include: includesTreinador });
      },
      async excluir(valor) {
        const treinador = await Treinador.findByPk(id(valor));
        if (!treinador) throw erro("Treinador não encontrado.", 404);
        await treinador.destroy();
      }
    },
    planos: {
      listar: () => Plano.findAll({ order: [["id", "ASC"]] }),
      obter: (valor) => buscar(Plano, valor),
      criar: async (body) => Plano.create(dadosPlano(body, true)),
      async atualizar(valor, body) {
        const plano = await buscar(Plano, valor);
        return plano.update(dadosPlano(body, false));
      },
      async excluir(valor) { await (await buscar(Plano, valor)).destroy(); },
    },
    contratos: {
      listar: (usuario) => Contrato.findAll({
        where: usuario.perfil === "ADMIN" ? {} : { usuario_id: usuario.id },
        include: includesContrato, order: [["id", "ASC"]],
      }),
      async obter(valor, usuario) {
        const contrato = await Contrato.findByPk(id(valor), { include: includesContrato });
        if (!contrato || (usuario.perfil !== "ADMIN" && contrato.usuario_id !== usuario.id)) throw erro("Contrato não encontrado.", 404);
        return contrato;
      },
      criar: async (body) => Contrato.create(await dadosContrato(body)),
      async atualizar(valor, body) {
        const contrato = await buscar(Contrato, valor);
        return contrato.update(await dadosContrato(body, contrato));
      },
      async excluir(valor) { await (await buscar(Contrato, valor)).destroy(); },
    },
    modalidades: {
      listar: () => Modalidade.findAll({ order: [["id", "ASC"]] }),
      obter: (valor) => buscar(Modalidade, valor),
      criar: async (body) => Modalidade.create(dadosModalidade(body, true)),
      async atualizar(valor, body) {
        const modalidade = await buscar(Modalidade, valor);
        return modalidade.update(dadosModalidade(body, false));
      },
      async excluir(valor) { await (await buscar(Modalidade, valor)).destroy(); },
    },
    turmas: {
      listar: () => Turma.findAll({ include: includesTurma, order: [["id", "ASC"]] }),
      obter: (valor) => Turma.findByPk(id(valor), { include: includesTurma }).then(res => { if (!res) throw erro("Turma não encontrada.", 404); return res; }),
      async criar(body) {
        const d = dadosTurma(body, true);
        await dadosTurmaRelacoes(body, true, d);
        const turma = await Turma.create(d);
        return Turma.findByPk(turma.id, { include: includesTurma });
      },
      async atualizar(valor, body) {
        const turma = await Turma.findByPk(id(valor));
        if (!turma) throw erro("Turma não encontrada.", 404);
        const d = dadosTurma(body, false);
        await dadosTurmaRelacoes(body, false, d);
        await turma.update(d);
        return Turma.findByPk(turma.id, { include: includesTurma });
      },
      async excluir(valor) {
        const turma = await Turma.findByPk(id(valor));
        if (!turma) throw erro("Turma não encontrada.", 404);
        await turma.destroy();
      },
    },
    inscricoes: {
      listar: async (usuario) => {
        if (usuario.perfil === "ADMIN") {
          return Inscricao.findAll({ include: includesInscricao, order: [["id", "ASC"]] });
        }
        const aluno = await Aluno.findOne({ where: { usuario_id: usuario.id } });
        if (!aluno) return [];
        return Inscricao.findAll({ where: { aluno_id: aluno.id }, include: includesInscricao, order: [["id", "ASC"]] });
      },
      async obter(valor, usuario) {
        const inscricao = await Inscricao.findByPk(id(valor), { include: includesInscricao });
        if (!inscricao) throw erro("Inscrição não encontrada.", 404);
        if (usuario.perfil !== "ADMIN") {
          const aluno = await Aluno.findOne({ where: { usuario_id: usuario.id } });
          if (!aluno || inscricao.aluno_id !== aluno.id) throw erro("Inscrição não encontrada.", 404);
        }
        return inscricao;
      },
      async criar(body) {
        const d = await dadosInscricao(body, true);
        return sequelize.transaction(async (t) => {
          const turma = await Turma.findByPk(d.turma_id, { transaction: t, lock: t.LOCK.UPDATE });
          const vagas = await Inscricao.count({ where: { turma_id: d.turma_id }, transaction: t });
          if (vagas >= turma.capacidade) throw erro("Turma sem vagas disponíveis.");
          const inscricao = await Inscricao.create(d, { transaction: t });
          return Inscricao.findByPk(inscricao.id, { include: includesInscricao, transaction: t });
        });
      },
      async atualizar(valor, body) {
        const inscricao = await buscar(Inscricao, valor);
        const d = await dadosInscricao(body, false);
        await inscricao.update(d);
        return Inscricao.findByPk(inscricao.id, { include: includesInscricao });
      },
      async excluir(valor) { await (await buscar(Inscricao, valor)).destroy(); },
    },
  };
};
