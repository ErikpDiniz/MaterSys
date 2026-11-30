const { Op } = require("sequelize");
const { erro } = require("../utils/validacoes");

function validarHorarios(valor) {
  if (!Array.isArray(valor) || valor.length > 100) throw erro("Informe uma lista de até 100 horários.");
  const horarios = valor.map(h => {
    if (!h || !Number.isInteger(h.dia_semana) || h.dia_semana < 0 || h.dia_semana > 6) throw erro("Dia da semana inválido.");
    for (const campo of ["hora_inicio", "hora_fim"]) {
      if (typeof h[campo] !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(h[campo])) throw erro("Informe início e término no formato HH:MM.");
    }
    if (h.hora_fim <= h.hora_inicio) throw erro("O término da aula deve ser posterior ao início, no mesmo dia.");
    return {dia_semana:h.dia_semana, hora_inicio:h.hora_inicio, hora_fim:h.hora_fim};
  }).sort((a,b)=>a.dia_semana-b.dia_semana || a.hora_inicio.localeCompare(b.hora_inicio));
  for (let i=1; i<horarios.length; i++) {
    if (horarios[i].dia_semana === horarios[i-1].dia_semana && horarios[i].hora_inicio < horarios[i-1].hora_fim) throw erro("Há horários sobrepostos na mesma turma.");
  }
  return horarios;
}

module.exports = ({ sequelize, HorarioTurma, Turma }) => ({
  validar: validarHorarios,
  // Serializa alterações da grade e de treinador antes dos bloqueios de turma.
  // Assim, duas requisições não conseguem reservar o mesmo treinador no mesmo horário.
  bloquear: transaction => sequelize.query("SELECT pg_advisory_xact_lock(20261129, 2)", { transaction }),
  async conferir(treinadorId, turmaId, horarios, transaction) {
    const existentes = await HorarioTurma.findAll({
      include:[{model:Turma,as:"turma",attributes:["id"],where:{treinador_id:treinadorId,...(turmaId ? {id:{[Op.ne]:turmaId}} : {})},required:true}], transaction,
    });
    for (const h of horarios) {
      if (existentes.some(e=>e.dia_semana === h.dia_semana && h.hora_inicio < e.hora_fim.slice(0,5) && h.hora_fim > e.hora_inicio.slice(0,5))) throw erro("O treinador já leciona em outra turma neste dia e horário.");
    }
  },
  async salvar(turmaId, horarios, transaction) {
    await HorarioTurma.destroy({where:{turma_id:turmaId},transaction});
    if (horarios.length) await HorarioTurma.bulkCreate(horarios.map(h=>({...h,turma_id:turmaId})), { transaction });
  },
});
module.exports.validarHorarios = validarHorarios;
