import test from "node:test";
import assert from "node:assert/strict";
import { validarDatas, hoje, exibirData } from "../src/utils/datas.js";
import { prepararCadastro } from "../src/utils/cadastros.js";
import { alunosDaTurma } from "../src/utils/turmaAlunos.js";

test("Datas históricas aceitam hoje e rejeitam o futuro; vigência pode ser futura", () => {
  for (const campo of ["nascimento", "data_ingresso", "data_inscricao", "data_assinatura"]) {
    assert.doesNotThrow(() => validarDatas({ [campo]: hoje() }));
    assert.throws(() => validarDatas({ [campo]: "9999-12-31" }), /data atual/);
  }
  assert.doesNotThrow(() => validarDatas({ data_inicio: "2090-01-01", data_fim: "2091-01-01" }));
  assert.throws(() => validarDatas({ nascimento: "2002-01-01", data_ingresso: "2001-01-01" }), /nascimento/);
});
test("Preparação do formulário valida datas e deixa a matrícula com o servidor", () => {
  const form = { usuario_id: "1", matricula: "inventada", nascimento: "01/01/2000", data_ingresso: exibirData(hoje()), situacao: "ativo" };
  assert.equal(Object.hasOwn(prepararCadastro("alunos", form), "matricula"), false);
  assert.throws(() => prepararCadastro("alunos", { ...form, data_ingresso: "31/12/9999" }), /data atual/);
  assert.throws(() => prepararCadastro("treinadores", { data_ingresso: "31/12/9999" }), /data atual/);
});
test("Lista da turma separa inscrições e busca nome sem acentos ou matrícula", () => {
  const inscricoes = [
    { id: 1, turma_id: 1, situacao: "ativa", aluno: { matricula: "202601", usuario: { nome: "João Paulo" } } },
    { id: 2, turma_id: 1, situacao: "cancelada", aluno: { matricula: "202602", usuario: { nome: "Ana" } } },
    { id: 3, turma_id: 2, situacao: "ativa", aluno: { usuario: { nome: "Outra turma" } } },
  ];
  assert.deepEqual(alunosDaTurma(inscricoes, 1).map(i => i.id), [1]);
  assert.deepEqual(alunosDaTurma(inscricoes, 1, "ativa", "joao 202601").map(i => i.id), [1]);
  assert.deepEqual(alunosDaTurma(inscricoes, 1, "todas").map(i => i.id), [2, 1]);
  assert.equal(alunosDaTurma(inscricoes, 1, "ativa", "Ana").length, 0);
});
