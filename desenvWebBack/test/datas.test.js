const test = require("node:test");
const assert = require("node:assert/strict");
const { data, hoje } = require("../src/utils/validacoes");
test("Datas reais, hoje e datas futuras respeitam o tipo de campo", () => {
  assert.equal(data(hoje(), "Ingresso", true), hoje());
  assert.throws(() => data("9999-12-31", "Ingresso", true), /data atual/);
  assert.throws(() => data("2026-02-30", "Nascimento", true), /inválida/);
  assert.throws(() => data("0000-01-01", "Nascimento"), /inválida/);
  assert.equal(data("2090-01-01", "Término"), "2090-01-01");
});
