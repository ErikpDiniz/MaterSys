import Icone from "../components/Icone.jsx";
import { resumirAluno } from "../utils/resumoAluno.js";
import { formatarMoeda } from "../utils/dashboard.js";
import { exibirData } from "../utils/datas.js";
import { formatarHorarios } from "../utils/horarios.js";
import "../styles/aluno.css";

export default function ResumoAluno({dados,falhas,carregando,navegar}) {
  if (carregando) return <p role="status">Carregando seu resumo…</p>;
  const resumo=resumirAluno(dados,falhas);
  return <div className="student-overview">
    <section className="student-metrics" aria-label="Resumo do aluno">
      <button className="metric-card metric-red" onClick={()=>navegar("contratos")}><span className="metric-label">Contratos ativos<Icone nome="contrato"/></span><strong className="metric-value">{resumo.contratos?.length ?? "—"}</strong></button>
      <button className="metric-card" onClick={()=>navegar("inscricoes")}><span className="metric-label">Turmas em que treino<Icone nome="turma"/></span><strong className="metric-value">{resumo.turmas?.length ?? "—"}</strong></button>
      <button className="metric-card metric-green" onClick={()=>navegar("contratos")}><span className="metric-label">Mensalidade contratada<Icone nome="plano"/></span><strong className="metric-value">{resumo.mensalidade===null?"—":formatarMoeda(resumo.mensalidade)}</strong></button>
    </section>
    <section className="student-shortcuts" aria-label="Acessos rápidos"><button className="secondary" onClick={()=>navegar("agenda")}><Icone nome="turma" tamanho={18}/>Minha agenda<Icone nome="seta" tamanho={16}/></button><button className="secondary" onClick={()=>navegar("avisos")}><Icone nome="alerta" tamanho={18}/>Avisos das turmas<Icone nome="seta" tamanho={16}/></button></section>
    <div className="student-panels">
      <section className="overview-panel"><header className="panel-heading"><div><p className="eyebrow">MEU VÍNCULO COM A ACADEMIA</p><h2>{resumo.contratos?.length===1 ? "Meu plano" : "Meus planos"}</h2></div><button className="text-button" onClick={()=>navegar("contratos")}>Ver contratos<Icone nome="seta" tamanho={16}/></button></header>
        {resumo.contratos===null ? <p className="panel-empty">Não foi possível carregar seus contratos.</p> : !resumo.contratos.length ? <div className="student-empty"><Icone nome="contrato" tamanho={28}/><h3>Nenhum contrato ativo</h3><p>Consulte seu histórico de contratos ou fale com a recepção para contratar um plano.</p><button className="secondary" onClick={()=>navegar("planos")}>Consultar planos</button></div> : <div className="student-plans">{resumo.contratos.map(c=><article className="student-plan" key={c.id}><div className="student-record-title"><h3>{c.plano?.nome || "Plano do contrato"}</h3><span className="badge">Ativo</span></div><p className="student-price">{formatarMoeda(c.valor_mensal)}<small>/mês</small></p><dl><div><dt>Contrato</dt><dd>#{String(c.id).padStart(3,"0")}</dd></div><div><dt>Início</dt><dd>{exibirData(c.data_inicio) || "—"}</dd></div><div><dt>Término</dt><dd>{exibirData(c.data_fim) || "—"}</dd></div>{c.plano && <div><dt>Modalidades no plano</dt><dd>{c.plano.limite_modalidades===null ? "Ilimitadas" : c.plano.limite_modalidades ?? "Não informado"}</dd></div>}</dl></article>)}</div>}
      </section>
      <section className="overview-panel"><header className="panel-heading"><div><p className="eyebrow">MEU TREINO</p><h2>Minhas turmas</h2></div><button className="text-button" onClick={()=>navegar("inscricoes")}>Ver inscrições<Icone nome="seta" tamanho={16}/></button></header>
        {resumo.turmas===null ? <p className="panel-empty">Não foi possível carregar suas turmas e inscrições.</p> : !resumo.turmas.length ? <div className="student-empty"><Icone nome="aluno" tamanho={28}/><h3>Seu próximo treino começa aqui</h3><p>Quando sua inscrição em uma turma estiver ativa, ela aparecerá neste espaço.</p><button className="secondary" onClick={()=>navegar("turmas")}>Conhecer as turmas</button></div> : <div className="student-classes">{resumo.turmas.map(t=><article className="student-class" key={t.id}><div className="student-record-title"><h3>{t.modalidade?.nome || "Turma"}</h3><span className="badge">Inscrição ativa</span></div><p className="student-level">{t.nivel} · {t.local}</p><div className="student-class-line"><Icone nome="turma" tamanho={16}/><span>{formatarHorarios(t)}</span></div><div className="student-class-line"><Icone nome="treinador" tamanho={16}/><span>{t.treinador?.usuario?.nome || "Treinador não informado"}</span></div></article>)}</div>}
      </section>
    </div>
  </div>;
}
