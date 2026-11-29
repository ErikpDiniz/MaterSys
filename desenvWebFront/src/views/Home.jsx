import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { requisicao } from "../services/api";
import { exibirData, converterData } from "../utils/datas";
const camposData = ["nascimento", "data_ingresso", "data_inicio", "data_fim", "data_assinatura", "data_inscricao"];

const dinheiro = value => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const data = value => value ? value.slice(0, 10).split("-").reverse().join("/") : "—";

const titulos = {
  usuarios: "Usuários",
  alunos: "Alunos",
  treinadores: "Treinadores",
  planos: "Planos",
  contratos: "Contratos",
  modalidades: "Modalidades",
  turmas: "Turmas",
  inscricoes: "Inscrições",
};

const padroes = {
  usuarios: { nome: "", email: "", senha: "", perfil: "ALUNO", ativo: true },
  alunos: { usuario_id: "", matricula: "", nascimento: "", telefone: "", data_ingresso: "", situacao: "ativo" },
  treinadores: { usuario_id: "", especializacao: "", apresentacao: "", data_ingresso: "" },
  planos: { nome: "", descricao: "", valor_mensal: "", limite_modalidades: "", ativo: true },
  contratos: { usuario_id: "", plano_id: "", data_inicio: "", data_fim: "", valor_mensal: "", status: "ATIVO", data_assinatura: "", observacoes: "" },
  modalidades: { nome: "", descricao: "" },
  turmas: { modalidade_id: "", treinador_id: "", nivel: "", capacidade: "", local: "", horario_semanal: "" },
  inscricoes: { aluno_id: "", turma_id: "", data_inscricao: "", situacao: "ativa" },
};

