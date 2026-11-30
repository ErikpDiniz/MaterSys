module.exports = ({ Usuario, Aluno, Treinador, Plano, Contrato, Modalidade, Turma, HorarioTurma }) => {
  const includesTurma = [
    { model: HorarioTurma, as: "horarios", separate:true, order:[["dia_semana","ASC"],["hora_inicio","ASC"]] },
    { model: Modalidade, as: "modalidade" },
    { model: Treinador, as: "treinador", include: [{ model: Usuario, as: "usuario", attributes: ["id", "nome", "email"] }] },
  ];

  const includesInscricao = [
    { model: Aluno, as: "aluno", include: [{ model: Usuario, as: "usuario", attributes: ["id", "nome", "email"] }] },
    { model: Turma, as: "turma", include: [{ model: Modalidade, as: "modalidade" }, { model: HorarioTurma, as: "horarios", separate:true, order:[["dia_semana","ASC"],["hora_inicio","ASC"]] }] },
  ];

  const includesContrato = [
    { model: Usuario, as: "aluno", attributes: ["id", "nome", "email"] },
    { model: Plano, as: "plano" },
  ];

  const includesAluno = [{ model: Usuario, as: "usuario", attributes: ["id", "nome", "email", "perfil", "ativo"] }];
  const includesTreinador = [{ model: Usuario, as: "usuario", attributes: ["id", "nome", "email", "perfil", "ativo"] }];

  return { includesTurma, includesInscricao, includesContrato, includesAluno, includesTreinador };
};
