export const camposData = ["nascimento", "data_ingresso", "data_inicio", "data_fim", "data_assinatura", "data_inscricao"];
export const titulos = {
  usuarios: "Usuários",
  alunos: "Alunos",
  treinadores: "Treinadores",
  planos: "Planos",
  contratos: "Contratos",
  modalidades: "Modalidades",
  turmas: "Turmas",
  inscricoes: "Inscrições",
};

export const padroes = {
  usuarios: { nome: "", email: "", senha: "", perfil: "ALUNO", ativo: true },
  alunos: { usuario_id: "", matricula: "", nascimento: "", telefone: "", data_ingresso: "", situacao: "ativo" },
  treinadores: { usuario_id: "", especializacao: "", apresentacao: "", data_ingresso: "" },
  planos: { nome: "", descricao: "", valor_mensal: "", limite_modalidades: "", ativo: true },
  contratos: { usuario_id: "", plano_id: "", data_inicio: "", data_fim: "", valor_mensal: "", status: "ATIVO", data_assinatura: "", observacoes: "" },
  modalidades: { nome: "", descricao: "" },
  turmas: { modalidade_id: "", treinador_id: "", nivel: "", capacidade: "", local: "", horario_semanal: "", horarios: [] },
  inscricoes: { aluno_id: "", turma_id: "", data_inscricao: "", situacao: "ativa" },
};

export const recursosVisiveis = admin => Object.keys(titulos).filter(nome => admin || !["usuarios", "alunos", "treinadores"].includes(nome));