export default function Home() {
  const { usuario, logout } = useAuth();
  const admin = usuario.perfil === "ADMIN";
  const [aba, setAba] = useState("planos");
  const [dados, setDados] = useState({ usuarios: [], alunos: [], treinadores: [], planos: [], contratos: [], modalidades: [], turmas: [], inscricoes: [] });
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState(null);
  const [edicao, setEdicao] = useState(null);

  async function carregar() {
    setCarregando(true);
    try {
      const nomes = admin ? ["usuarios", "alunos", "treinadores", "planos", "contratos", "modalidades", "turmas", "inscricoes"] : ["planos", "contratos", "modalidades", "turmas", "inscricoes"];
      const listas = await Promise.all(nomes.map(nome => requisicao("/" + nome)));
      setDados(Object.fromEntries(nomes.map((nome, i) => [nome, listas[i]])));
      setErro("");
    } catch (error) { setErro(error.message); }
    finally { setCarregando(false); }
  }

  useEffect(() => { carregar(); }, [admin]);

  function abrir(registro) {
    setErro(""); setAviso(""); setEdicao(registro?.id || null);
    const novoForm = {
      ...padroes[aba],
      ...registro,
      ...(aba === "usuarios" ? { senha: "" } : {}),
      ...(registro?.nascimento ? { nascimento: registro.nascimento.slice(0, 10) } : {}),
      ...(registro?.data_ingresso ? { data_ingresso: registro.data_ingresso.slice(0, 10) } : {}),
    };
    for (const nome of camposData) if (nome in novoForm) novoForm[nome] = exibirData(novoForm[nome]);
    setForm(novoForm);
  }

  const campo = (nome, valor) => setForm(atual => ({ ...atual, [nome]: valor }));

  async function salvar(event) {
    event.preventDefault(); setErro(""); setAviso("");
    const body = { ...form };
    try {
      for (const nome of camposData) if (nome in body) body[nome] = converterData(body[nome]);
      if (body.data_inicio && body.data_fim && body.data_fim < body.data_inicio) throw new Error("A data de término deve ser igual ou posterior à de início.");
    } catch (error) { setErro(error.message); return; }

    setSalvando(true);
    for (const key of ["id", "created_at", "updated_at", "aluno", "plano", "usuario", "modalidade", "treinador", "turma"]) delete body[key];

    if (aba === "usuarios" && edicao && !body.senha) delete body.senha;
    if (aba === "alunos") {
      body.usuario_id = Number(body.usuario_id);
      body.telefone = body.telefone || null;
    }
    if (aba === "treinadores") {
      body.usuario_id = Number(body.usuario_id);
      body.apresentacao = body.apresentacao || null;
    }
    if (aba === "planos") body.limite_modalidades = body.limite_modalidades === "" ? null : Number(body.limite_modalidades);
    if (aba === "contratos") {
      body.usuario_id = Number(body.usuario_id); body.plano_id = Number(body.plano_id);
      body.data_assinatura = body.data_assinatura || null;
      if (body.valor_mensal === "") delete body.valor_mensal;
    }
    if (aba === "turmas") {
      body.modalidade_id = Number(body.modalidade_id);
      body.treinador_id = Number(body.treinador_id);
      body.capacidade = Number(body.capacidade);
    }
    if (aba === "inscricoes") {
      body.aluno_id = Number(body.aluno_id);
      body.turma_id = Number(body.turma_id);
    }

    try {
      await requisicao("/" + aba + (edicao ? "/" + edicao : ""), { method: edicao ? "PUT" : "POST", body });
      setForm(null); await carregar(); setAviso("Registro salvo com sucesso.");
    } catch (error) { setErro(error.message); }
    finally { setSalvando(false); }
  }

  async function excluir(registro) {
    if (!window.confirm("Excluir este registro? Esta ação não pode ser desfeita.")) return;
    setSalvando(true); setErro(""); setAviso("");
    try { await requisicao("/" + aba + "/" + registro.id, { method: "DELETE" }); await carregar(); setAviso("Registro excluído."); }
    catch (error) { setErro(error.message); }
    finally { setSalvando(false); }
  }

  function input(nome, label, type = "text", required = true, extra = {}) {
    if (type === "date") return <label className="field">{label}<input type="text" inputMode="numeric" placeholder="DD/MM/AAAA" aria-label={label} maxLength={10} value={form[nome] ?? ""} onChange={e => campo(nome, e.target.value)} onBlur={e => {
      if (/^\d{8}$/.test(e.target.value)) { const valor = e.target.value; campo(nome, valor.slice(0, 2) + "/" + valor.slice(2, 4) + "/" + valor.slice(4)); }
    }} required={required} /><small>DD/MM/AAAA</small></label>;
    return <label className="field">{label}<input type={type} value={form[nome] ?? ""} onChange={e => campo(nome, e.target.value)} required={required} {...extra} /></label>;
  }

  function select(nome, label, opcoes) {
    return <label className="field">{label}<select value={form[nome]} onChange={e => campo(nome, e.target.value)} required><option value="" disabled>Selecione</option>{opcoes.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}</select></label>;
  }

  const linhas = dados[aba] || [];
  const abasVisiveis = Object.entries(titulos).filter(([nome]) => admin || !["usuarios", "alunos", "treinadores"].includes(nome));

  return <div className="dashboard">
    <aside className="sidebar">
      <a href="/home" className="brand">IRON<span className="red">GATE</span></a>
      <p className="eyebrow muted">ACADEMIA</p>
      <div className="sidebar-user"><strong>{usuario.nome}</strong><span>{admin ? "Administrador" : usuario.perfil === "ALUNO" ? "Aluno" : "Treinador"}</span></div>
      <nav aria-label="Menu principal">
        {abasVisiveis.map(([nome, titulo]) => (
          <button key={nome} aria-current={aba === nome ? "page" : undefined} className={aba === nome ? "active" : ""} onClick={() => { setAba(nome); setForm(null); setErro(""); setAviso(""); }}>
            {titulo}
          </button>
        ))}
      </nav>
      <button className="logout" onClick={logout}>Sair da conta</button>
    </aside>

    <main className="workspace">
      <header className="workspace-header">
        <div>
          <p className="eyebrow red">SEU ESPAÇO NA IRONGATE</p>
          <h1>{titulos[aba]}</h1>
          <p className="muted">{admin ? "Gerencie os cadastros da academia." : aba === "inscricoes" ? "Consulte suas inscrições nas turmas." : aba === "turmas" ? "Veja as turmas disponíveis na academia." : aba === "modalidades" ? "Modalidades oferecidas pela academia." : aba === "contratos" ? "Consulte seus contratos." : "Consulte os planos disponíveis."}</p>
        </div>
        {admin && !form && <button className="primary" disabled={carregando} onClick={() => abrir()}>+ Novo registro</button>}
      </header>

      {erro && <p className="notice error" role="alert">{erro}</p>}
      {aviso && <p className="notice success" role="status">{aviso}</p>}

      {form ? (
        <section className="editor">
          <h2>{edicao ? "Editar" : "Novo"} registro</h2>
          <form onSubmit={salvar}>
            <fieldset disabled={salvando}>
              <div className="form-grid">
                {aba === "usuarios" && <>
                  {input("nome", "Nome", "text", true, { maxLength: 255 })}
                  {input("email", "Email", "email", true, { maxLength: 255 })}
                  {input("senha", edicao ? "Nova senha (opcional)" : "Senha", "password", !edicao, { minLength: 6, maxLength: 72, autoComplete: "new-password" })}
                  {select("perfil", "Perfil", [["ALUNO", "Aluno"], ["TREINADOR", "Treinador"], ["ADMIN", "Administrador"]])}
                </>}

                {aba === "alunos" && <>
                  {select("usuario_id", "Usuário vinculado (Perfil Aluno)", dados.usuarios.filter(u => u.perfil === "ALUNO" && (u.ativo || u.id === Number(form.usuario_id))).map(u => [u.id, `${u.nome} (${u.email})`]))}
                  {input("matricula", "Matrícula", "text", true, { maxLength: 50 })}
                  {input("nascimento", "Data de nascimento", "date")}
                  {input("telefone", "Telefone", "text", false, { maxLength: 20 })}
                  {input("data_ingresso", "Data de ingresso", "date")}
                  {select("situacao", "Situação", [["ativo", "Ativo"], ["inativo", "Inativo"], ["trancado", "Trancado"]])}
                </>}

                {aba === "treinadores" && <>
                  {select("usuario_id", "Usuário vinculado (Perfil Treinador)", dados.usuarios.filter(u => u.perfil === "TREINADOR" && (u.ativo || u.id === Number(form.usuario_id))).map(u => [u.id, `${u.nome} (${u.email})`]))}
                  {input("especializacao", "Especialização", "text", true, { maxLength: 100 })}
                  {input("data_ingresso", "Data de ingresso", "date")}
                  {input("apresentacao", "Apresentação", "text", false, { maxLength: 5000 })}
                </>}

                {aba === "planos" && <>
                  {input("nome", "Nome", "text", true, { maxLength: 100 })}
                  {input("valor_mensal", "Mensalidade (R$)", "number", true, { min: 0, max: 99999999.99, step: "0.01" })}
                  {input("limite_modalidades", "Limite de modalidades (vazio = ilimitado)", "number", false, { min: 1, step: 1 })}
                  {input("descricao", "Descrição", "text", false, { maxLength: 5000 })}
                </>}

                {aba === "contratos" && <>
                  {select("usuario_id", "Conta do aluno", dados.usuarios.filter(u => u.perfil === "ALUNO" && (u.ativo || u.id === Number(form.usuario_id))).map(u => [u.id, u.nome]))}
                  {select("plano_id", "Plano", dados.planos.filter(p => p.ativo || p.id === Number(form.plano_id)).map(p => [p.id, p.nome]))}
                  {input("data_inicio", "Início", "date")}
                  {input("data_fim", "Término", "date", true, { min: form.data_inicio || undefined })}
                  {input("valor_mensal", "Mensalidade (vazio = preço atual do plano)", "number", false, { min: 0, max: 99999999.99, step: "0.01" })}
                  {select("status", "Situação", [["ATIVO", "Ativo"], ["CANCELADO", "Cancelado"], ["ENCERRADO", "Encerrado"]])}
                  {input("data_assinatura", "Data da assinatura", "date", false)}
                  {input("observacoes", "Observações", "text", false, { maxLength: 5000 })}
                </>}

                {aba === "modalidades" && <>
                  {input("nome", "Nome", "text", true, { maxLength: 100 })}
                  {input("descricao", "Descrição", "text", false, { maxLength: 5000 })}
                </>}

                {aba === "turmas" && <>
                  {select("modalidade_id", "Modalidade", dados.modalidades.map(m => [m.id, m.nome]))}
                  {select("treinador_id", "Treinador", (dados.treinadores || []).map(t => [t.id, t.usuario?.nome || `Treinador #${t.id}`]))}
                  {input("nivel", "Nível", "text", true, { maxLength: 50 })}
                  {input("capacidade", "Capacidade (vagas)", "number", true, { min: 1, step: 1 })}
                  {input("local", "Local", "text", true, { maxLength: 255 })}
                  {input("horario_semanal", "Horário semanal", "text", false, { maxLength: 5000 })}
                </>}

                {aba === "inscricoes" && <>
                  {select("aluno_id", "Aluno", dados.alunos.map(a => [a.id, a.usuario?.nome || `Aluno #${a.id}`]))}
                  {select("turma_id", "Turma", dados.turmas.map(t => [t.id, `${t.modalidade?.nome || "Turma"} — ${t.nivel} (${t.local})`]))}
                  {input("data_inscricao", "Data da inscrição", "date")}
                  {select("situacao", "Situação", [["ativa", "Ativa"], ["inativa", "Inativa"], ["cancelada", "Cancelada"]])}
                </>}

                {["usuarios", "planos"].includes(aba) && (
                  <label className="checkbox"><input type="checkbox" checked={form.ativo} onChange={e => campo("ativo", e.target.checked)} />Cadastro ativo</label>
                )}
              </div>
              <div className="form-actions">
                <button className="primary" type="submit">{salvando ? "Salvando…" : "Salvar registro"}</button>
                <button type="button" className="secondary" onClick={() => { setForm(null); setErro(""); }}>Cancelar</button>
              </div>
            </fieldset>
          </form>
        </section>
      ) : carregando ? <p role="status">Carregando cadastros…</p> : <>
        <div className="section-info"><span>{linhas.length} {linhas.length === 1 ? "registro" : "registros"}</span><button className="text-button" onClick={carregar}>Atualizar</button></div>
        {!linhas.length ? (
          <div className="empty-state"><h2>Nenhum registro por aqui</h2><p className="muted">{admin ? "Comece adicionando um novo cadastro." : aba === "inscricoes" ? "Suas inscrições aparecerão aqui após o cadastro pela academia." : aba === "turmas" ? "Nenhuma turma disponível no momento." : aba === "modalidades" ? "Nenhuma modalidade cadastrada." : aba === "contratos" ? "Seus contratos aparecerão aqui após o cadastro pela academia." : "Nenhum plano disponível no momento."}</p></div>
        ) : (
          <div className="records">
            {linhas.map(registro => (
              <article key={registro.id} className="record">
                <div className="record-top">
                  <span className="eyebrow muted">
                    {aba === "contratos" ? "CONTRATO #" + registro.id : aba === "alunos" ? "MATRÍCULA " + registro.matricula : aba === "treinadores" ? "TREINADOR" : aba === "planos" ? "PLANO" : aba === "modalidades" ? "MODALIDADE" : aba === "turmas" ? "TURMA" : aba === "inscricoes" ? "INSCRIÇÃO #" + registro.id : registro.perfil}
                  </span>
                  {aba !== "treinadores" && aba !== "turmas" && (
                    <span className={"badge " + ((registro.ativo === false || ["CANCELADO", "ENCERRADO", "inativa", "cancelada", "inativo", "trancado"].includes(registro.status || registro.situacao)) ? "inactive" : "")}>
                      {aba === "contratos" ? registro.status : aba === "alunos" ? registro.situacao.toUpperCase() : aba === "inscricoes" ? registro.situacao.toUpperCase() : registro.ativo ? "ATIVO" : "INATIVO"}
                    </span>
                  )}
                </div>

                <h2>{["contratos", "alunos", "treinadores"].includes(aba) ? registro.usuario?.nome || registro.aluno?.nome || `Usuário #${registro.usuario_id}` : ["turmas"].includes(aba) ? (registro.modalidade?.nome || `Turma #${registro.id}`) + " — " + registro.nivel : ["inscricoes"].includes(aba) ? registro.aluno?.usuario?.nome || `Aluno #${registro.aluno_id}` : registro.nome}</h2>

                {aba === "usuarios" && <p className="muted">{registro.email}</p>}

                {aba === "alunos" && <>
                  <p className="muted">{registro.usuario?.email}</p>
                  <p>Nascimento: {data(registro.nascimento)} · Tel: {registro.telefone || "—"}</p>
                  <p className="muted">Ingresso: {data(registro.data_ingresso)}</p>
                </>}

                {aba === "treinadores" && <>
                  <p className="muted">{registro.usuario?.email}</p>
                  <p><strong>{registro.especializacao}</strong> · Ingresso: {data(registro.data_ingresso)}</p>
                  <p className="muted">{registro.apresentacao || "Sem apresentação."}</p>
                </>}

                {aba === "planos" && <>
                  <p className="price">{dinheiro(registro.valor_mensal)}<small>/mês</small></p>
                  <p className="muted">{registro.descricao || "Sem descrição."}</p>
                  <p>{registro.limite_modalidades === null ? "Modalidades ilimitadas" : registro.limite_modalidades + " modalidade(s)"}</p>
                </>}

                {aba === "contratos" && <>
                  <p>{registro.plano?.nome} · {dinheiro(registro.valor_mensal)}/mês</p>
                  <p className="muted">{data(registro.data_inicio)} a {data(registro.data_fim)}</p>
                </>}

                {aba === "modalidades" && <>
                  <p className="muted">{registro.descricao || "Sem descrição."}</p>
                </>}

                {aba === "turmas" && <>
                  <p><strong>{registro.modalidade?.nome}</strong> · {registro.nivel}</p>
                  <p className="muted">{registro.local} · {registro.capacidade} vaga(s)</p>
                  <p className="muted">{registro.treinador?.usuario?.nome || `Treinador #${registro.treinador_id}`}</p>
                  {registro.horario_semanal && <p className="muted">{registro.horario_semanal}</p>}
                </>}

                {aba === "inscricoes" && <>
                  <p className="muted">{registro.turma?.modalidade?.nome} — {registro.turma?.nivel}</p>
                  <p className="muted">Inscrição: {data(registro.data_inscricao)}</p>
                </>}

                {admin && (
                  <div className="record-actions">
                    <button className="secondary" onClick={() => abrir(registro)}>Editar</button>
                    <button className="text-button danger" disabled={salvando || (aba === "usuarios" && registro.id === usuario.id)} onClick={() => excluir(registro)}>Excluir</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </>}
    </main>
  </div>;
}
