import { requisicao } from "./api";

export const listarAlunos = () => requisicao("/alunos");
export const obterAluno = (id) => requisicao(`/alunos/${id}`);
export const criarAluno = (body) => requisicao("/alunos", { method: "POST", body });
export const atualizarAluno = (id, body) => requisicao(`/alunos/${id}`, { method: "PUT", body });
export const excluirAluno = (id) => requisicao(`/alunos/${id}`, { method: "DELETE" });

export const listarTreinadores = () => requisicao("/treinadores");
export const obterTreinador = (id) => requisicao(`/treinadores/${id}`);
export const criarTreinador = (body) => requisicao("/treinadores", { method: "POST", body });
export const atualizarTreinador = (id, body) => requisicao(`/treinadores/${id}`, { method: "PUT", body });
export const excluirTreinador = (id) => requisicao(`/treinadores/${id}`, { method: "DELETE" });

export const listarModalidades = () => requisicao("/modalidades");
export const obterModalidade = (id) => requisicao(`/modalidades/${id}`);
export const criarModalidade = (body) => requisicao("/modalidades", { method: "POST", body });
export const atualizarModalidade = (id, body) => requisicao(`/modalidades/${id}`, { method: "PUT", body });
export const excluirModalidade = (id) => requisicao(`/modalidades/${id}`, { method: "DELETE" });

export const listarTurmas = () => requisicao("/turmas");
export const obterTurma = (id) => requisicao(`/turmas/${id}`);
export const criarTurma = (body) => requisicao("/turmas", { method: "POST", body });
export const atualizarTurma = (id, body) => requisicao(`/turmas/${id}`, { method: "PUT", body });
export const excluirTurma = (id) => requisicao(`/turmas/${id}`, { method: "DELETE" });

export const listarInscricoes = () => requisicao("/inscricoes");
export const obterInscricao = (id) => requisicao(`/inscricoes/${id}`);
export const criarInscricao = (body) => requisicao("/inscricoes", { method: "POST", body });
export const atualizarInscricao = (id, body) => requisicao(`/inscricoes/${id}`, { method: "PUT", body });
export const excluirInscricao = (id) => requisicao(`/inscricoes/${id}`, { method: "DELETE" });
