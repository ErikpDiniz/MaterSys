import { useCallback, useEffect, useRef, useState } from "react";
import { requisicao } from "../services/api";
import Icone from "../components/Icone.jsx";
import ConfirmarExclusao from "../components/ConfirmarExclusao.jsx";
import { nomeTurma, filtrarAvisos, podeGerenciarAviso } from "../utils/avisos.js";
import "../styles/avisos.css";

export default function AvisosTurma({usuario}) {
  const [avisos,setAvisos]=useState([]), [turmas,setTurmas]=useState([]);
  const [carregando,setCarregando]=useState(true), [ocupado,setOcupado]=useState(false);
  const [erro,setErro]=useState(""), [erroForm,setErroForm]=useState(""), [sucesso,setSucesso]=useState("");
  const [form,setForm]=useState(null), [exclusao,setExclusao]=useState(null), [erroExclusao,setErroExclusao]=useState("");
  const [turma,setTurma]=useState("todas"), [busca,setBusca]=useState("");
  const atual=useRef(null);
  const publica=["ADMIN","TREINADOR"].includes(usuario.perfil);
  const carregar=useCallback(async()=>{
    atual.current?.abort(); const controller=new AbortController(); atual.current=controller;
    setCarregando(true);setErro("");
    try {
      const [lista,opcoes]=await Promise.all([requisicao("/avisos",{signal:controller.signal}),requisicao("/avisos/turmas",{signal:controller.signal})]);
      if (!Array.isArray(lista) || !Array.isArray(opcoes)) throw new Error("Não foi possível carregar os avisos.");
      if (!controller.signal.aborted) {setAvisos(lista);setTurmas(opcoes);}
    } catch(e) {if (!controller.signal.aborted) setErro(e.message);}
    finally {if (!controller.signal.aborted) setCarregando(false);}
  },[]);
  useEffect(()=>{carregar();return()=>atual.current?.abort();},[carregar]);
  function abrir(aviso) {setErroForm("");setSucesso("");setForm(aviso ? {id:aviso.id,turma_id:String(aviso.turma_id),titulo:aviso.titulo,conteudo:aviso.conteudo} : {turma_id:turma === "todas" ? "" : turma,titulo:"",conteudo:""});}
  async function salvar(e) {
    e.preventDefault();setOcupado(true);setErroForm("");setSucesso("");
    try {
      const salvo=await requisicao("/avisos"+(form.id ? "/"+form.id : ""),{method:form.id?"PUT":"POST",body:{turma_id:Number(form.turma_id),titulo:form.titulo,conteudo:form.conteudo}});
      setAvisos(lista=>[salvo,...lista.filter(a=>a.id!==salvo.id)]);setTurma(String(salvo.turma_id));setBusca("");setForm(null);setSucesso(form.id ? "Aviso atualizado." : "Aviso publicado e disponível para os alunos da turma.");
    } catch(e) {setErroForm(e.message);} finally {setOcupado(false);}
  }
  async function excluir() {
    setOcupado(true);setErroExclusao("");setSucesso("");
    try {await requisicao("/avisos/"+exclusao.id,{method:"DELETE"});setAvisos(lista=>lista.filter(a=>a.id!==exclusao.id));setExclusao(null);setSucesso("Aviso excluído.");}
    catch(e) {setErroExclusao(e.message);} finally {setOcupado(false);}
  }
  const lista=filtrarAvisos(avisos,turma,busca);
  return <>
    <header className="workspace-header"><div><p className="eyebrow red">COMUNICAÇÃO DA ACADEMIA</p><h1>Avisos das turmas</h1><p className="muted">{publica ? "Publique orientações e novidades para os alunos das turmas." : "Acompanhe as novidades das turmas em que você treina."}</p></div><div className="header-actions"><button className="secondary" disabled={carregando || ocupado} onClick={carregar}><Icone nome="atualizar" tamanho={17}/>Atualizar avisos</button>{publica && !form && <button className="primary" disabled={carregando || ocupado || Boolean(erro) || !turmas.length} onClick={()=>abrir()}><Icone nome="mais" tamanho={17}/>Novo aviso</button>}</div></header>
    {sucesso && <p className="notice success" role="status">{sucesso}</p>}
    {carregando ? <p role="status">Carregando avisos…</p> : erro ? <div className="notice error" role="alert">{erro}<button className="text-button" onClick={carregar}>Tentar novamente</button></div> : form ? <section className="editor"><header className="editor-header"><h2>{form.id ? "Editar aviso" : "Novo aviso"}</h2><button className="text-button" disabled={ocupado} onClick={()=>setForm(null)} aria-label="Fechar formulário de aviso"><Icone nome="fechar"/></button></header>{erroForm && <p className="notice error" role="alert">{erroForm}</p>}<form onSubmit={salvar}><fieldset disabled={ocupado}><div className="form-grid"><label className="field field-wide">Turma<select aria-label="Turma do aviso" required disabled={Boolean(form.id)} value={form.turma_id} onChange={e=>setForm({...form,turma_id:e.target.value})}><option value="" disabled>Selecione a turma</option>{turmas.map(t=><option key={t.id} value={t.id}>{nomeTurma(t)}</option>)}</select></label><label className="field field-wide">Título<input required maxLength={150} value={form.titulo} onChange={e=>setForm({...form,titulo:e.target.value})}/></label><label className="field field-wide">Mensagem<textarea required rows={7} maxLength={5000} value={form.conteudo} onChange={e=>setForm({...form,conteudo:e.target.value})}/></label></div><div className="form-actions"><button className="primary" type="submit">{ocupado ? "Publicando…" : form.id ? "Salvar alterações" : "Publicar aviso"}</button><button className="secondary" type="button" onClick={()=>setForm(null)}>Cancelar</button></div></fieldset></form></section> : <>
      <div className="list-toolbar"><label className="search-field"><Icone nome="busca"/><span className="sr-only">Buscar avisos</span><input type="search" placeholder="Buscar nos avisos" value={busca} onChange={e=>setBusca(e.target.value)}/></label><label className="status-filter"><span className="sr-only">Filtrar avisos por turma</span><select value={turma} onChange={e=>setTurma(e.target.value)}><option value="todas">Todas as turmas</option>{turmas.map(t=><option key={t.id} value={t.id}>{nomeTurma(t)}</option>)}</select></label><span className="list-count" role="status">{lista.length} {lista.length===1?"aviso":"avisos"}</span></div>
      {!lista.length ? <div className="empty-state"><Icone nome="alerta" tamanho={30}/><h2>{busca || turma!=="todas" ? "Nenhum aviso para este filtro" : "Nenhum aviso publicado"}</h2><p className="muted">{!turmas.length ? publica ? "A administração precisa vincular turmas ao seu cadastro para você publicar." : "Os avisos aparecerão quando você tiver uma inscrição ativa em uma turma." : publica ? "Publique o primeiro aviso para manter seus alunos informados." : "Os avisos da academia e dos treinadores aparecerão aqui."}</p></div> : <div className="notice-feed">{lista.map(a=><article className="class-notice" key={a.id}><header><span className="notice-class"><Icone nome="turma" tamanho={15}/>{nomeTurma(a.turma)}</span><time dateTime={a.created_at}>{new Date(a.created_at).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",dateStyle:"short",timeStyle:"short"})}</time></header><h2>{a.titulo}</h2><p className="notice-message">{a.conteudo}</p><footer><span>Publicado por {a.autor?.nome || "Academia"}{a.updated_at!==a.created_at ? " · Editado" : ""}</span>{podeGerenciarAviso(usuario,a) && <div className="record-actions"><button className="secondary compact" onClick={()=>abrir(a)} aria-label={"Editar aviso " + a.titulo}><Icone nome="editar" tamanho={14}/>Editar</button><button className="text-button danger" onClick={()=>{setErroExclusao("");setExclusao(a);}} aria-label={"Excluir aviso " + a.titulo}>Excluir</button></div>}</footer></article>)}</div>}
    </>}
    {exclusao && <ConfirmarExclusao nome={exclusao.titulo} ocupado={ocupado} erro={erroExclusao} confirmar={excluir} cancelar={()=>setExclusao(null)}/>}
  </>;
}
