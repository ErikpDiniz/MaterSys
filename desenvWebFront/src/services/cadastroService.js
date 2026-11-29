import { requisicao } from "./api";
export async function listarCadastro(nome, signal) {
  const dados = await requisicao("/" + nome, { signal });
  if (!Array.isArray(dados)) throw new Error("Não foi possível carregar os cadastros.");
  return dados;
}
export const salvarCadastro = (nome, id, body) => requisicao("/" + nome + (id ? "/" + id : ""), { method: id ? "PUT" : "POST", body });
export const excluirCadastro = (nome, id) => requisicao("/" + nome + "/" + id, { method: "DELETE" });
