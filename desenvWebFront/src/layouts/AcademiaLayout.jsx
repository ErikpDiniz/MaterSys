import { useState } from "react";
import { recursosVisiveis, titulos } from "../constants/cadastros";
import Icone from "../components/Icone.jsx";
const icones = { usuarios:"pessoas", alunos:"aluno", treinadores:"treinador", planos:"plano", contratos:"contrato", modalidades:"modalidade", turmas:"turma", inscricoes:"inscricao", minhas_turmas:"turma", meus_alunos:"aluno", agenda:"turma" };
const rotulos = { ...titulos, minhas_turmas:"Minhas turmas", meus_alunos:"Meus alunos", agenda:"Minha agenda" };
export default function AcademiaLayout({ usuario, logout, aba, trocarAba, children }) {
  const admin = usuario.perfil === "ADMIN";
  const treinador = usuario.perfil === "TREINADOR";
  const [menuAberto, setMenuAberto] = useState(false);
  const perfil = admin ? "Administrador" : usuario.perfil === "ALUNO" ? "Aluno" : "Treinador";
  const disponiveis = treinador ? ["minhas_turmas", "meus_alunos", "agenda"] : [...recursosVisiveis(admin), ...(!admin ? ["agenda"] : [])];
  function navegar(nome) { trocarAba(nome); setMenuAberto(false); }
  const grupos = treinador ? [{titulo:"Área do treinador", itens:["minhas_turmas", "meus_alunos", "agenda"]}] : [{titulo:"Pessoas", itens:["usuarios","alunos","treinadores"]},{titulo:"Academia",itens:[...(!admin ? ["agenda"] : []),"modalidades","turmas","inscricoes"]},{titulo:"Gestão",itens:["planos","contratos"]}];
  function item(nome, titulo, icone) { return <button key={nome} aria-current={aba === nome ? "page" : undefined} className={aba === nome ? "active" : ""} onClick={() => navegar(nome)}><Icone nome={icone} tamanho={19}/><span>{titulo}</span>{aba === nome && <span className="nav-dot"/>}</button>; }
  return <div className="dashboard app-shell">
    <aside className={"sidebar " + (menuAberto ? "nav-open" : "")}>
      <div className="sidebar-brand"><button className="brand" onClick={() => navegar(admin ? "dashboard" : treinador ? "minhas_turmas" : "agenda")} aria-label="IRONGATE, início"><span className="brand-emblem">IG</span><span>IRON<span className="red">GATE</span><small>ACADEMIA DE ARTES MARCIAIS</small></span></button><button className="mobile-menu" aria-expanded={menuAberto} aria-controls="menu-academia" aria-label={menuAberto ? "Fechar menu" : "Abrir menu"} onClick={() => setMenuAberto(!menuAberto)}><Icone nome={menuAberto ? "fechar" : "menu"}/></button></div>
      <nav id="menu-academia" aria-label="Menu principal">
        {admin && <div className="nav-group"><p className="nav-label">VISÃO GERAL</p>{item("dashboard","Dashboard","painel")}</div>}
        {grupos.map(g => {const itens=g.itens.filter(n => disponiveis.includes(n));return itens.length ? <div className="nav-group" key={g.titulo}><p className="nav-label">{g.titulo.toUpperCase()}</p>{itens.map(n => item(n,rotulos[n],icones[n]))}</div> : null;})}
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-user"><span className="person-avatar">{usuario.nome.slice(0,1)}</span><span><strong>{usuario.nome}</strong><small>{perfil}</small></span></div><button className="logout" onClick={logout}><Icone nome="sair" tamanho={18}/> Sair da conta</button></div>
    </aside>
    <main className="workspace"><div className="workspace-topbar"><span>Academia <span className="breadcrumb-divider">/</span> <strong>{aba === "dashboard" ? "Visão geral" : rotulos[aba]}</strong></span><span className="topbar-profile"><span className="live-dot"/>{perfil}</span></div><div className="workspace-content">{children}</div></main>
  </div>;
}
