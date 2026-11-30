import ResumoAluno from "./ResumoAluno.jsx";
import TurmasAluno from "./TurmasAluno.jsx";
import AvisosTurma from "./AvisosTurma.jsx";
import { useState } from "react";
import AgendaAulas from "../components/AgendaAulas.jsx";
import { turmasDoAluno } from "../utils/agenda.js";
import Dashboard from "./Dashboard.jsx";
import Icone from "../components/Icone.jsx";
import ConfirmarExclusao from "../components/ConfirmarExclusao.jsx";
import { nomeRegistro } from "../utils/listagens.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useCadastros } from "../hooks/useCadastros";
import { salvarCadastro, excluirCadastro } from "../services/cadastroService";
import { abrirCadastro, prepararCadastro } from "../utils/cadastros";
import { titulos } from "../constants/cadastros";
import AcademiaLayout from "../layouts/AcademiaLayout.jsx";
import CadastroFormulario from "../components/CadastroFormulario.jsx";
import CadastroLista from "../components/CadastroLista.jsx";
import AreaTreinador from "./AreaTreinador.jsx";

export default function Home() {
  const { usuario, logout } = useAuth();
  return usuario.perfil === "TREINADOR" ? <AreaTreinador key={usuario.id} usuario={usuario} logout={logout}/> : <Cadastros/>;
}

function Cadastros() {
  const { usuario, logout } = useAuth();
  const admin = usuario.perfil === "ADMIN";
  const { dados, falhas, carregando, carregar, atualizadoEm } = useCadastros(admin);
  const [aba, setAba] = useState(admin ? "dashboard" : "resumo_aluno");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState(null);
  const [edicao, setEdicao] = useState(null);
  const [exclusao, setExclusao] = useState(null);
  const [erroExclusao, setErroExclusao] = useState("");
  const campo = (nome, valor) => setForm(atual => ({ ...atual, [nome]: valor }));
  function trocarAba(nome) { setAba(nome); setForm(null); setErro(""); setAviso(""); }
  function abrir(registro, recurso = aba) {
    setAba(recurso);
    setErro(""); setAviso(""); setEdicao(registro?.id || null);
    setForm(abrirCadastro(recurso, registro));
  }
  async function salvar(event) {
    event.preventDefault(); setErro(""); setAviso("");
    let body;
    try { body = prepararCadastro(aba, form, edicao); }
    catch (error) { setErro(error.message); return; }
    setSalvando(true);
    try {
      await salvarCadastro(aba, edicao, body);
      setForm(null); await carregar(); setAviso("Registro salvo com sucesso.");
    } catch (error) { setErro(error.message); }
    finally { setSalvando(false); }
  }
  function excluir(registro) { setErroExclusao(""); setExclusao(registro); }
  async function confirmarExclusao() {
    const registro = exclusao;
    setSalvando(true); setErro(""); setAviso("");
    try { await excluirCadastro(aba, registro.id); setExclusao(null); await carregar(); setAviso("Registro excluído."); }
    catch (error) { setErroExclusao(error.message); }
    finally { setSalvando(false); }
  }
  const falhasOutras = Object.keys(falhas).filter(nome => nome !== aba);
  if (aba === "turmas" && !admin) return <AcademiaLayout usuario={usuario} logout={logout} aba={aba} trocarAba={trocarAba}><TurmasAluno aoInscrever={carregar}/></AcademiaLayout>;
  if (aba === "avisos") return <AcademiaLayout usuario={usuario} logout={logout} aba={aba} trocarAba={trocarAba}><AvisosTurma usuario={usuario}/></AcademiaLayout>;
  return <AcademiaLayout usuario={usuario} logout={logout} aba={aba} trocarAba={trocarAba}>
    {exclusao && <ConfirmarExclusao nome={nomeRegistro(aba,exclusao)} ocupado={salvando} confirmar={confirmarExclusao} cancelar={() => setExclusao(null)} erro={erroExclusao}/> }
    <header className="workspace-header">
      <div><p className="eyebrow red">SEU ESPAÇO NA IRONGATE</p><h1>{aba === "resumo_aluno" ? "Meu resumo" : aba === "dashboard" ? "Visão geral" : aba === "agenda" ? "Minha agenda" : titulos[aba]}</h1><p className="muted">{aba === "resumo_aluno" ? "Olá, " + usuario.nome.split(" ")[0] + ". Confira seu plano e suas turmas." : aba === "agenda" ? "Organize seus treinos e consulte os horários das suas turmas." : aba === "dashboard" ? "Acompanhe o ritmo da academia em um só lugar." : admin ? "Gerencie os cadastros da academia." : aba === "inscricoes" ? "Consulte suas inscrições nas turmas." : aba === "turmas" ? "Veja as turmas disponíveis na academia." : aba === "modalidades" ? "Modalidades oferecidas pela academia." : aba === "contratos" ? "Consulte seus contratos." : "Consulte os planos disponíveis."}</p></div>
      <div className="header-actions"><button className="secondary icon-action" disabled={carregando} onClick={carregar} aria-label="Atualizar dados"><Icone nome="atualizar" tamanho={17}/><span>Atualizar</span></button>{admin && !form && <button className="primary" disabled={carregando || Boolean(falhas[aba === "dashboard" ? "alunos" : aba])} onClick={() => abrir(undefined, aba === "dashboard" ? "alunos" : aba)}><Icone nome="mais" tamanho={18}/>{aba === "dashboard" ? "Novo aluno" : "Novo registro"}</button>}</div>
    </header>
    {erro && <p className="notice error" role="alert">{erro}</p>}
    {aviso && <p className="notice success" role="status">{aviso}</p>}
    {falhasOutras.length > 0 && <p className="notice error" role="alert">Não foi possível carregar: {falhasOutras.map(nome => titulos[nome]).join(", ")}. <button className="text-button" onClick={carregar}>Tentar novamente</button></p>}
    {aba === "resumo_aluno" && !admin ? <ResumoAluno dados={dados} falhas={falhas} carregando={carregando} navegar={trocarAba}/> : aba === "agenda" && !admin ? <AgendaAulas turmas={turmasDoAluno(dados.inscricoes, dados.turmas)} carregando={carregando} erro={falhas.inscricoes || falhas.turmas} tentarNovamente={carregar}/> : aba === "dashboard" && admin ? <Dashboard dados={dados} falhas={falhas} carregando={carregando} atualizadoEm={atualizadoEm} navegar={trocarAba} novo={nome => abrir(undefined, nome)} /> : form ? <CadastroFormulario aba={aba} form={form} dados={dados} edicao={edicao} salvando={salvando} campo={campo} salvar={salvar} cancelar={() => { setForm(null); setErro(""); }} />
      : carregando ? <p role="status">Carregando cadastros…</p>
      : falhas[aba] ? <div className="notice error" role="alert">{falhas[aba]} <button className="text-button" onClick={carregar}>Tentar novamente</button></div>
      : <CadastroLista key={aba} aba={aba} dados={dados} usuario={usuario} admin={admin} salvando={salvando} abrir={abrir} excluir={excluir} falhas={falhas} />}
  </AcademiaLayout>;
}
