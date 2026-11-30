import test from "node:test";
import assert from "node:assert/strict";
import { resumirDashboard } from "../src/utils/dashboard.js";
import { filtrarRegistros, situacaoRegistro } from "../src/utils/listagens.js";

const dados = {
  alunos: [{ id: 1, situacao: "ativo", usuario: { ativo: true } }, { id: 2, situacao: "inativo", usuario: { ativo: false } }, { id: 3, situacao: "ativo", usuario: { ativo: true } }],
  modalidades: [{ id: 10, nome: "Boxe" }, { id: 20, nome: "Jiu-Jitsu" }],
  turmas: [{ id: 1, modalidade_id: 10, capacidade: 2 }, { id: 2, modalidade_id: 10, capacidade: 1 }, { id: 3, modalidade_id: 20, capacidade: 3 }],
  inscricoes: [{ aluno_id: 1, turma_id: 1, situacao: "ativa" }, { aluno_id: 1, turma_id: 2, situacao: "ativa" }, { aluno_id: 2, turma_id: 1, situacao: "cancelada" }],
  contratos: [{ id: 1, status: "ATIVO", valor_mensal: "0.10", data_fim: "2020-01-01" }, { id: 2, status: "ATIVO", valor_mensal: "0.20" }, { id: 3, status: "CANCELADO", valor_mensal: "100.00" }],
};
test("Dashboard conta cadastros e respeita a situação manual dos contratos", () => {
  const r = resumirDashboard(dados);
  assert.equal(r.alunosAtivos, 2);
  assert.equal(r.totalAlunos, 3);
  assert.equal(r.contratosAtivos, 2);
  assert.equal(r.mensalidades, 0.30);
  assert.equal(r.totalTurmas, 3);
  assert.equal(r.alunosSemTurma, 1);
  assert.deepEqual(r.contratosRecentes.map(c => c.id), [3, 2, 1]);
});
test("Distribuição não duplica um aluno em duas turmas da mesma modalidade", () => {
  const r = resumirDashboard(dados);
  assert.equal(r.distribuicao.find(m => m.id === 10).alunos, 1);
  assert.equal(r.distribuicao.find(m => m.id === 20).alunos, 0);
});
test("Inscrições canceladas liberam vagas e a ocupação usa somente as ativas", () => {
  const r = resumirDashboard(dados);
  assert.equal(r.inscricoesAtivas, 2);
  assert.equal(r.vagas, 4);
  assert.equal(r.turmasLotadas, 1);
  assert.equal(r.ocupacao.find(t => t.id === 1).percentual, 50);
});
test("Falha de consulta não é representada como zero real", () => {
  const r = resumirDashboard(dados, { alunos: "Falha", inscricoes: "Falha", contratos: "Falha" });
  assert.equal(r.alunosAtivos, null);
  assert.equal(r.mensalidades, null);
  assert.equal(r.contratosAtivos, null);
  assert.equal(r.ocupacao, null);
  assert.equal(r.distribuicao, null);
  assert.equal(r.alunosSemTurma, null);
  assert.equal(r.totalTurmas, 3);
});
test("Banco vazio apresenta zeros e listas vazias sem erro", () => {
  const r = resumirDashboard({});
  assert.equal(r.alunosAtivos, 0);
  assert.equal(r.mensalidades, 0);
  assert.equal(r.vagas, 0);
  assert.deepEqual(r.distribuicao, []);
});
test("Busca combina termos, ignora acentos e filtra situações booleanas", () => {
  const pessoas = [{ id: 1, nome: "João Mascarello", email: "joao@teste.com", ativo: true }, { id: 2, nome: "Ana", email: "ana@teste.com", ativo: false }];
  assert.deepEqual(filtrarRegistros(pessoas, "usuarios", "JOAO teste", "ativo").map(p => p.id), [1]);
  assert.deepEqual(filtrarRegistros(pessoas, "usuarios", "", "inativo").map(p => p.id), [2]);
  assert.equal(filtrarRegistros(pessoas, "usuarios", "inexistente").length, 0);
  assert.equal(situacaoRegistro("treinadores", { usuario: { ativo: false } }), "inativo");
});
test("Busca encontra matrícula, plano e modalidade por seus vínculos", () => {
  assert.equal(filtrarRegistros([{ matricula: "MAT-123", usuario: { nome: "Ana" } }], "alunos", "MAT-123").length, 1);
  assert.equal(filtrarRegistros([{ id: 1, status: "ATIVO", aluno: { nome: "Ana" }, plano: { nome: "Premium" } }], "contratos", "Ana Premium", "ativo").length, 1);
  assert.equal(filtrarRegistros([{ aluno_id: 1, situacao: "ativa", aluno: { usuario: { nome: "João" } }, turma: { modalidade: { nome: "Jiu-Jitsu" }, nivel: "Iniciante" } }], "inscricoes", "joao jiu").length, 1);
});
test("Busca por horários pendentes encontra somente turmas sem horário", () => {
  assert.equal(filtrarRegistros([{ nome: "Ana" }], "usuarios", "horários pendentes").length, 0);
  assert.equal(filtrarRegistros([{ nivel: "Iniciante", horarios: [] }], "turmas", "horários pendentes").length, 1);
});
