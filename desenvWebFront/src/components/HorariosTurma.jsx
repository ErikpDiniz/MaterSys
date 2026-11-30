import { diasSemana } from "../utils/horarios.js";
import Icone from "./Icone.jsx";
import "../styles/horarios.css";
export default function HorariosTurma({ horarios = [], alterar, anterior }) {
  function campo(indice,nome,valor) { alterar(horarios.map((h,i)=>i===indice ? {...h,[nome]:valor} : h)); }
  return <section className="schedule-editor field-wide" aria-label="Horários da turma">
    <div className="schedule-heading"><h3>Horários da turma</h3><button className="secondary compact" type="button" disabled={horarios.length>=100} onClick={()=>alterar([...horarios,{dia_semana:"",hora_inicio:"",hora_fim:""}])}><Icone nome="mais" tamanho={15}/>Adicionar horário</button></div>
    {!horarios.length && <p className="muted">Adicione um horário para que a turma apareça na agenda.</p>}
    {horarios.map((h,i)=><div className="schedule-row" key={i}><label className="field">Dia da semana<select aria-label={"Dia da semana do horário " + (i+1)} required value={h.dia_semana} onChange={e=>campo(i,"dia_semana",e.target.value)}><option value="" disabled>Selecione</option>{diasSemana.map((dia,id)=><option value={id} key={id}>{dia}</option>)}</select></label><label className="field">Início<input aria-label={"Início do horário " + (i+1)} type="text" inputMode="numeric" placeholder="HH:MM" maxLength={5} pattern="([01][0-9]|2[0-3]):[0-5][0-9]" required value={h.hora_inicio} onChange={e=>campo(i,"hora_inicio",e.target.value)}/></label><label className="field">Término<input aria-label={"Término do horário " + (i+1)} type="text" inputMode="numeric" placeholder="HH:MM" maxLength={5} pattern="([01][0-9]|2[0-3]):[0-5][0-9]" required value={h.hora_fim} onChange={e=>campo(i,"hora_fim",e.target.value)}/></label><button type="button" className="text-button danger" aria-label={"Remover horário " + (i+1)} onClick={()=>alterar(horarios.filter((_,j)=>j!==i))}><Icone nome="fechar" tamanho={18}/><span>Remover</span></button></div>)}
    {anterior && <details className="legacy-schedule"><summary>Consultar descrição anterior</summary><p>{anterior}</p></details>}
  </section>;
}
