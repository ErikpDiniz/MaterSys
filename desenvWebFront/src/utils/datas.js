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
