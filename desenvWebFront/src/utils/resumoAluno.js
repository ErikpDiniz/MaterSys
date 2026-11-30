import { turmasDoAluno } from "./agenda.js";
export function resumirAluno(dados, falhas = {}) {
  const contratos = falhas.contratos ? null : (dados.contratos || []).filter(c=>c.status === "ATIVO").sort((a,b)=>b.id-a.id);
  const inscricoes = falhas.inscricoes ? null : (dados.inscricoes || []).filter(i=>i.situacao === "ativa");
  const turmas = falhas.turmas || !inscricoes ? null : turmasDoAluno(inscricoes,dados.turmas || []);
  return {
    contratos, inscricoes, turmas,
    mensalidade:contratos ? contratos.reduce((s,c)=>s+Math.round(Number(c.valor_mensal)*100),0)/100 : null,
    modalidades:turmas ? new Set(turmas.map(t=>t.modalidade_id ?? t.modalidade?.id).filter(id=>id!==undefined)).size : null,
  };
}
