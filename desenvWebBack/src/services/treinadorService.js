module.exports = ({ Treinador, Turma, Inscricao, Aluno, Usuario, Modalidade, HorarioTurma }) => ({
  async turmas(usuario) {
    const treinador = await Treinador.findOne({ where: { usuario_id: usuario.id }, attributes: ["id"] });
    if (!treinador) return [];
    const turmas = await Turma.findAll({
      where: { treinador_id: treinador.id },
      attributes: ["id", "nivel", "capacidade", "local", "horario_semanal"],
      include: [{ model: Modalidade, as: "modalidade", attributes: ["id", "nome"] }, { model:HorarioTurma, as:"horarios", attributes:["id","dia_semana","hora_inicio","hora_fim"], separate:true, order:[["dia_semana","ASC"],["hora_inicio","ASC"]] }],
      order: [["id", "ASC"]],
    });
    if (!turmas.length) return [];
    const inscricoes = await Inscricao.findAll({
      // A seleção parte das turmas do usuário autenticado, nunca de um ID enviado pelo cliente.
      where: { turma_id: turmas.map(t => t.id) },
      attributes: ["id", "turma_id", "aluno_id", "data_inscricao", "situacao"],
      include: [{ model: Aluno, as: "aluno", attributes: ["id", "matricula"],
        include: [{ model: Usuario, as: "usuario", attributes: ["nome"] }] }],
      order: [["id", "ASC"]],
    });
    return turmas.map(turma => ({ ...turma.get({ plain: true }), inscricoes: inscricoes.filter(i => i.turma_id === turma.id).map(i => i.get({ plain: true })) }));
  },
});
