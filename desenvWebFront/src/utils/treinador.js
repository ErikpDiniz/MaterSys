export function resumirTreinador(turmas) {
  const alunos = new Map();
  let inscricoesAtivas = 0;
  for (const turma of turmas) {
    for (const inscricao of turma.inscricoes || []) {
      if (inscricao.situacao !== "ativa") continue;
      inscricoesAtivas++;
      const aluno = alunos.get(inscricao.aluno_id) || { id: inscricao.aluno_id, nome: inscricao.aluno?.usuario?.nome || "Aluno", matricula: inscricao.aluno?.matricula || "—", turmas: [] };
      if (!aluno.turmas.some(t => t.id === turma.id)) aluno.turmas.push(turma);
      alunos.set(aluno.id, aluno);
    }
  }
  return { totalTurmas: turmas.length, inscricoesAtivas, alunos: [...alunos.values()].sort((a,b) => a.nome.localeCompare(b.nome,"pt-BR")) };
}
export function buscarAlunosTreinador(alunos, busca) {
  const normalizar = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const termos = normalizar(busca).trim().split(/\s+/).filter(Boolean);
  return alunos.filter(a => termos.every(t => normalizar(a.nome + " " + a.matricula + " " + a.turmas.map(t => t.modalidade?.nome || "").join(" ")).includes(t)));
}
