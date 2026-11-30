export const nomeTurma = turma => `${turma?.modalidade?.nome || "Turma"} · ${turma?.nivel || ""} (${turma?.local || "Local não informado"})`;
export function filtrarAvisos(avisos,turma,busca) {
  const normalizar=s=>String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const termos=normalizar(busca).trim().split(/\s+/).filter(Boolean);
  return avisos.filter(a=>(turma === "todas" || String(a.turma_id)===turma) && termos.every(t=>normalizar(`${a.titulo} ${a.conteudo} ${nomeTurma(a.turma)} ${a.autor?.nome || ""}`).includes(t)))
    .sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)) || b.id-a.id);
}
export const podeGerenciarAviso = (usuario,aviso) => usuario.perfil === "ADMIN" || (usuario.perfil === "TREINADOR" && aviso.autor_id === usuario.id);
