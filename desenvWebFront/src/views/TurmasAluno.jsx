import { useCallback, useEffect, useRef, useState } from "react";
import { requisicao } from "../services/api";
import { formatarHorarios } from "../utils/horarios.js";
import { filtrarRegistros } from "../utils/listagens.js";
import Icone from "../components/Icone.jsx";
import "../styles/turmasAluno.css";

function ConfirmarInscricao({turma,ocupado,erro,confirmar,cancelar}) {
  const ref=useRef(null);
  useEffect(()=>{const d=ref.current;d.showModal();return()=>d.close();},[]);
  return <dialog ref={ref} className="confirmation-dialog" aria-labelledby="inscricao-titulo" onCancel={e=>{e.preventDefault();if(!ocupado)cancelar();}}><span className="record-symbol"><Icone nome="inscricao" tamanho={26}/></span><h2 id="inscricao-titulo">Confirmar inscrição?</h2><p><strong>{turma.modalidade?.nome || "Turma"} · {turma.nivel}</strong></p><p className="muted">{turma.local}<br/>{formatarHorarios(turma)}</p>{erro && <p className="notice error" role="alert">{erro}</p>}<div className="form-actions"><button className="secondary" autoFocus disabled={ocupado} onClick={cancelar}>Voltar</button><button className="primary" disabled={ocupado} onClick={confirmar}>{ocupado?"Inscrevendo…":"Confirmar inscrição"}</button></div></dialog>;
}
export default function TurmasAluno({aoInscrever}) {
  const [turmas,setTurmas]=useState([]),[carregando,setCarregando]=useState(true),[erro,setErro]=useState("");
  const [busca,setBusca]=useState(""),[selecionada,setSelecionada]=useState(null),[ocupado,setOcupado]=useState(false),[erroInscricao,setErroInscricao]=useState(""),[sucesso,setSucesso]=useState("");
  const atual=useRef(null);
  const carregar=useCallback(async()=>{
    atual.current?.abort();const c=new AbortController();atual.current=c;setCarregando(true);setErro("");
    try {const lista=await requisicao("/aluno/turmas",{signal:c.signal});if(!Array.isArray(lista))throw new Error("Não foi possível carregar as turmas.");if(!c.signal.aborted)setTurmas(lista);}
    catch(e){if(!c.signal.aborted)setErro(e.message);}finally{if(!c.signal.aborted)setCarregando(false);}
  },[]);
  useEffect(()=>{carregar();return()=>atual.current?.abort();},[carregar]);
  async function inscrever(){
    setOcupado(true);setErroInscricao("");setSucesso("");
    try {await requisicao("/aluno/inscricoes",{method:"POST",body:{turma_id:selecionada.id}});setSelecionada(null);setSucesso("Inscrição confirmada! A turma já aparece no seu resumo e na sua agenda.");await Promise.all([carregar(),aoInscrever()]);}
    catch(e){setErroInscricao(e.message);}finally{setOcupado(false);}
  }
  const lista=filtrarRegistros(turmas,"turmas",busca);
  return <>
    <header className="workspace-header"><div><p className="eyebrow red">ESCOLHA SEU PRÓXIMO TREINO</p><h1>Turmas</h1><p className="muted">Consulte os horários e inscreva-se nas turmas da academia.</p></div><button className="secondary" disabled={carregando||ocupado} onClick={carregar}><Icone nome="atualizar" tamanho={17}/>Atualizar turmas</button></header>
    {sucesso && <p className="notice success" role="status">{sucesso}</p>}
    {carregando ? <p role="status">Carregando turmas…</p> : erro ? <div className="notice error" role="alert">{erro}<button className="text-button" onClick={carregar}>Tentar novamente</button></div> : <>
      <div className="list-toolbar"><label className="search-field"><Icone nome="busca"/><span className="sr-only">Buscar turmas</span><input type="search" placeholder="Modalidade, nível ou treinador" value={busca} onChange={e=>setBusca(e.target.value)}/></label><span className="list-count" role="status">{lista.length} {lista.length===1?"turma":"turmas"}</span></div>
      {!lista.length ? <div className="empty-state"><Icone nome="turma" tamanho={30}/><h2>Nenhuma turma encontrada</h2><p className="muted">{busca?"Tente outra busca.":"As turmas disponíveis aparecerão aqui."}</p></div> : <div className="enrollment-classes">{lista.map(t=><article className="enrollment-class" key={t.id}><header><span className="record-symbol"><Icone nome="modalidade"/></span><span className={"badge "+(!t.vagas_disponiveis && t.minha_inscricao!=="ativa" ? "inactive":"")}>{t.minha_inscricao==="ativa" ? "Inscrito" : t.vagas_disponiveis ? t.vagas_disponiveis + (t.vagas_disponiveis===1?" vaga disponível":" vagas disponíveis") : "Turma lotada"}</span></header><h2>{t.modalidade?.nome || "Turma"}</h2><p className="muted">{t.nivel} · {t.local}</p><div className="enrollment-class-details"><span><Icone nome="turma" tamanho={17}/>{formatarHorarios(t)}</span><span><Icone nome="treinador" tamanho={17}/>{t.treinador?.usuario?.nome || "Treinador não informado"}</span></div><button className={t.minha_inscricao==="ativa"?"secondary":"primary"} disabled={ocupado || t.minha_inscricao==="ativa" || !t.vagas_disponiveis} onClick={()=>{setErroInscricao("");setSelecionada(t);}} aria-label={(t.minha_inscricao==="ativa"?"Já inscrito em ":"Inscrever-se em ")+(t.modalidade?.nome || "turma")+" "+t.nivel}>{t.minha_inscricao==="ativa"?"Já estou inscrito":!t.vagas_disponiveis?"Sem vagas":t.minha_inscricao?"Inscrever-se novamente":"Inscrever-se"}</button></article>)}</div>}
    </>}
    {selecionada && <ConfirmarInscricao turma={selecionada} ocupado={ocupado} erro={erroInscricao} confirmar={inscrever} cancelar={()=>setSelecionada(null)}/>}
  </>;
}
