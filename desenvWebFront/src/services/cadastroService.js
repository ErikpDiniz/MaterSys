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