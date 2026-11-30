const test = require("node:test");
const assert = require("node:assert/strict");
const { validarHorarios } = require("../src/services/horariosService");
const h=(dia_semana,hora_inicio,hora_fim)=>({dia_semana,hora_inicio,hora_fim});
test("Horários da API rejeitam campos inválidos e sobreposições sem rejeitar aulas consecutivas",()=>{
  for(const valor of [null,{},[null],[h("0","19:00","20:00")],[h(7,"19:00","20:00")],[h(0,"24:00","25:00")],[h(0,"19:00","19:00")],[h(0,"20:00","19:00")],[h(0,"19:00:00","20:00:00")],[h(0,"19:00","20:00"),h(0,"19:30","21:00")]]) assert.throws(()=>validarHorarios(valor));
  assert.deepEqual(validarHorarios([h(0,"20:00","21:00"),h(0,"19:00","20:00")]),[h(0,"19:00","20:00"),h(0,"20:00","21:00")]);
});
