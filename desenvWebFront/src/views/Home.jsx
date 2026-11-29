import { useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { useCadastros } from "../hooks/useCadastros";
import { salvarCadastro, excluirCadastro } from "../services/cadastroService";
import { abrirCadastro, prepararCadastro } from "../utils/cadastros";
import { titulos } from "../constants/cadastros";
import AcademiaLayout from "../layouts/AcademiaLayout.jsx";
import CadastroFormulario from "../components/CadastroFormulario.jsx";
import CadastroLista from "../components/CadastroLista.jsx";

export default function Home() {
  const { usuario, logout } = useAuth();
  const admin = usuario.perfil === "ADMIN";
  const { dados, falhas, carregando, carregar } = useCadastros(admin);
  const [aba, setAba] = useState("planos");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState(null);
  const [edicao, setEdicao] = useState(null);
  const campo = (nome, valor) => setForm(atual => ({ ...atual, [nome]: valor }));
  function trocarAba(nome) { setAba(nome); setForm(null); setErro(""); setAviso(""); }
  function abrir(registro) {
    setErro(""); setAviso(""); setEdicao(registro?.id || null);
    setForm(abrirCadastro(aba, registro));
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
  async function excluir(registro) {
    if (!window.confirm("Excluir este registro? Esta ação não pode ser desfeita.")) return;
    setSalvando(true); setErro(""); setAviso("");
    try { await excluirCadastro(aba, registro.id); await carregar(); setAviso("Registro excluído."); }
    catch (error) { setErro(error.message); }
    finally { setSalvando(false); }
  }
  const falhasOutras = Object.keys(falhas).filter(nome => nome !== aba);
  return <AcademiaLayout usuario={usuario} logout={logout} aba={aba} trocarAba={trocarAba}>
    <header className="workspace-header">
      <div><p className="eyebrow red">SEU ESPAÇO NA IRONGATE</p><h1>{titulos[aba]}</h1><p className="muted">{admin ? "Gerencie os cadastros da academia." : aba === "inscricoes" ? "Consulte suas inscrições nas turmas." : aba === "turmas" ? "Veja as turmas disponíveis na academia." : aba === "modalidades" ? "Modalidades oferecidas pela academia." : aba === "contratos" ? "Consulte seus contratos." : "Consulte os planos disponíveis."}</p></div>
      {admin && !form && <button className="primary" disabled={carregando || Boolean(falhas[aba])} onClick={() => abrir()}>+ Novo registro</button>}
    </header>
    {erro && <p className="notice error" role="alert">{erro}</p>}
    {aviso && <p className="notice success" role="status">{aviso}</p>}
    {falhasOutras.length > 0 && <p className="notice error" role="alert">Não foi possível carregar: {falhasOutras.map(nome => titulos[nome]).join(", ")}. <button className="text-button" onClick={carregar}>Tentar novamente</button></p>}
    {form ? <CadastroFormulario aba={aba} form={form} dados={dados} edicao={edicao} salvando={salvando} campo={campo} salvar={salvar} cancelar={() => { setForm(null); setErro(""); }} />
      : carregando ? <p role="status">Carregando cadastros…</p>
      : falhas[aba] ? <div className="notice error" role="alert">{falhas[aba]} <button className="text-button" onClick={carregar}>Tentar novamente</button></div>
      : <CadastroLista aba={aba} dados={dados} usuario={usuario} admin={admin} salvando={salvando} abrir={abrir} excluir={excluir} carregar={carregar} />}
  </AcademiaLayout>;
}
