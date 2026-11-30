module.exports = servicos => ({
  turmas:async (req,res)=>res.json(await servicos.turmas.disponiveisAluno(req.usuario)),
  inscrever:async (req,res)=>res.status(201).json(await servicos.inscricoes.inscrever(req.body || {},req.usuario)),
});
