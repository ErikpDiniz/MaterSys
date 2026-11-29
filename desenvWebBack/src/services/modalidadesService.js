module.exports = context => {
  const { Modalidade, texto, buscar } = context;
  function dadosModalidade(body, novo) {
    const d = {};
    if (novo || body.nome !== undefined) d.nome = texto(body.nome, "Nome", 100);
    if (body.descricao !== undefined) d.descricao = body.descricao ? texto(body.descricao, "Descrição", 5000, true) : "";
    return d;
  }
  return {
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
  };
};
