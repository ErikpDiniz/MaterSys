import { resumirDashboard, formatarMoeda } from "../utils/dashboard.js";
import Icone from "../components/Icone.jsx";
const numero = valor => valor === null ? "—" : valor.toLocaleString("pt-BR");
function Indicador({ titulo, valor, detalhe, icone, tom, carregando, navegar }) {
  return <button className={"metric-card " + (tom || "")} onClick={navegar}>
    <span className="metric-label">{titulo}<span className="metric-icon"><Icone nome={icone}/></span></span>
    <strong className={carregando ? "skeleton metric-value" : "metric-value"}>{carregando ? " " : valor}</strong>
    <span className="metric-detail">{detalhe}<Icone nome="seta" tamanho={15}/></span>
  </button>;
}
function SemDados({ children }) { return <p className="panel-empty">{children}</p>; }
export default function Dashboard({ dados, falhas, carregando, navegar, novo, atualizadoEm }) {
  const resumo = resumirDashboard(dados, falhas);
  const maiorModalidade = Math.max(1, ...(resumo.distribuicao || []).map(m => m.alunos));
  const cores = ["#ee3948", "#699af0", "#e9b15d", "#a78bda", "#61bd9f"];
  return <div className="overview">
    <section className="overview-metrics" aria-label="Indicadores da academia">
      <Indicador titulo="Alunos ativos" valor={numero(resumo.alunosAtivos)} detalhe={resumo.totalAlunos === null ? "Dados indisponíveis" : resumo.totalAlunos + " alunos cadastrados"} icone="aluno" tom="metric-red" carregando={carregando} navegar={() => navegar("alunos")}/>
      <Indicador titulo="Contratos ativos" valor={numero(resumo.contratosAtivos)} detalhe="Situação cadastrada no contrato" icone="contrato" carregando={carregando} navegar={() => navegar("contratos")}/>
      <Indicador titulo="Turmas cadastradas" valor={numero(resumo.totalTurmas)} detalhe={resumo.vagas === null ? "Ocupação indisponível" : resumo.vagas + " vagas disponíveis"} icone="turma" carregando={carregando} navegar={() => navegar("turmas")}/>
      <Indicador titulo="Mensalidades contratadas" valor={resumo.mensalidades === null ? "—" : formatarMoeda(resumo.mensalidades)} detalhe="Soma mensal dos contratos ativos" icone="plano" tom="metric-green" carregando={carregando} navegar={() => navegar("contratos")}/>
    </section>
    <div className="overview-grid">
      <section className="overview-panel distribution-panel"><header className="panel-heading"><div><p className="eyebrow">ALUNOS E MODALIDADES</p><h2>O que move a academia</h2></div><button className="text-button" onClick={() => navegar("modalidades")}>Ver modalidades <Icone nome="seta" tamanho={16}/></button></header>
        <p className="panel-description">Alunos com inscrição ativa em cada modalidade.</p>
        {carregando ? <div className="panel-skeleton skeleton" aria-label="Carregando modalidades"/> : resumo.distribuicao === null ? <SemDados>Não foi possível carregar a distribuição por modalidade.</SemDados> : !resumo.distribuicao.length ? <SemDados>Cadastre as modalidades e vincule suas turmas para acompanhar a distribuição.</SemDados> : <div className="distribution-bars">{resumo.distribuicao.map((m, i) => <div className="distribution-row" key={m.id}><div><span><i style={{background: cores[i % cores.length]}}/>{m.nome}</span><strong>{m.alunos}<small> {m.alunos === 1 ? "aluno" : "alunos"}</small></strong></div><div className="bar-track"><span style={{width: m.alunos * 100 / maiorModalidade + "%", background: cores[i % cores.length]}}/></div></div>)}</div>}
        <footer className="panel-footnote">Um aluno pode participar de mais de uma modalidade.</footer>
      </section>
      <section className="overview-panel attention-panel"><header className="panel-heading"><div><p className="eyebrow">NO SEU RADAR</p><h2>Acompanhamento</h2></div><span className="heading-icon"><Icone nome="alerta"/></span></header>
        <button className="attention-row" onClick={() => navegar("alunos")}><span className="attention-symbol amber"><Icone nome="aluno"/></span><span><strong>{resumo.alunosSemTurma === null ? "Dados indisponíveis" : resumo.alunosSemTurma + (resumo.alunosSemTurma === 1 ? " aluno sem turma" : " alunos sem turma")}</strong><small>Alunos ativos sem inscrição ativa</small></span><Icone nome="seta" tamanho={17}/></button>
        <button className="attention-row" onClick={() => navegar("turmas")}><span className="attention-symbol red"><Icone nome="turma"/></span><span><strong>{resumo.turmasLotadas === null ? "Dados indisponíveis" : resumo.turmasLotadas + (resumo.turmasLotadas === 1 ? " turma lotada" : " turmas lotadas")}</strong><small>Turmas que atingiram a capacidade</small></span><Icone nome="seta" tamanho={17}/></button>
        <div className="quick-actions"><p className="eyebrow">CONTINUE POR AQUI</p><button className="secondary" onClick={() => novo("alunos")}><Icone nome="mais" tamanho={16}/> Cadastrar aluno</button><button className="secondary" onClick={() => novo("inscricoes")}><Icone nome="inscricao" tamanho={16}/> Fazer inscrição</button></div>
      </section>
      <section className="overview-panel capacity-panel"><header className="panel-heading"><div><p className="eyebrow">ESPAÇO PARA EVOLUIR</p><h2>Ocupação das turmas</h2></div><button className="text-button" onClick={() => navegar("turmas")}>Ver turmas <Icone nome="seta" tamanho={16}/></button></header>
        {carregando ? <div className="panel-skeleton skeleton"/> : resumo.ocupacao === null ? <SemDados>Não foi possível carregar a ocupação das turmas.</SemDados> : !resumo.ocupacao.length ? <SemDados>Suas turmas e suas vagas aparecerão aqui após o cadastro.</SemDados> : <div className="capacity-list">{resumo.ocupacao.slice(0, 5).map(t => <div className="capacity-row" key={t.id}><div><strong>{t.modalidade?.nome || "Turma"} <span>· {t.nivel}</span></strong><small>{t.horario_semanal || "Horário não informado"} · {t.local}</small></div><div className="capacity-numbers"><strong>{t.ocupadas}<span>/{t.capacidade}</span></strong><small>{t.vagas === 0 ? "Lotada" : t.vagas + (t.vagas === 1 ? " vaga" : " vagas")}</small></div><div className="bar-track" role="progressbar" aria-label={"Ocupação de " + (t.modalidade?.nome || "turma") + " " + t.nivel} aria-valuemin={0} aria-valuemax={t.capacidade} aria-valuenow={Math.min(t.ocupadas, t.capacidade)}><span style={{width: Math.min(100, t.percentual) + "%", background: t.vagas === 0 ? "#ee3948" : "#67bf9d"}}/></div></div>)}</div>}
      </section>
      <section className="overview-panel contracts-panel"><header className="panel-heading"><div><p className="eyebrow">ÚLTIMOS CADASTROS</p><h2>Contratos recentes</h2></div><button className="text-button" onClick={() => navegar("contratos")}>Ver todos <Icone nome="seta" tamanho={16}/></button></header>
        {carregando ? <div className="panel-skeleton skeleton"/> : resumo.contratosRecentes === null ? <SemDados>Não foi possível carregar os contratos.</SemDados> : !resumo.contratosRecentes.length ? <SemDados>Os contratos cadastrados aparecerão aqui.</SemDados> : <div className="recent-contracts">{resumo.contratosRecentes.map(c => <button className="recent-contract" key={c.id} onClick={() => navegar("contratos")}><span className="person-avatar">{(c.aluno?.nome || "A").slice(0, 1)}</span><span><strong>{c.aluno?.nome || "Aluno"}</strong><small>{c.plano?.nome || "Plano"}</small></span><span className="contract-amount"><strong>{formatarMoeda(c.valor_mensal)}</strong><small className={c.status === "ATIVO" ? "status-positive" : "muted"}>{c.status === "ATIVO" ? "Ativo" : c.status === "CANCELADO" ? "Cancelado" : "Encerrado"}</small></span></button>)}</div>}
      </section>
    </div>
    <footer className="overview-footer"><span><span className="live-dot"/> Dados do cadastro da academia</span><span>{atualizadoEm ? "Atualizado às " + atualizadoEm.toLocaleTimeString("pt-BR", {hour:"2-digit",minute:"2-digit"}) : "Aguardando atualização"}</span></footer>
  </div>;
}
