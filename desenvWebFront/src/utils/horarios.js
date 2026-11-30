export const diasSemana = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado", "Domingo"];
export function validarHorarios(horarios) {
  if (!Array.isArray(horarios) || horarios.length > 100) throw new Error("Informe uma lista de até 100 horários.");
  const resultado = horarios.map(h => {
    const dia = h?.dia_semana === "" || h?.dia_semana === null ? NaN : Number(h?.dia_semana);
    if (!Number.isInteger(dia) || dia < 0 || dia > 6) throw new Error("Selecione o dia da semana de cada horário.");
    if (![h.hora_inicio,h.hora_fim].every(v=>typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v))) throw new Error("Preencha início e término de cada aula no formato HH:MM.");
    if (h.hora_fim <= h.hora_inicio) throw new Error("O término da aula deve ser posterior ao início, no mesmo dia.");
    return {dia_semana:dia,hora_inicio:h.hora_inicio,hora_fim:h.hora_fim};
  }).sort((a,b)=>a.dia_semana-b.dia_semana || a.hora_inicio.localeCompare(b.hora_inicio));
  for (let i=1; i<resultado.length; i++) {
    if (resultado[i].dia_semana===resultado[i-1].dia_semana && resultado[i].hora_inicio < resultado[i-1].hora_fim) throw new Error("Há horários sobrepostos na mesma turma.");
  }
  return resultado;
}
export function horariosDaTurma(turma) {
  try { return validarHorarios((turma.horarios || []).map(h=>({...h,hora_inicio:h.hora_inicio?.slice(0,5),hora_fim:h.hora_fim?.slice(0,5)}))); }
  catch { return []; }
}
export function formatarHorarios(turma) {
  const horarios = horariosDaTurma(turma);
  return horarios.length ? horarios.map(h=>`${diasSemana[h.dia_semana]} ${h.hora_inicio}–${h.hora_fim}`).join(" · ") : "Horários pendentes";
}
