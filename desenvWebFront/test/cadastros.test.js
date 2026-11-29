import test from "node:test";
import assert from "node:assert/strict";
import { abrirCadastro, prepararCadastro } from "../src/utils/cadastros.js";
import { converterData } from "../src/utils/datas.js";

test("Edição de contrato exibe datas brasileiras e envia somente campos editáveis", () => {
  const registro = { id: 9, usuario_id: 2, plano_id: 3, data_inicio: "2026-11-29", data_fim: "2027-11-29", data_assinatura: null, valor_mensal: "180.50", status: "ATIVO", observacoes: "Teste", aluno: { nome: "Aluno" }, plano: { nome: "Plano" }, created_at: "2026-01-01" };
  const form = abrirCadastro("contratos", registro);
  assert.equal(form.data_inicio, "29/11/2026");
  assert.equal(form.data_assinatura, "");
  const body = prepararCadastro("contratos", form, registro.id);
  assert.equal(body.data_inicio, "2026-11-29");
  assert.equal(body.data_assinatura, null);
  assert.equal(body.valor_mensal, "180.50");
  for (const campo of ["id", "created_at", "aluno", "plano"]) assert.equal(campo in body, false);
});

test("Senha vazia na edição não apaga a senha existente", () => {
  const body = prepararCadastro("usuarios", abrirCadastro("usuarios", { nome: "Teste", email: "teste@teste.com", perfil: "ALUNO", ativo: true }), 5);
  assert.equal("senha" in body, false);
});

test("Plano ilimitado e valor de contrato automático mantêm a semântica", () => {
  assert.equal(prepararCadastro("planos", { nome: "Plano", descricao: "", valor_mensal: "120.00", limite_modalidades: "", ativo: true }).limite_modalidades, null);
  const body = prepararCadastro("contratos", { usuario_id: "2", plano_id: "3", data_inicio: "29/11/2026", data_fim: "30/11/2026", data_assinatura: "", valor_mensal: "", status: "ATIVO", observacoes: "" });
  assert.equal("valor_mensal" in body, false);
  assert.equal(body.plano_id, 3);
});

test("Inscrição converte IDs e data sem reenviar associações", () => {
  const form = abrirCadastro("inscricoes", { aluno_id: "2", turma_id: "4", data_inscricao: "2026-11-29", situacao: "ativa", aluno: {}, turma: {} });
  const body = prepararCadastro("inscricoes", form, 8);
  assert.deepEqual(body, { aluno_id: 2, turma_id: 4, data_inscricao: "2026-11-29", situacao: "ativa" });
});

test("Datas inválidas e término anterior ao início são rejeitados", () => {
  assert.equal(converterData("29022024"), "2024-02-29");
  for (const valor of ["1", "31/02/2026", "29/02/2026", "00/11/2026", "01/01/0000"]) assert.throws(() => converterData(valor));
  assert.throws(() => prepararCadastro("contratos", { usuario_id: 2, plano_id: 3, data_inicio: "30/11/2026", data_fim: "29/11/2026", data_assinatura: "", valor_mensal: "", status: "ATIVO", observacoes: "" }));
});
