import AvisosTurma from "./AvisosTurma.jsx";
import { formatarHorarios } from "../utils/horarios.js";
import { useCallback, useEffect, useRef, useState } from "react";
import AgendaAulas from "../components/AgendaAulas.jsx";
import AcademiaLayout from "../layouts/AcademiaLayout.jsx";
import Icone from "../components/Icone.jsx";
import TurmaAlunos from "../components/TurmaAlunos.jsx";
import { requisicao } from "../services/api";
import { resumirTreinador, buscarAlunosTreinador } from "../utils/treinador.js";
import "../styles/treinador.css";

export default function AreaTreinador({ usuario, logout }) {
  const [aba, setAba] = useState("minhas_turmas");
  const [turmas, setTurmas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [selecionada, setSelecionada] = useState(null);
  const [busca, setBusca] = useState("");
  const [modalidade, setModalidade] = useState("todas");
  const [atualizado, setAtualizado] = useState(null);
  const requisicaoAtual = useRef(null);
  const carregar = useCallback(async () => {
    requisicaoAtual.current?.abort();
    const controller = new AbortController(); requisicaoAtual.current = controller;
    setCarregando(true); setErro(""); setSelecionada(null);
    try {
      const resposta = await requisicao("/treinador/turmas", { signal: controller.signal });
      if (!Array.isArray(resposta)) throw new Error("Não foi possível carregar suas turmas.");
      if (!controller.signal.aborted) { setTurmas(resposta); setAtualizado(new Date()); }
    } catch (e) { if (!controller.signal.aborted) { setErro(e.message); setTurmas([]); } }
    finally { if (!controller.signal.aborted) setCarregando(false); }
  }, []);
  useEffect(() => { carregar(); return () => requisicaoAtual.current?.abort(); }, [carregar]);
  const resumo = resumirTreinador(turmas);
  const modalidades = [...new Map(turmas.filter(t => t.modalidade).map(t => [String(t.modalidade.id),t.modalidade.nome])).entries()];
  const visiveis = turmas.filter(t => modalidade === "todas" || String(t.modalidade?.id) === modalidade);
  const alunos = buscarAlunosTreinador(resumo.alunos, busca);
  function navegar(nome) { setAba(nome); setSelecionada(null); setBusca(""); setModalidade("todas"); }
  if (aba === "avisos") return <AcademiaLayout usuario={usuario} logout={logout} aba={aba} trocarAba={navegar}><AvisosTurma usuario={usuario}/></AcademiaLayout>;
  return <AcademiaLayout usuario={usuario} logout={logout} aba={aba} trocarAba={navegar}>
    <header className="workspace-header"><div><p className="eyebrow red">ÁREA DO TREINADOR</p><h1>{aba === "agenda" ? "Minha agenda" : aba === "meus_alunos" ? "Meus alunos" : "Minhas turmas"}</h1><p className="muted">Olá, {usuario.nome.split(" ")[0]}. Acompanhe suas turmas e quem treina com você.</p></div><button className="secondary icon-action" disabled={carregando} onClick={carregar}><Icone nome="atualizar" tamanho={17}/>Atualizar dados</button></header>
    {carregando ? <p role="status">Carregando suas turmas…</p> : erro ? <div className="notice error" role="alert">{erro} <button className="text-button" onClick={carregar}>Tentar novamente</button></div> : <>
      <section className="trainer-metrics" aria-label="Resumo do treinador">
        <button className="metric-card metric-red" onClick={() => navegar("minhas_turmas")}><span className="metric-label">Turmas que leciono<Icone nome="turma"/></span><strong className="metric-value">{resumo.totalTurmas}</strong></button>
        <button className="metric-card" onClick={() => navegar("meus_alunos")}><span className="metric-label">Alunos nas minhas turmas<Icone nome="aluno"/></span><strong className="metric-value">{resumo.alunos.length}</strong></button>
        <div className="metric-card metric-green"><span className="metric-label">Inscrições ativas<Icone nome="inscricao"/></span><strong className="metric-value">{resumo.inscricoesAtivas}</strong></div>
      </section>
      {aba === "agenda" ? <AgendaAulas turmas={turmas} verTurma={setSelecionada}/> : aba === "minhas_turmas" ? <section aria-label="Turmas que leciono">
        <div className="trainer-section-heading"><div><p className="eyebrow">SEU TRABALHO NO TATAME</p><h2>Turmas sob sua orientação</h2></div>{modalidades.length > 1 && <label className="status-filter"><span className="sr-only">Filtrar minhas turmas por modalidade</span><select value={modalidade} onChange={e => setModalidade(e.target.value)}><option value="todas">Todas as modalidades</option>{modalidades.map(([id,nome]) => <option key={id} value={id}>{nome}</option>)}</select></label>}</div>
        {!visiveis.length ? <div className="empty-state"><Icone nome="turma" tamanho={32}/><h2>{turmas.length ? "Nenhuma turma para este filtro" : "Suas turmas aparecerão aqui"}</h2><p className="muted">{turmas.length ? "Escolha outra modalidade para continuar." : "Quando a administração vincular uma turma ao seu cadastro, você poderá consultar os alunos por aqui."}</p></div> : <div className="trainer-classes">{visiveis.map(t => {
          const ativas = t.inscricoes.filter(i => i.situacao === "ativa").length;
          return <article className="trainer-class" key={t.id}><header><span className="record-symbol"><Icone nome="modalidade" tamanho={23}/></span><span className={"badge " + (ativas >= t.capacidade ? "inactive" : "")}>{ativas >= t.capacidade ? "Lotada" : (t.capacidade - ativas) + " vagas livres"}</span></header><p className="eyebrow">{t.nivel}</p><h2>{t.modalidade?.nome || "Turma"}</h2><div className="trainer-class-info"><span><Icone nome="turma" tamanho={17}/>{formatarHorarios(t)}</span><span><Icone nome="modalidade" tamanho={17}/>{t.local}</span></div><div className="trainer-class-capacity"><span>Alunos com inscrição ativa</span><strong>{ativas}<small> / {t.capacidade}</small></strong></div><div className="bar-track" role="progressbar" aria-label={"Ocupação de " + (t.modalidade?.nome || "turma") + " " + t.nivel} aria-valuemin={0} aria-valuemax={t.capacidade} aria-valuenow={Math.min(ativas,t.capacidade)}><span style={{width:Math.min(100,ativas * 100 / t.capacidade)+"%",background:ativas >= t.capacidade ? "#ee3948" : "#67bf9d"}}/></div><button className="secondary" onClick={() => setSelecionada(t)} aria-label={"Ver alunos de " + (t.modalidade?.nome || "turma") + " " + t.nivel}><Icone nome="pessoas" tamanho={17}/>Ver alunos da turma<Icone nome="seta" tamanho={16}/></button></article>;
        })}</div>}
      </section> : <section aria-label="Alunos das minhas turmas"><div className="list-toolbar"><label className="search-field"><Icone nome="busca"/><span className="sr-only">Buscar nos meus alunos</span><input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Nome, matrícula ou modalidade"/></label><span role="status" className="list-count">{alunos.length} de {resumo.alunos.length} alunos</span></div><p className="panel-description">Alunos com inscrição ativa nas suas turmas. Cada pessoa aparece uma vez.</p>
        {!alunos.length ? <div className="empty-state"><Icone nome="aluno" tamanho={32}/><h2>{busca ? "Nenhum aluno encontrado" : "Nenhum aluno com inscrição ativa"}</h2><p className="muted">{busca ? "Tente outro nome, matrícula ou modalidade." : "Os alunos aparecerão quando forem inscritos nas suas turmas."}</p></div> : <ul className="trainer-students">{alunos.map(a => <li key={a.id}><span className="person-avatar">{a.nome.slice(0,1)}</span><div><strong>{a.nome}</strong><small>Matrícula {a.matricula}</small><div className="student-class-links">{a.turmas.map(t => <button className="secondary compact" key={t.id} onClick={() => setSelecionada(t)}>{t.modalidade?.nome || "Turma"} · {t.nivel}<Icone nome="seta" tamanho={13}/></button>)}</div></div></li>)}</ul>}
      </section>}
      <footer className="overview-footer"><span><span className="live-dot"/> Informações das suas turmas</span><span>{atualizado && "Atualizado às " + atualizado.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</span></footer>
    </>}
    {selecionada && <TurmaAlunos turma={selecionada} inscricoes={selecionada.inscricoes} fechar={() => setSelecionada(null)}/>}
  </AcademiaLayout>;
}
