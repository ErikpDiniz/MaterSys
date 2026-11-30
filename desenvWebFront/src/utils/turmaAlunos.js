export function alunosDaTurma(inscricoes, turmaId, situacao = "ativa", busca = "") {
  const normalizar = texto => String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const termos = normalizar(busca).trim().split(/\s+/).filter(Boolean);
  return inscricoes.filter(i => i.turma_id === turmaId && (situacao === "todas" || i.situacao === situacao))
    .filter(i => termos.every(t => normalizar(`${i.aluno?.usuario?.nome || ""} ${i.aluno?.matricula || ""}`).includes(t)))
    .sort((a, b) => (a.aluno?.usuario?.nome || "").localeCompare(b.aluno?.usuario?.nome || "", "pt-BR"));
}
