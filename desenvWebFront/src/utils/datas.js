export function exibirData(valor) {
  if (!valor) return "";
  const iso = valor.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : valor;
}
export function converterData(valor) {
  if (!valor) return "";
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor) || /^(\d{2})(\d{2})(\d{4})$/.exec(valor);
  if (!partes) throw new Error("Informe a data completa no formato DD/MM/AAAA.");
  const [, dia, mes, ano] = partes;
  const iso = ano + "-" + mes + "-" + dia;
  const teste = new Date(iso + "T00:00:00.000Z");
  if (Number(ano) < 1 || Number.isNaN(teste.getTime()) || teste.toISOString().slice(0, 10) !== iso) {
    throw new Error("Informe uma data válida no formato DD/MM/AAAA.");
  }
  return iso;
}

export function hoje() {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const obter = tipo => partes.find(p => p.type === tipo).value;
  return obter("year") + "-" + obter("month") + "-" + obter("day");
}
export function validarDatas(body) {
  const nomes = { nascimento: "A data de nascimento", data_ingresso: "A data de ingresso", data_inscricao: "A data da inscrição", data_assinatura: "A data da assinatura" };
  for (const [campo, nome] of Object.entries(nomes)) {
    if (body[campo] && body[campo] > hoje()) throw new Error(nome + " não pode ser posterior à data atual.");
  }
  if (body.nascimento && body.data_ingresso && body.nascimento > body.data_ingresso) throw new Error("A data de nascimento não pode ser posterior à data de ingresso.");
  if (body.data_inicio && body.data_fim && body.data_fim < body.data_inicio) throw new Error("A data de término deve ser igual ou posterior à de início.");
}
