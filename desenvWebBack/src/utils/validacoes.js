function erro(mensagem, status = 400) { return Object.assign(new Error(mensagem), { status }); }

function id(valor) {
  if (!/^[1-9]\d*$/.test(String(valor)) || (!Number.isSafeInteger(Number(valor)) || Number(valor) > 2147483647)) throw erro("Identificador inválido.");
  return Number(valor);
}

function texto(valor, campo, max, vazio = false) {
  if (typeof valor !== "string" || (!vazio && !valor.trim()) || valor.trim().length > max) throw erro(campo + " inválido.");
  return valor.trim();
}

function dinheiro(valor) {
  if (!/^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(String(valor))) throw erro("Informe um valor positivo com até duas casas decimais.");
  return Number(valor).toFixed(2);
}

function data(valor, campo) {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)
    || Number.isNaN(Date.parse(valor)) || new Date(valor).toISOString().slice(0, 10) !== valor) throw erro(campo + " inválida.");
  return valor;
}

function booleano(valor) { if (typeof valor !== "boolean") throw erro("Ativo deve ser verdadeiro ou falso."); return valor; }


function situacao(valor, permitidas, campo = "Situação") {
  if (!permitidas.includes(valor)) throw erro(campo + " inválida.");
  return valor;
}
async function buscar(model, valor, options = {}) {
  const registro = await model.findByPk(id(valor), options);
  if (!registro) throw erro("Registro não encontrado.", 404);
  return registro;
}
function capacidade(valor) {
  if (!/^[1-9]\d*$/.test(String(valor)) || !Number.isSafeInteger(Number(valor)) || Number(valor) > 2147483647) {
    throw erro("Capacidade deve ser um inteiro entre 1 e 2147483647.");
  }
  return Number(valor);
}
module.exports = { erro, id, texto, dinheiro, data, booleano, situacao, buscar, capacidade };
