import test from "node:test";
import assert from "node:assert/strict";
import { filtrarAvisos, podeGerenciarAviso } from "../src/utils/avisos.js";
test("Avisos filtram turma e termos sem acentos e ordenam os mais recentes primeiro",()=>{
  const avisos=[{id:1,turma_id:2,titulo:"Atenção",conteudo:"Nova aula",created_at:"2026-11-28",turma:{nivel:"Iniciante",modalidade:{nome:"Boxe"}}},{id:2,turma_id:3,titulo:"Outra",created_at:"2026-11-29"},{id:3,turma_id:2,titulo:"Atenção",conteudo:"Aula de boxe",created_at:"2026-11-29"}];
  assert.deepEqual(filtrarAvisos(avisos,"2","atencao boxe").map(a=>a.id),[3,1]);
  assert.equal(filtrarAvisos(avisos,"3","boxe").length,0);
});
test("Somente administrador ou treinador autor recebem ações de gerenciamento",()=>{
  const aviso={autor_id:5};
  assert.equal(podeGerenciarAviso({id:1,perfil:"ADMIN"},aviso),true);
  assert.equal(podeGerenciarAviso({id:5,perfil:"TREINADOR"},aviso),true);
  assert.equal(podeGerenciarAviso({id:6,perfil:"TREINADOR"},aviso),false);
  assert.equal(podeGerenciarAviso({id:5,perfil:"ALUNO"},aviso),false);
});
