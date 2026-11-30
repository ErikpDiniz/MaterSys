import { formatarHorarios } from "../utils/horarios.js";
import { useEffect, useRef, useState } from "react";
import Icone from "./Icone.jsx";
import { alunosDaTurma } from "../utils/turmaAlunos.js";
import { exibirData } from "../utils/datas.js";

export default function TurmaAlunos({ turma, inscricoes, erro, fechar }) {
  const ref = useRef(null);
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState("ativa");
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close(); }, []);
  const alunos = alunosDaTurma(inscricoes, turma.id, situacao, busca);
  const ativas = inscricoes.filter(i => i.turma_id === turma.id && i.situacao === "ativa").length;
  return <dialog ref={ref} className="confirmation-dialog turma-dialog" aria-labelledby="turma-alunos-titulo" onCancel={e => { e.preventDefault(); fechar(); }}>
    <header className="editor-header"><div><p className="eyebrow">ALUNOS DA TURMA</p><h2 id="turma-alunos-titulo">{turma.modalidade?.nome || "Turma"} · {turma.nivel}</h2><p className="muted">{turma.local} · {formatarHorarios(turma)}</p></div><button className="text-button" onClick={fechar} aria-label="Fechar alunos da turma"><Icone nome="fechar"/></button></header>
    {erro ? <p className="notice error" role="alert">Não foi possível carregar as inscrições. Feche esta janela e atualize os dados.</p> : <>
      <p className="muted">{ativas} de {turma.capacidade} vagas ocupadas. Somente inscrições ativas ocupam vaga.</p>
      <div className="list-toolbar"><label className="search-field"><Icone nome="busca"/><span className="sr-only">Buscar aluno na turma</span><input type="search" autoFocus value={busca} onChange={e => setBusca(e.target.value)} placeholder="Nome ou matrícula"/></label><label className="status-filter"><span className="sr-only">Situação da inscrição na turma</span><select value={situacao} onChange={e => setSituacao(e.target.value)}><option value="ativa">Ativas</option><option value="inativa">Inativas</option><option value="cancelada">Canceladas</option><option value="todas">Todas as situações</option></select></label></div>
      <p role="status" className="muted">{alunos.length} {alunos.length === 1 ? "inscrição encontrada" : "inscrições encontradas"}</p>
      {!alunos.length ? <p className="panel-empty">Nenhum aluno encontrado para este filtro.</p> : <ul className="turma-students">{alunos.map(i => <li key={i.id}><span className="person-avatar">{(i.aluno?.usuario?.nome || "A").slice(0,1)}</span><div><strong>{i.aluno?.usuario?.nome || "Aluno"}</strong><small>Matrícula {i.aluno?.matricula || "—"} · Inscrição em {exibirData(i.data_inscricao)}</small></div><span className={"badge " + (i.situacao === "ativa" ? "" : "inactive")}>{({ativa:"Ativa",inativa:"Inativa",cancelada:"Cancelada"})[i.situacao]}</span></li>)}</ul>}
    </>}
    <div className="form-actions"><button className="secondary" onClick={fechar}>Fechar</button></div>
  </dialog>;
}
