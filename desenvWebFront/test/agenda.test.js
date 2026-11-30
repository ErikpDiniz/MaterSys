import test from "node:test";
import assert from "node:assert/strict";
import { montarAgenda, turmasDoAluno } from "../src/utils/agenda.js";
import { validarHorarios, formatarHorarios } from "../src/utils/horarios.js";
import { abrirCadastro, prepararCadastro } from "../src/utils/cadastros.js";
const horario = (dia_semana,hora_inicio,hora_fim) => ({dia_semana,hora_inicio,hora_fim});
test("Horários validam dias, limites, campos vazios, duração e sobreposições", () => {
  for (const h of [horario("","19:00","20:00"),horario(7,"19:00","20:00"),horario(0,"25:00","26:00"),horario(0,"19:00","18:00"),horario(0,"19:00","19:00"),horario(0,"","20:00")]) assert.throws(()=>validarHorarios([h]));
  assert.throws(()=>validarHorarios([horario(0,"19:00","20:00"),horario(0,"19:30","21:00")]));
  assert.equal(validarHorarios([horario(0,"19:00","20:00"),horario(0,"20:00","21:00")]).length,2);
});
test("Semana ordena aulas pelo horário e mantém horários desconhecidos fora dos dias", () => {
  const turmas=[{id:1,horarios:[horario(0,"20:00","21:00"),horario(2,"19:00","20:00")]},{id:2,horarios:[horario(0,"18:00","19:00")]},{id:3,horario_semanal:"Seg 18h"}];
  const agenda=montarAgenda(turmas);
  assert.equal(agenda.dias.length,7);
  assert.deepEqual(agenda.dias[0].aulas.map(a=>a.turma.id),[2,1]);
  assert.deepEqual(agenda.dias[2].aulas.map(a=>a.turma.id),[1]);
  assert.deepEqual(agenda.confirmar.map(t=>t.id),[3]);
  assert.equal(agenda.dias[2].aulas[0].horario,"19:00 – 20:00");
});
test("Uma turma pode ter duas aulas no mesmo dia e horários diferentes na semana", () => {
  const t={id:1,horarios:[horario(0,"08:00:00","09:00:00"),horario(0,"18:00:00","19:00:00"),horario(2,"20:00:00","21:30:00")]};
  const agenda=montarAgenda([t]);
  assert.equal(new Set(agenda.dias[0].aulas.map(a=>a.chave)).size,2);
  assert.match(formatarHorarios(t),/Quarta-feira 20:00–21:30/);
});
test("Formulário envia apenas campos do horário e preserva o texto antigo somente na consulta", () => {
  const form=abrirCadastro("turmas",{id:1,horario_semanal:"Antigo",horarios:[{id:5,turma_id:1,...horario(0,"19:00:00","20:00:00")}]});
  const body=prepararCadastro("turmas",form,1);
  assert.deepEqual(body.horarios,[horario(0,"19:00","20:00")]);
  assert.equal(Object.hasOwn(body,"horario_semanal"),false);
  assert.equal(form.horario_semanal,"Antigo");
});
test("Agenda do aluno contém apenas suas inscrições ativas sem repetir turma", () => {
  const inscricoes=[{turma_id:1,situacao:"ativa"},{turma_id:1,situacao:"ativa"},{turma_id:2,situacao:"cancelada"},{turma_id:3,situacao:"inativa"}];
  assert.deepEqual(turmasDoAluno(inscricoes,[{id:1},{id:2},{id:3},{id:4}]),[{id:1}]);
  assert.deepEqual(turmasDoAluno([], [{id:1}]),[]);
});
