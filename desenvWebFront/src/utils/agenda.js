import { diasSemana, horariosDaTurma } from "./horarios.js";
export { diasSemana } from "./horarios.js";
export function montarAgenda(turmas) {
  const dias = diasSemana.map((nome,id)=>({id,nome,aulas:[]}));
  const confirmar = [];
  for (const turma of turmas) {
    const horarios = horariosDaTurma(turma);
    if (!horarios.length) { confirmar.push(turma); continue; }
    for (const h of horarios) dias[h.dia_semana].aulas.push({turma, chave:turma.id + "-" + h.hora_inicio, inicio:h.hora_inicio, horario:h.hora_inicio + " – " + h.hora_fim});
  }
  dias.forEach(d=>d.aulas.sort((a,b)=>a.inicio.localeCompare(b.inicio) || a.turma.id-b.turma.id));
  return {dias,confirmar};
}
export function turmasDoAluno(inscricoes, turmas) {
  const ids = new Set(inscricoes.filter(i=>i.situacao === "ativa").map(i=>i.turma_id));
  return turmas.filter(t=>ids.has(t.id));
}
export function diaAtual() {
  const dia = new Intl.DateTimeFormat("en-US", {timeZone:"America/Sao_Paulo",weekday:"short"}).format(new Date());
  return ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].indexOf(dia);
}
