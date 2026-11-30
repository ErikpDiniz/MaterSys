module.exports = context => {
  const { Usuario, Plano, Contrato, erro, texto, dinheiro, data, booleano, id, buscar, includesContrato } = context;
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
    if (body.data_assinatura !== undefined) d.data_assinatura = body.data_assinatura === null ? null : data(body.data_assinatura, "Data da assinatura", true);
    if (body.observacoes !== undefined) d.observacoes = texto(body.observacoes, "Observações", 5000, true);
    return d;
  }
  return {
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
  };
};
