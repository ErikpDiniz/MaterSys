import { padroes, camposData } from "../constants/cadastros.js";
import { exibirData, converterData } from "./datas.js";
export function abrirCadastro(nome, registro) {
  const form = { ...padroes[nome] };
  for (const campo of Object.keys(form)) if (registro?.[campo] !== undefined) form[campo] = registro[campo];
  if (nome === "usuarios") form.senha = "";
  for (const campo of camposData) if (campo in form) form[campo] = exibirData(form[campo]);
  return form;
}
export function prepararCadastro(nome, form, edicao) {
  // Somente campos editáveis; nunca devolve associações ou metadados à API.
  const body = Object.fromEntries(Object.keys(padroes[nome]).map(campo => [campo, form[campo]]));
  for (const campo of camposData) if (campo in body) body[campo] = converterData(body[campo]);
  if (body.data_inicio && body.data_fim && body.data_fim < body.data_inicio) throw new Error("A data de término deve ser igual ou posterior à de início.");
  if (nome === "usuarios" && edicao && !body.senha) delete body.senha;
  for (const campo of ["usuario_id", "plano_id", "modalidade_id", "treinador_id", "aluno_id", "turma_id", "capacidade"]) {
    if (campo in body) body[campo] = Number(body[campo]);
  }
  if (nome === "alunos") body.telefone = body.telefone || null;
  if (nome === "treinadores") body.apresentacao = body.apresentacao || null;
  if (nome === "planos") body.limite_modalidades = body.limite_modalidades === "" ? null : Number(body.limite_modalidades);
  if (nome === "contratos") {
    body.data_assinatura = body.data_assinatura || null;
    if (body.valor_mensal === "") delete body.valor_mensal;
  }
  return body;
}
