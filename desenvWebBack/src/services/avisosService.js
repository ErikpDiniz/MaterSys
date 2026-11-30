const { erro, id, texto, buscar } = require("../utils/validacoes");
module.exports = ({ Aviso, Turma, Treinador, Aluno, Inscricao, Usuario, Modalidade, sequelize }) => {
  const include = [
    {model:Usuario,as:"autor",attributes:["id","nome"]},
    {model:Turma,as:"turma",attributes:["id","nivel","local"],include:[{model:Modalidade,as:"modalidade",attributes:["id","nome"]}]},
  ];
  async function filtroTurmas(usuario) {
    if (usuario.perfil === "ADMIN") return {};
    if (usuario.perfil === "TREINADOR") {
      const treinador=await Treinador.findOne({where:{usuario_id:usuario.id},attributes:["id"]});
      return treinador ? {treinador_id:treinador.id} : {id:[]};
    }
    const aluno=await Aluno.findOne({where:{usuario_id:usuario.id,situacao:"ativo"},attributes:["id"]});
    if (!aluno) return {id:[]};
    const inscricoes=await Inscricao.findAll({where:{aluno_id:aluno.id,situacao:"ativa"},attributes:["turma_id"]});
    return {id:inscricoes.map(i=>i.turma_id)};
  }
  async function turmas(usuario) {
    return Turma.findAll({where:await filtroTurmas(usuario),attributes:["id","nivel","local"],include:[{model:Modalidade,as:"modalidade",attributes:["id","nome"]}],order:[["id","ASC"]]});
  }
  async function autorizar(turmaId, usuario, transaction) {
    if (!["ADMIN","TREINADOR"].includes(usuario.perfil)) throw erro("Somente administradores e treinadores podem publicar avisos.",403);
    const turma=await buscar(Turma,turmaId,{transaction,lock:transaction.LOCK.UPDATE});
    if (usuario.perfil === "TREINADOR") {
      const treinador=await Treinador.findOne({where:{usuario_id:usuario.id},attributes:["id"],transaction});
      if (!treinador || turma.treinador_id !== treinador.id) throw erro("Você não pode gerenciar avisos desta turma.",403);
    }
  }
  const dados = body => ({titulo:texto(body.titulo,"Título",150),conteudo:texto(body.conteudo,"Mensagem",5000)});
  async function editarOuExcluir(valor, body, usuario, excluir) {
    return sequelize.transaction(async transaction => {
      const anterior=await buscar(Aviso,valor,{transaction});
      await autorizar(anterior.turma_id,usuario,transaction);
      const aviso=await buscar(Aviso,valor,{transaction,lock:transaction.LOCK.UPDATE});
      if (usuario.perfil !== "ADMIN" && aviso.autor_id !== usuario.id) throw erro("Você só pode editar ou excluir os avisos que publicou.",403);
      if (body?.turma_id !== undefined && id(body.turma_id) !== aviso.turma_id) throw erro("A turma de um aviso publicado não pode ser alterada.");
      if (excluir) { await aviso.destroy({transaction}); return; }
      await aviso.update(dados(body),{transaction});
      return Aviso.findByPk(aviso.id,{include,transaction});
    });
  }
  return {
    turmas,
    async listar(usuario) {
      const permitidas=await turmas(usuario);
      return Aviso.findAll({where:{turma_id:permitidas.map(t=>t.id)},include,order:[["created_at","DESC"],["id","DESC"]]});
    },
    async criar(body,usuario) {
      const d=dados(body);
      return sequelize.transaction(async transaction => {
        await autorizar(body.turma_id,usuario,transaction);
        const aviso=await Aviso.create({...d,turma_id:id(body.turma_id),autor_id:usuario.id},{transaction});
        return Aviso.findByPk(aviso.id,{include,transaction});
      });
    },
    atualizar:(valor,body,usuario)=>editarOuExcluir(valor,body,usuario,false),
    excluir:(valor,usuario)=>editarOuExcluir(valor,null,usuario,true),
  };
};
