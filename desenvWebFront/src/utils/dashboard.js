export function resumirDashboard(dados, falhas = {}) {
  const ok = (...nomes) => nomes.every(nome => !falhas[nome]);
  const alunos = (dados.alunos || []).filter(a => a.situacao === "ativo" && a.usuario?.ativo === true);
  const contratos = (dados.contratos || []).filter(c => c.status === "ATIVO");
  const inscricoes = (dados.inscricoes || []).filter(i => i.situacao === "ativa");
  const turmas = dados.turmas || [];
  const ocupacao = ok("turmas", "inscricoes") ? turmas.map(t => {
    const ocupadas = inscricoes.filter(i => i.turma_id === t.id).length;
    return { ...t, ocupadas, vagas: Math.max(0, t.capacidade - ocupadas), percentual: t.capacidade ? Math.round(ocupadas * 100 / t.capacidade) : 0 };
  }).sort((a, b) => b.percentual - a.percentual || a.id - b.id) : null;
  const distribuicao = ok("modalidades", "turmas", "inscricoes") ? (dados.modalidades || []).map(m => {
    const ids = new Set(turmas.filter(t => t.modalidade_id === m.id).map(t => t.id));
    const alunosIds = new Set(inscricoes.filter(i => ids.has(i.turma_id)).map(i => i.aluno_id));
    return { ...m, alunos: alunosIds.size };
  }).sort((a, b) => b.alunos - a.alunos || a.nome.localeCompare(b.nome)) : null;
  const matriculados = new Set(inscricoes.map(i => i.aluno_id));
  return {
    alunosAtivos: ok("alunos") ? alunos.length : null,
    totalAlunos: ok("alunos") ? (dados.alunos || []).length : null,
    contratosAtivos: ok("contratos") ? contratos.length : null,
    mensalidades: ok("contratos") ? contratos.reduce((total, c) => total + Math.round(Number(c.valor_mensal) * 100), 0) / 100 : null,
    totalTurmas: ok("turmas") ? turmas.length : null,
    inscricoesAtivas: ok("inscricoes") ? inscricoes.length : null,
    ocupacao, distribuicao,
    vagas: ocupacao ? ocupacao.reduce((total, t) => total + t.vagas, 0) : null,
    turmasLotadas: ocupacao ? ocupacao.filter(t => t.ocupadas >= t.capacidade).length : null,
    alunosSemTurma: ok("alunos", "inscricoes") ? alunos.filter(a => !matriculados.has(a.id)).length : null,
    contratosRecentes: ok("contratos") ? [...(dados.contratos || [])].sort((a, b) => b.id - a.id).slice(0, 5) : null,
  };
}
export const formatarMoeda = valor => Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
