import { formatarHorarios } from "./horarios.js";
const normalizar = valor => String(valor ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function situacaoRegistro(aba, r) {
  if (["usuarios", "planos"].includes(aba)) return r.ativo ? "ativo" : "inativo";
  if (aba === "treinadores") return r.usuario?.ativo ? "ativo" : "inativo";
  if (aba === "contratos") return r.status.toLowerCase();
  return r.situacao || "";
}
export function nomeRegistro(aba, r) {
  if (["alunos", "treinadores"].includes(aba)) return r.usuario?.nome || "Usuário #" + r.usuario_id;
  if (aba === "contratos") return r.aluno?.nome || "Contrato #" + r.id;
  if (aba === "inscricoes") return r.aluno?.usuario?.nome || "Aluno #" + r.aluno_id;
  if (aba === "turmas") return (r.modalidade?.nome || "Turma") + " · " + r.nivel;
  return r.nome || "Registro #" + r.id;
}
export function filtrarRegistros(registros, aba, busca = "", situacao = "todas") {
  const termos = normalizar(busca).trim().split(/\s+/).filter(Boolean);
  return registros.filter(r => {
    if (situacao !== "todas" && situacaoRegistro(aba, r) !== situacao) return false;
    const texto = normalizar([nomeRegistro(aba, r), r.id, r.email, r.usuario?.email, r.aluno?.email, r.matricula, r.telefone, r.especializacao, r.descricao, r.local, r.nivel, r.horario_semanal, aba === "turmas" ? formatarHorarios(r) : null, r.modalidade?.nome, r.plano?.nome, r.treinador?.usuario?.nome, r.turma?.modalidade?.nome, r.turma?.nivel].filter(v => v !== undefined && v !== null).join(" "));
    return termos.every(termo => texto.includes(termo));
  });
}
export const filtrosSituacao = aba => {
  if (["usuarios", "alunos", "treinadores", "planos"].includes(aba)) return [["ativo","Ativos"],["inativo","Inativos"], ...(aba === "alunos" ? [["trancado","Trancados"]] : [])];
  if (aba === "contratos") return [["ativo","Ativos"],["cancelado","Cancelados"],["encerrado","Encerrados"]];
  if (aba === "inscricoes") return [["ativa","Ativas"],["inativa","Inativas"],["cancelada","Canceladas"]];
  return [];
};
