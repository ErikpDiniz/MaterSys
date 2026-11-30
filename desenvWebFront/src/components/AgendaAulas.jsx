import { useState } from "react";
import { montarAgenda, diaAtual } from "../utils/agenda.js";
import Icone from "./Icone.jsx";
import "../styles/agenda.css";

export default function AgendaAulas({ turmas, carregando = false, erro, tentarNovamente, verTurma }) {
  const [filtro,setFiltro] = useState("semana");
  const {dias,confirmar} = montarAgenda(turmas);
  const hoje = diaAtual();
  const visiveis = filtro === "hoje" ? dias.filter(d=>d.id===hoje) : dias;
  if (carregando) return <p role="status">Carregando sua agenda…</p>;
  if (erro) return <div className="notice error" role="alert">Não foi possível carregar sua agenda. <button className="text-button" onClick={tentarNovamente}>Tentar novamente</button></div>;
  if (!turmas.length) return <div className="empty-state"><Icone nome="turma" tamanho={32}/><h2>Sua agenda aparecerá aqui</h2><p className="muted">As aulas serão exibidas quando houver turmas vinculadas ao seu cadastro.</p></div>;
  return <section className="class-agenda" aria-label="Minha agenda de aulas">
    <div className="agenda-heading"><div><p className="eyebrow">ROTINA DE TREINOS</p><h2>Agenda semanal</h2></div><div className="agenda-switch" role="group" aria-label="Período da agenda"><button className="secondary" aria-pressed={filtro === "semana"} onClick={()=>setFiltro("semana")}>Semana completa</button><button className="secondary" aria-pressed={filtro === "hoje"} onClick={()=>setFiltro("hoje")}>Hoje</button></div></div>
    <p className="panel-description">Horários habituais das turmas. Alterações pontuais e feriados devem ser confirmados com a academia.</p>
    <div className="agenda-days">{visiveis.map(d=><section key={d.id} className={"agenda-day " + (d.id===hoje ? "is-today" : "")} aria-label={d.nome}><header><h3>{d.nome}</h3>{d.id===hoje && <span className="badge">Hoje</span>}<span className="muted">{d.aulas.length} {d.aulas.length===1?"aula":"aulas"}</span></header>{!d.aulas.length ? <p className="agenda-no-class">Sem aulas com horário confirmado neste dia.</p> : <ul>{d.aulas.map(a=><li key={a.chave}><span className="agenda-time">{a.horario}</span><div><strong>{a.turma.modalidade?.nome || "Turma"}</strong><span>{a.turma.nivel} · {a.turma.local}</span>{a.turma.treinador?.usuario?.nome && <small>Treinador: {a.turma.treinador.usuario.nome}</small>}</div>{verTurma && <button className="secondary compact" onClick={()=>verTurma(a.turma)} aria-label={"Ver alunos de " + (a.turma.modalidade?.nome || "turma") + " " + a.turma.nivel + " na " + d.nome}>Ver alunos<Icone nome="seta" tamanho={14}/></button>}</li>)}</ul>}</section>)}</div>
    {confirmar.length>0 && <section className="agenda-pending" aria-label="Horários pendentes"><h2>Horários pendentes</h2><p className="panel-description">A administração precisa cadastrar dia, início e término destas turmas.</p><ul>{confirmar.map(t=><li key={t.id}><div><strong>{t.modalidade?.nome || "Turma"} · {t.nivel}</strong><span>{t.horario_semanal ? "Descrição anterior: " + t.horario_semanal : "Horários ainda não cadastrados"}</span><small>{t.local}</small></div>{verTurma && <button className="secondary compact" onClick={()=>verTurma(t)}>Ver alunos</button>}</li>)}</ul></section>}
  </section>;
}
