import test from "node:test";
import assert from "node:assert/strict";
import { resumirAluno } from "../src/utils/resumoAluno.js";
test("Resumo do aluno respeita status manual, preço do contrato e inscrições ativas",()=>{
  const r=resumirAluno({contratos:[{id:1,status:"ATIVO",valor_mensal:"100.10",data_fim:"2020-01-01",plano:{valor_mensal:"999.00"}},{id:2,status:"ATIVO",valor_mensal:"20.20"},{id:3,status:"CANCELADO",valor_mensal:"500.00"}],inscricoes:[{turma_id:1,situacao:"ativa"},{turma_id:1,situacao:"ativa"},{turma_id:2,situacao:"cancelada"}],turmas:[{id:1,modalidade_id:1},{id:2,modalidade_id:2}]});
  assert.deepEqual(r.contratos.map(c=>c.id),[2,1]);
  assert.equal(r.mensalidade,120.3);
  assert.deepEqual(r.turmas.map(t=>t.id),[1]);
});
test("Falhas não viram ausência de contrato ou matrícula; dados vazios são válidos",()=>{
  const r=resumirAluno({}, {contratos:"falha",inscricoes:"falha"});
  assert.equal(r.contratos,null);assert.equal(r.mensalidade,null);assert.equal(r.turmas,null);
  const vazio=resumirAluno({});
  assert.deepEqual(vazio.contratos,[]);assert.deepEqual(vazio.turmas,[]);assert.equal(vazio.mensalidade,0);
});
