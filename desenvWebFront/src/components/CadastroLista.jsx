import { formatarHorarios } from "../utils/horarios.js";
import { useState } from "react";
import { filtrarRegistros, filtrosSituacao, nomeRegistro, situacaoRegistro } from "../utils/listagens.js";
import { formatarMoeda } from "../utils/dashboard.js";
import { exibirData } from "../utils/datas.js";
import Icone from "./Icone.jsx";
import TurmaAlunos from "./TurmaAlunos.jsx";
const rotulos = { ativo:"Ativo", inativo:"Inativo", trancado:"Trancado", ativa:"Ativa", inativa:"Inativa", cancelada:"Cancelada", cancelado:"Cancelado", encerrado:"Encerrado" };
function Status({aba, registro}) { const s = situacaoRegistro(aba, registro); return s ? <span className={"badge " + (["ativo","ativa"].includes(s) ? "" : "inactive")}><i/>{rotulos[s] || s}</span> : null; }
function Pessoa({nome, detalhe}) { return <span className="table-person"><span className="person-avatar">{nome.slice(0,1)}</span><span><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</span></span>; }
export default function CadastroLista({ aba, dados, usuario, admin, salvando, abrir, excluir, falhas = {} }) {
  const [busca,setBusca] = useState("");
  const [situacao,setSituacao] = useState("todas");
  const [pagina,setPagina] = useState(1);
  const [turmaAberta,setTurmaAberta] = useState(null);
  const todos = dados[aba] || [];
  const filtrados = filtrarRegistros(todos,aba,busca,situacao);
  const paginas = Math.max(1,Math.ceil(filtrados.length / 10));
  const atual = Math.min(pagina,paginas);
  const linhas = filtrados.slice((atual-1)*10,atual*10);
  const opcoes = filtrosSituacao(aba);
  const cards = ["planos","modalidades","treinadores"].includes(aba);
  function acoes(r) { return admin && <div className="record-actions">{aba === "turmas" && <button className="secondary compact" onClick={() => setTurmaAberta(r)} aria-label={"Ver alunos de " + (r.modalidade?.nome || "turma") + " " + r.nivel}><Icone nome="pessoas" tamanho={15}/>Ver alunos</button>}<button className="secondary compact" disabled={salvando} onClick={() => abrir(r)} aria-label={"Editar " + nomeRegistro(aba,r)}><Icone nome="editar" tamanho={15}/> Editar</button><button className="text-button danger" disabled={salvando || (aba === "usuarios" && r.id === usuario.id)} onClick={() => excluir(r)} aria-label={"Excluir " + nomeRegistro(aba,r)}>Excluir</button></div>; }
  const colunas = {
    usuarios:["Usuário","Perfil","Situação"], alunos:["Aluno","Matrícula","Telefone","Ingresso","Situação"],
    contratos:["Aluno","Plano","Mensalidade","Vigência","Situação"], turmas:["Turma","Treinador","Horário","Capacidade"], inscricoes:["Aluno","Turma","Inscrição","Situação"],
  };
  function celulas(r) {
    const nome=nomeRegistro(aba,r);
    if (aba === "usuarios") return [<Pessoa nome={nome} detalhe={r.email}/>,<span className="role-label">{r.perfil === "ADMIN" ? "Administrador" : r.perfil === "ALUNO" ? "Aluno" : "Treinador"}</span>,<Status aba={aba} registro={r}/>];
    if (aba === "alunos") return [<Pessoa nome={nome} detalhe={r.usuario?.email}/>,r.matricula,r.telefone || "—",exibirData(r.data_ingresso),<Status aba={aba} registro={r}/>];
    if (aba === "contratos") return [<Pessoa nome={nome} detalhe={"Contrato #" + String(r.id).padStart(3,"0")}/>,r.plano?.nome || "—",<strong>{formatarMoeda(r.valor_mensal)}</strong>,<span className="date-range">{exibirData(r.data_inicio)}<small>até {exibirData(r.data_fim)}</small></span>,<Status aba={aba} registro={r}/>];
    if (aba === "turmas") {
      const ocupadas = admin && !falhas.inscricoes ? (dados.inscricoes || []).filter(i => i.turma_id === r.id && i.situacao === "ativa").length : null;
      return [<Pessoa nome={r.modalidade?.nome || "Turma"} detalhe={r.nivel + " · " + r.local}/>,r.treinador?.usuario?.nome || "—",formatarHorarios(r),<span className="date-range"><strong>{ocupadas === null ? r.capacidade + " vagas" : ocupadas + "/" + r.capacidade + " ocupadas"}</strong>{ocupadas !== null && <small>{Math.max(0,r.capacidade-ocupadas)} vagas disponíveis</small>}</span>];
    }
    return [<Pessoa nome={nome}/>,<span className="date-range">{r.turma?.modalidade?.nome || "Turma"}<small>{r.turma?.nivel || ""}</small></span>,exibirData(r.data_inscricao),<Status aba={aba} registro={r}/>];
  }
  return <section className="catalogue" aria-label="Registros cadastrados">
    {turmaAberta && <TurmaAlunos turma={turmaAberta} inscricoes={dados.inscricoes || []} erro={falhas.inscricoes} fechar={() => setTurmaAberta(null)}/>}
    <div className="list-toolbar"><label className="search-field"><Icone nome="busca" tamanho={19}/><span className="sr-only">Buscar registros</span><input type="search" placeholder="Buscar por nome, email ou informação…" value={busca} onChange={e => {setBusca(e.target.value);setPagina(1);}}/></label>{opcoes.length>0 && <label className="status-filter"><span className="sr-only">Filtrar por situação</span><select value={situacao} onChange={e => {setSituacao(e.target.value);setPagina(1);}}><option value="todas">Todas as situações</option>{opcoes.map(([valor,label]) => <option key={valor} value={valor}>{label}</option>)}</select></label>}<span className="list-count" role="status">{filtrados.length} de {todos.length} registros</span></div>
    {!linhas.length ? <div className="empty-state"><span className="empty-symbol"><Icone nome={busca || situacao !== "todas" ? "busca" : "inscricao"} tamanho={30}/></span><h2>{todos.length ? "Nenhum resultado encontrado" : "Tudo começa com o primeiro cadastro"}</h2><p className="muted">{todos.length ? "Tente outra busca ou escolha uma situação diferente." : admin ? "Adicione um registro para começar a organizar a academia." : "Os registros disponíveis para você aparecerão aqui."}</p>{(busca || situacao !== "todas") && <button className="secondary" onClick={() => {setBusca("");setSituacao("todas");setPagina(1);}}>Limpar filtros</button>}</div>
    : cards ? <div className={"records " + (aba === "planos" ? "plan-records" : "")}>
      {linhas.map(r => <article key={r.id} className={"record " + (aba === "planos" && r.limite_modalidades === null ? "featured-plan" : "")}><div className="record-top"><span className="record-symbol"><Icone nome={aba === "planos" ? "plano" : aba === "modalidades" ? "modalidade" : "treinador"} tamanho={23}/></span>{aba !== "modalidades" && <Status aba={aba} registro={r}/>}</div><h2>{nomeRegistro(aba,r)}</h2>
        {aba === "planos" && <><p className="price">{formatarMoeda(r.valor_mensal)}<small>/mês</small></p><p className="muted record-description">{r.descricao || "Sem descrição cadastrada."}</p><div className="plan-benefit"><Icone nome="check" tamanho={16}/>{r.limite_modalidades === null ? "Modalidades ilimitadas" : r.limite_modalidades + (r.limite_modalidades === 1 ? " modalidade" : " modalidades")}</div></>}
        {aba === "modalidades" && <><p className="muted record-description">{r.descricao || "Sem descrição cadastrada."}</p><span className="modality-count">{falhas.turmas ? "Turmas indisponíveis" : (dados.turmas || []).filter(t => t.modalidade_id === r.id).length + " turmas cadastradas"}</span></>}
        {aba === "treinadores" && <><p className="speciality">{r.especializacao}</p><p className="muted">{r.usuario?.email}</p><p className="muted record-description">{r.apresentacao || "Sem apresentação cadastrada."}</p><small className="muted">Na academia desde {exibirData(r.data_ingresso)}</small></>}
        {acoes(r)}</article>)}
    </div> : <div className="table-container" tabIndex={0} role="region" aria-label="Tabela de cadastros"><table className="data-table"><thead><tr>{colunas[aba].map(c => <th key={c} scope="col">{c}</th>)}{admin && <th scope="col" className="actions-heading">Ações</th>}</tr></thead><tbody>{linhas.map(r => <tr key={r.id}>{celulas(r).map((c,i) => <td key={colunas[aba][i]} data-label={colunas[aba][i]} className={i===0 ? "main-cell" : ""}>{c}</td>)}{admin && <td data-label="Ações" className="table-actions">{acoes(r)}</td>}</tr>)}</tbody></table></div>}
    {filtrados.length > 10 && <div className="pagination"><span>Página {atual} de {paginas}</span><div><button className="secondary compact" disabled={atual===1} onClick={() => setPagina(atual-1)}>Anterior</button><button className="secondary compact" disabled={atual===paginas} onClick={() => setPagina(atual+1)}>Próxima</button></div></div>}
  </section>;
}
