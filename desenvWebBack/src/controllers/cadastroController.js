module.exports = servico => ({
  async listar(req, res) { res.json(await servico.listar(req.usuario)); },
  async obter(req, res) { res.json(await servico.obter(req.params.id, req.usuario)); },
  async criar(req, res) { res.status(201).json(await servico.criar(req.body || {}, req.usuario)); },
  async atualizar(req, res) { res.json(await servico.atualizar(req.params.id, req.body || {}, req.usuario)); },
  async excluir(req, res) {
    await servico.excluir(req.params.id, req.usuario);
    res.status(204).end();
  },
});
