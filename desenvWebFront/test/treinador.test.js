import test from "node:test";
import assert from "node:assert/strict";
import { resumirTreinador, buscarAlunosTreinador } from "../src/utils/treinador.js";
const inscricao = (aluno_id, nome, situacao = "ativa") => ({ aluno_id, situacao, aluno: { matricula:"2026" + aluno_id, usuario:{nome} } });
const turmas = [
  { id:1, modalidade:{id:1,nome:"Jiu-Jitsu"}, inscricoes:[inscricao(1,"João"),inscricao(2,"Ana","cancelada")] },
  { id:2, modalidade:{id:2,nome:"Boxe"}, inscricoes:[inscricao(1,"João"),inscricao(3,"Carlos"),inscricao(4,"Rafael","inativa")] },
];
test("Resumo do treinador conta alunos únicos e somente inscrições ativas", () => {
  const resumo = resumirTreinador(turmas);
  assert.equal(resumo.totalTurmas,2);
  assert.equal(resumo.inscricoesAtivas,3);
  assert.deepEqual(resumo.alunos.map(a=>a.id),[3,1]);
  assert.deepEqual(resumo.alunos.find(a=>a.id===1).turmas.map(t=>t.id),[1,2]);
});
test("Busca dos alunos do treinador combina nome, matrícula e modalidade sem acentos", () => {
  const {alunos} = resumirTreinador(turmas);
  assert.deepEqual(buscarAlunosTreinador(alunos,"joao 20261 boxe").map(a=>a.id),[1]);
  assert.equal(buscarAlunosTreinador(alunos,"Ana").length,0);
  assert.equal(buscarAlunosTreinador(alunos,"inexistente").length,0);
});
test("Treinador sem turmas recebe resumo vazio válido", () => {
  assert.deepEqual(resumirTreinador([]),{totalTurmas:0,inscricoesAtivas:0,alunos:[]});
});
