const { Op } = require("sequelize");
const { erro } = require("../utils/validacoes");
module.exports = ({ sequelize, Contrato, Plano, Aluno, Inscricao, Turma }) => ({
  // Mesma transação para inscrição e mudanças no direito contratado.
  bloquear: transaction => sequelize.query("SELECT pg_advisory_xact_lock(20261130, 3)", {transaction}),
  async validar(usuarioId, transaction, { modalidadeId, ignorarInscricao } = {}) {
    const aluno=await Aluno.findOne({where:{usuario_id:usuarioId},attributes:["id"],transaction});
    const inscricoes=aluno ? await Inscricao.findAll({where:{aluno_id:aluno.id,situacao:"ativa",...(ignorarInscricao ? {id:{[Op.ne]:ignorarInscricao}} : {})},attributes:["id"],include:[{model:Turma,as:"turma",attributes:["modalidade_id"],required:true}],transaction}) : [];
    const modalidades=new Set(inscricoes.map(i=>i.turma.modalidade_id));
    if (modalidadeId !== undefined) modalidades.add(modalidadeId);
    if (!modalidades.size) return;
    const contratos=await Contrato.findAll({where:{usuario_id:usuarioId,status:"ATIVO"},include:[{model:Plano,as:"plano",attributes:["limite_modalidades"]}],transaction});
    if (!contratos.length) throw erro("O aluno precisa de um contrato ativo para manter inscrições ativas. Cadastre um contrato ou ajuste as inscrições.");
    if (contratos.some(c=>c.plano.limite_modalidades === null)) return;
    const limite=Math.max(...contratos.map(c=>c.plano.limite_modalidades));
    if (modalidades.size > limite) throw erro(`O limite do seu plano é ${limite} ${limite === 1 ? "modalidade" : "modalidades"}.`);
  },
});
