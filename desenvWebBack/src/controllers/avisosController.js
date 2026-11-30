module.exports = servico => ({
  listar:async (req,res)=>res.json(await servico.listar(req.usuario)),
  turmas:async (req,res)=>res.json(await servico.turmas(req.usuario)),
  criar:async (req,res)=>res.status(201).json(await servico.criar(req.body || {},req.usuario)),
  atualizar:async (req,res)=>res.json(await servico.atualizar(req.params.id,req.body || {},req.usuario)),
  excluir:async (req,res)=>{await servico.excluir(req.params.id,req.usuario);res.status(204).end();},
});
