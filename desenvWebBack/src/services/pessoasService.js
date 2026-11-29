const bcrypt = require("bcryptjs");
module.exports = context => {
  const { Usuario, Aluno, Treinador, sequelize, erro, id, texto, data, booleano, situacao, buscar, includesAluno, includesTreinador } = context;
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
    if (body.situacao !== undefined) d.situacao = situacao(body.situacao, ["ativo", "inativo", "trancado"]);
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
  return {
    usuarios: {
      listar: () => Usuario.findAll({ order: [["id", "ASC"]] }),
      obter: (valor) => buscar(Usuario, valor),
      async criar(body) {
        const usuario = await Usuario.create(await dadosUsuario(body, true));
        return Usuario.findByPk(usuario.id);
      },
      async atualizar(valor, body, autor) {
        const d = await dadosUsuario(body, false);
        return sequelize.transaction(async transaction => {
          const usuario = await buscar(Usuario, valor, { transaction, lock: transaction.LOCK.UPDATE });
          if (usuario.id === autor.id && ((d.perfil !== undefined && d.perfil !== "ADMIN") || d.ativo === false)) throw erro("Você não pode remover seu próprio acesso de administrador.");
          if (d.perfil !== undefined && d.perfil !== usuario.perfil) {
            const aluno = await Aluno.count({ where: { usuario_id: usuario.id }, transaction });
            const treinador = await Treinador.count({ where: { usuario_id: usuario.id }, transaction });
            if (aluno || treinador) throw erro("Este usuário possui cadastro de aluno ou treinador. Resolva os vínculos antes de mudar seu perfil.");
          }
          await usuario.update(d, { transaction });
          return Usuario.findByPk(usuario.id, { transaction });
        });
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
        const d = dadosAluno(body, true);
        return sequelize.transaction(async transaction => {
          const usuario = await buscar(Usuario, body.usuario_id, { transaction, lock: transaction.LOCK.UPDATE });
          if (usuario.perfil !== "ALUNO" || !usuario.ativo) throw erro("Selecione uma conta ativa com perfil ALUNO.");
          const registro = await Aluno.create({ ...d, usuario_id: usuario.id }, { transaction });
          return Aluno.findByPk(registro.id, { include: includesAluno, transaction });
        });
      },
      async atualizar(valor, body) {
        const d = dadosAluno(body, false);
        return sequelize.transaction(async transaction => {
          if (body.usuario_id !== undefined) {
            const usuario = await buscar(Usuario, body.usuario_id, { transaction, lock: transaction.LOCK.UPDATE });
            if (usuario.perfil !== "ALUNO") throw erro("Selecione uma conta com perfil ALUNO.");
            d.usuario_id = usuario.id;
          }
          const registro = await buscar(Aluno, valor, { transaction, lock: transaction.LOCK.UPDATE });
          if (d.usuario_id !== undefined && d.usuario_id !== registro.usuario_id) {
            const usuario = await Usuario.findByPk(d.usuario_id, { transaction });
            if (!usuario.ativo) throw erro("Selecione uma conta ativa.");
          }
          await registro.update(d, { transaction });
          return Aluno.findByPk(registro.id, { include: includesAluno, transaction });
        });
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
        const d = dadosTreinador(body, true);
        return sequelize.transaction(async transaction => {
          const usuario = await buscar(Usuario, body.usuario_id, { transaction, lock: transaction.LOCK.UPDATE });
          if (usuario.perfil !== "TREINADOR" || !usuario.ativo) throw erro("Selecione uma conta ativa com perfil TREINADOR.");
          const registro = await Treinador.create({ ...d, usuario_id: usuario.id }, { transaction });
          return Treinador.findByPk(registro.id, { include: includesTreinador, transaction });
        });
      },
      async atualizar(valor, body) {
        const d = dadosTreinador(body, false);
        return sequelize.transaction(async transaction => {
          if (body.usuario_id !== undefined) {
            const usuario = await buscar(Usuario, body.usuario_id, { transaction, lock: transaction.LOCK.UPDATE });
            if (usuario.perfil !== "TREINADOR") throw erro("Selecione uma conta com perfil TREINADOR.");
            d.usuario_id = usuario.id;
          }
          const registro = await buscar(Treinador, valor, { transaction, lock: transaction.LOCK.UPDATE });
          if (d.usuario_id !== undefined && d.usuario_id !== registro.usuario_id) {
            const usuario = await Usuario.findByPk(d.usuario_id, { transaction });
            if (!usuario.ativo) throw erro("Selecione uma conta ativa.");
          }
          await registro.update(d, { transaction });
          return Treinador.findByPk(registro.id, { include: includesTreinador, transaction });
        });
      },
      async excluir(valor) {
        const treinador = await Treinador.findByPk(id(valor));
        if (!treinador) throw erro("Treinador não encontrado.", 404);
        await treinador.destroy();
      }
    },
  };
};
